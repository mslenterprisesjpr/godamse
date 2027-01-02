import { Customer } from "@godamse/db/models/customer.model";
import { CustomerBalance } from "@godamse/db/models/customer-balance.model";
import { CustomerLedger } from "@godamse/db/models/customer-ledger.model";
import { Employee } from "@godamse/db/models/employee.model";
import { Warehouse } from "@godamse/db/models/warehouse.model";
import {
	buildGoogleMapsDirectionsUrl,
	formatPaiseToINR,
	fromGeoPoint,
	toGeoPoint,
} from "@godamse/utils";
import { HTTPException } from "hono/http-exception";
import { attachAuditUserNames } from "../../lib/audit-users";
import { escapeRegex } from "../../lib/regex";
import type {
	AssignCustomerEmployeeInput,
	CreateCustomerInput,
	ListCustomerBalancesQuery,
	ListMasterQuery,
	LocationInput,
	NearbyCustomersQuery,
	UpdateCustomerInput,
} from "../../schemas/master-data.schema";

const buildCustomerLocationFields = (location: LocationInput) => ({
	location: toGeoPoint(location.lat, location.lng),
	locationAccuracyMeters: location.accuracyMeters,
	locationSource: location.source ?? "GPS",
	locationUpdatedAt: new Date(),
});

export const listCustomers = async (orgId: string, query: ListMasterQuery) => {
	const filter: Record<string, unknown> = { orgId };

	if (!query.includeInactive) {
		filter.isActive = true;
	}

	if (query.hasLocation === true) {
		filter.location = { $exists: true };
	} else if (query.hasLocation === false) {
		filter.location = { $exists: false };
	}

	if (query.search) {
		const pattern = new RegExp(escapeRegex(query.search), "iu");
		filter.$or = [
			{ shopName: pattern },
			{ name: pattern },
			{ phone: pattern },
			{ address: pattern },
		];
	}

	const skip = (query.page - 1) * query.limit;
	const [items, total] = await Promise.all([
		Customer.find(filter)
			.sort({ isActive: -1, shopName: 1 })
			.skip(skip)
			.limit(query.limit)
			.lean(),
		Customer.countDocuments(filter),
	]);

	return {
		items: await attachAuditUserNames(items),
		total,
		page: query.page,
		limit: query.limit,
	};
};

export const getCustomerById = async (orgId: string, id: string) => {
	const customer = await Customer.findOne({ _id: id, orgId }).lean();
	if (!customer) {
		throw new HTTPException(404, { message: "Customer not found" });
	}

	return customer;
};

const assertUniqueCustomerPhone = async (
	orgId: string,
	phone: string,
	excludeId?: string
) => {
	const filter: Record<string, unknown> = { orgId, phone };
	if (excludeId) {
		filter._id = { $ne: excludeId };
	}

	const existing = await Customer.findOne(filter)
		.select({ _id: 1, isActive: 1, shopName: 1 })
		.lean();
	if (!existing) {
		return;
	}

	if (existing.isActive) {
		throw new HTTPException(409, {
			message: `A shop with mobile number ${phone} already exists: ${existing.shopName}`,
		});
	}

	throw new HTTPException(409, {
		message: `Mobile number ${phone} belongs to inactive shop "${existing.shopName}". Restore it instead of adding a duplicate.`,
	});
};

export const createCustomer = async (
	orgId: string,
	input: CreateCustomerInput,
	actorUserId?: string
) => {
	const { warehouseId, assignedEmployeeId, location, ...customerData } = input;
	await assertUniqueCustomerPhone(orgId, customerData.phone);

	const doc: Record<string, unknown> = {
		...customerData,
		orgId,
		createdBy: actorUserId ?? null,
		updatedBy: actorUserId ?? null,
	};
	if (location) {
		Object.assign(doc, buildCustomerLocationFields(location));
	}
	const customer = await Customer.create(doc);

	if (warehouseId) {
		const warehouse = await Warehouse.findOne({
			_id: warehouseId,
			orgId,
		}).lean();

		if (!warehouse) {
			throw new HTTPException(404, { message: "Warehouse not found" });
		}

		let resolvedEmployeeId: string | null = assignedEmployeeId ?? null;
		if (!resolvedEmployeeId && actorUserId) {
			const linkedEmployee = await Employee.findOne({
				orgId,
				userId: actorUserId,
				isActive: true,
			}).lean();
			resolvedEmployeeId = linkedEmployee?._id ?? null;
		}

		await CustomerBalance.findOneAndUpdate(
			{ orgId, warehouseId, customerId: customer._id },
			{
				$set: {
					assignedEmployeeId: resolvedEmployeeId,
					updatedBy: actorUserId ?? null,
				},
				$setOnInsert: {
					balancePaise: 0,
					createdBy: actorUserId ?? null,
				},
			},
			{ upsert: true, new: true }
		);
	}

	return customer;
};

export const updateCustomer = async (
	orgId: string,
	id: string,
	input: UpdateCustomerInput,
	actorUserId?: string
) => {
	if (input.phone !== undefined) {
		await assertUniqueCustomerPhone(orgId, input.phone, id);
	}

	const { location, ...rest } = input;
	const update: Record<string, unknown> = {};
	const setFields: Record<string, unknown> = { ...rest };
	if (actorUserId) {
		setFields.updatedBy = actorUserId;
	}

	if (location) {
		Object.assign(setFields, buildCustomerLocationFields(location));
	} else if (location === null) {
		update.$unset = {
			location: "",
			locationAccuracyMeters: "",
			locationSource: "",
			locationUpdatedAt: "",
		};
	}

	if (Object.keys(setFields).length > 0) {
		update.$set = setFields;
	}

	const customer = await Customer.findOneAndUpdate({ _id: id, orgId }, update, {
		new: true,
		runValidators: true,
	}).lean();

	if (!customer) {
		throw new HTTPException(404, { message: "Customer not found" });
	}

	return customer;
};

export const deactivateCustomer = async (
	orgId: string,
	id: string,
	actorUserId?: string
) => await updateCustomer(orgId, id, { isActive: false }, actorUserId);

type NearbyAggregateRow = {
	_id: string;
	address?: string | null;
	distanceInMeters: number;
	distanceKm: number;
	gstin?: string | null;
	location?: { coordinates?: number[]; type?: string } | null;
	locationAccuracyMeters?: number | null;
	locationSource?: string | null;
	name: string;
	phone?: string | null;
	shopName: string;
};

export const findNearbyCustomers = async (
	orgId: string,
	query: NearbyCustomersQuery
) => {
	const results = await Customer.aggregate<NearbyAggregateRow>([
		{
			$geoNear: {
				near: toGeoPoint(query.lat, query.lng),
				distanceField: "distanceInMeters",
				maxDistance: query.radiusKm * 1000,
				spherical: true,
				query: {
					orgId,
					isActive: true,
				},
			},
		},
		{
			$addFields: {
				distanceKm: {
					$round: [{ $divide: ["$distanceInMeters", 1000] }, 2],
				},
			},
		},
		{ $limit: query.limit },
		{
			$project: {
				_id: 1,
				shopName: 1,
				name: 1,
				phone: 1,
				gstin: 1,
				address: 1,
				location: 1,
				locationAccuracyMeters: 1,
				locationSource: 1,
				distanceInMeters: 1,
				distanceKm: 1,
			},
		},
	]);

	const customerIds = results.map((row) => row._id);
	const balanceMap = new Map<
		string,
		{ assignedEmployeeId: string | null; balancePaise: number }
	>();
	if (query.warehouseId && customerIds.length > 0) {
		const balances = await CustomerBalance.find({
			orgId,
			warehouseId: query.warehouseId,
			customerId: { $in: customerIds },
		})
			.select({ customerId: 1, balancePaise: 1, assignedEmployeeId: 1 })
			.lean();
		for (const row of balances) {
			balanceMap.set(row.customerId, {
				assignedEmployeeId: row.assignedEmployeeId ?? null,
				balancePaise: row.balancePaise,
			});
		}
	}

	const mapped = results
		.map((row) => {
			const coords = fromGeoPoint(row.location);
			const balanceInfo = balanceMap.get(row._id);
			return {
				...row,
				lat: coords?.lat ?? null,
				lng: coords?.lng ?? null,
				directionsUrl: coords
					? buildGoogleMapsDirectionsUrl(coords.lat, coords.lng)
					: null,
				balancePaise: balanceInfo?.balancePaise ?? 0,
				assignedEmployeeId: balanceInfo?.assignedEmployeeId ?? null,
			};
		})
		.filter((row) => {
			if (!query.assignedEmployeeId) {
				return true;
			}
			return row.assignedEmployeeId === query.assignedEmployeeId;
		});

	return mapped;
};

export const listCustomerBalances = async (
	orgId: string,
	query: ListCustomerBalancesQuery
) => {
	const filter: Record<string, unknown> = {
		orgId,
		warehouseId: query.warehouseId,
	};

	if (query.assignedEmployeeId) {
		filter.assignedEmployeeId = query.assignedEmployeeId;
	}

	if (query.onlyDue) {
		filter.balancePaise = { $gt: 0 };
	}

	const skip = (query.page - 1) * query.limit;
	const [balances, total] = await Promise.all([
		CustomerBalance.find(filter)
			.sort({ balancePaise: -1, updatedAt: -1 })
			.skip(skip)
			.limit(query.limit)
			.lean(),
		CustomerBalance.countDocuments(filter),
	]);

	const customerIds = balances.map((entry) => entry.customerId);
	const customers = await Customer.find({
		orgId,
		_id: { $in: customerIds },
	}).lean();
	const customerMap = new Map(customers.map((doc) => [doc._id, doc]));

	const items = balances.map((entry) => ({
		...entry,
		customer: customerMap.get(entry.customerId) ?? null,
	}));

	return {
		items: await attachAuditUserNames(items),
		total,
		page: query.page,
		limit: query.limit,
	};
};

export const assignCustomerEmployee = async (
	orgId: string,
	customerId: string,
	input: AssignCustomerEmployeeInput,
	actorUserId?: string
) => {
	const [customer, warehouse] = await Promise.all([
		Customer.findOne({ _id: customerId, orgId }).lean(),
		Warehouse.findOne({ _id: input.warehouseId, orgId }).lean(),
	]);

	if (!customer) {
		throw new HTTPException(404, { message: "Customer not found" });
	}

	if (!warehouse) {
		throw new HTTPException(404, { message: "Warehouse not found" });
	}

	return await CustomerBalance.findOneAndUpdate(
		{ orgId, warehouseId: input.warehouseId, customerId },
		{
			$set: {
				assignedEmployeeId: input.assignedEmployeeId,
				updatedBy: actorUserId ?? null,
			},
			$setOnInsert: {
				balancePaise: 0,
				createdBy: actorUserId ?? null,
			},
		},
		{ upsert: true, new: true, runValidators: true }
	).lean();
};

const NON_DIGITS_REGEX = /\D/gu;

export const getCustomerLedger = async (
	orgId: string,
	customerId: string,
	warehouseId?: string
) => {
	const customer = await Customer.findOne({ _id: customerId, orgId }).lean();
	if (!customer) {
		throw new HTTPException(404, { message: "Customer not found" });
	}

	const filter: Record<string, unknown> = { orgId, customerId };
	if (warehouseId) {
		filter.warehouseId = warehouseId;
	}

	const [balances, entries] = await Promise.all([
		CustomerBalance.find(filter).lean(),
		CustomerLedger.find(filter)
			.sort({ createdAt: -1, _id: -1 })
			.limit(100)
			.lean(),
	]);

	const totalDuePaise = balances.reduce(
		(sum, row) => sum + Math.max(0, row.balancePaise),
		0
	);
	const digits = (customer.phone ?? "").replace(NON_DIGITS_REGEX, "");
	const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;
	const statementText = [
		`*${customer.shopName}* — Account Statement`,
		`Owner: ${customer.name}`,
		`Total Pending Udhar: *${formatPaiseToINR(totalDuePaise)}*`,
	].join("\n");
	const whatsappUrl = normalizedPhone
		? `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(statementText)}`
		: `https://wa.me/?text=${encodeURIComponent(statementText)}`;

	return {
		customer,
		totalDuePaise,
		balances,
		entries,
		whatsappUrl,
	};
};
