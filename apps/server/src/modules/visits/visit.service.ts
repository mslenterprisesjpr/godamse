import { Customer } from "@godamse/db/models/customer.model";
import { CustomerBalance } from "@godamse/db/models/customer-balance.model";
import { Employee } from "@godamse/db/models/employee.model";
import { EmployeeWarehouse } from "@godamse/db/models/employee-warehouse.model";
import { ShopVisit } from "@godamse/db/models/shop-visit.model";
import { Warehouse } from "@godamse/db/models/warehouse.model";
import {
	buildGoogleMapsDirectionsUrl,
	fromGeoPoint,
	toGeoPoint,
} from "@godamse/utils";
import { HTTPException } from "hono/http-exception";
import type {
	AssignShopVisitsInput,
	ListShopVisitsQuery,
	UpdateShopVisitStatusInput,
} from "../../schemas/visit.schema";
import type { ActorScope } from "../access/access.service";
import { findNearbyCustomers } from "../master-data/customer.service";

const canManageWarehouse = (scope: ActorScope, warehouseId: string): boolean =>
	scope.isOwnerOrAdmin || scope.managedWarehouseIds.includes(warehouseId);

const assertCanManageWarehouse = (
	scope: ActorScope,
	warehouseId: string
): void => {
	if (!canManageWarehouse(scope, warehouseId)) {
		throw new HTTPException(403, {
			message: "Owner, admin, or warehouse manager permission required",
		});
	}
};

export const assignShopVisits = async (
	orgId: string,
	input: AssignShopVisitsInput,
	scope: ActorScope,
	actorUserId?: string
) => {
	assertCanManageWarehouse(scope, input.warehouseId);

	const uniqueCustomerIds = [...new Set(input.customerIds)];

	const [warehouse, employee, assignment, customers, existingVisits] =
		await Promise.all([
			Warehouse.findOne({
				_id: input.warehouseId,
				orgId,
				isActive: true,
			}).lean(),
			Employee.findOne({ _id: input.employeeId, orgId, isActive: true }).lean(),
			EmployeeWarehouse.findOne({
				orgId,
				employeeId: input.employeeId,
				warehouseId: input.warehouseId,
				isActive: true,
			}).lean(),
			Customer.find({
				_id: { $in: uniqueCustomerIds },
				orgId,
				isActive: true,
			})
				.select({ _id: 1, shopName: 1 })
				.lean(),
			ShopVisit.find({
				orgId,
				visitDate: input.visitDate,
				customerId: { $in: uniqueCustomerIds },
			}).lean(),
		]);

	if (!warehouse) {
		throw new HTTPException(404, { message: "Active warehouse not found" });
	}
	if (!employee) {
		throw new HTTPException(404, { message: "Active employee not found" });
	}
	if (!assignment) {
		throw new HTTPException(400, {
			message: "Employee is not actively assigned to this warehouse",
		});
	}

	const validCustomerMap = new Map(
		customers.map((doc) => [doc._id, doc.shopName])
	);
	const existingByCustomer = new Map(
		existingVisits.map((doc) => [doc.customerId, doc])
	);

	const skipped: Array<{
		customerId: string;
		employeeId: string;
		shopName: string;
	}> = [];
	const toCreate: Array<{
		createdBy: string | null;
		customerId: string;
		employeeId: string;
		orgId: string;
		status: "PENDING";
		updatedBy: string | null;
		visitDate: string;
		warehouseId: string;
	}> = [];
	const toReassignIds: string[] = [];

	for (const customerId of uniqueCustomerIds) {
		const shopName = validCustomerMap.get(customerId);
		if (!shopName) {
			continue;
		}
		const existing = existingByCustomer.get(customerId);
		if (!existing) {
			toCreate.push({
				orgId,
				warehouseId: input.warehouseId,
				employeeId: input.employeeId,
				customerId,
				visitDate: input.visitDate,
				status: "PENDING",
				createdBy: actorUserId ?? null,
				updatedBy: actorUserId ?? null,
			});
			continue;
		}
		if (existing.employeeId === input.employeeId) {
			continue;
		}
		if (input.overwriteExisting && existing.status === "PENDING") {
			toReassignIds.push(existing._id);
			continue;
		}
		skipped.push({
			customerId,
			shopName,
			employeeId: existing.employeeId,
		});
	}

	if (toCreate.length > 0) {
		await ShopVisit.insertMany(toCreate, { ordered: false });
	}
	if (toReassignIds.length > 0) {
		await ShopVisit.updateMany(
			{ _id: { $in: toReassignIds }, orgId },
			{
				$set: {
					employeeId: input.employeeId,
					warehouseId: input.warehouseId,
					updatedBy: actorUserId ?? null,
				},
			}
		);
	}

	return {
		assignedCount: toCreate.length + toReassignIds.length,
		createdCount: toCreate.length,
		reassignedCount: toReassignIds.length,
		skipped,
		visitDate: input.visitDate,
	};
};

export const listShopVisits = async (
	orgId: string,
	query: ListShopVisitsQuery,
	scope: ActorScope
) => {
	const filter: Record<string, unknown> = { orgId };

	if (query.visitDate) {
		filter.visitDate = query.visitDate;
	}

	if (scope.isOwnerOrAdmin) {
		if (query.warehouseId) {
			filter.warehouseId = query.warehouseId;
		}
		if (query.employeeId) {
			filter.employeeId = query.employeeId;
		}
	} else if (scope.managedWarehouseIds.length > 0) {
		if (query.warehouseId) {
			assertCanManageWarehouse(scope, query.warehouseId);
			filter.warehouseId = query.warehouseId;
		} else {
			filter.warehouseId = { $in: scope.managedWarehouseIds };
		}
		if (query.employeeId) {
			filter.employeeId = query.employeeId;
		}
	} else if (scope.employeeId) {
		filter.employeeId = scope.employeeId;
		if (query.warehouseId) {
			filter.warehouseId = query.warehouseId;
		}
	} else {
		return {
			items: [],
			total: 0,
			page: query.page,
			limit: query.limit,
			summary: { PENDING: 0, ORDER_TAKEN: 0, NO_ORDER: 0, CLOSED: 0 },
		};
	}

	const summaryFilter: Record<string, unknown> = { ...filter };
	if (query.status) {
		filter.status = query.status;
	}

	const skip = (query.page - 1) * query.limit;
	const [visits, total, statusGroups] = await Promise.all([
		ShopVisit.find(filter)
			.sort({ status: 1, createdAt: 1 })
			.skip(skip)
			.limit(query.limit)
			.lean(),
		ShopVisit.countDocuments(filter),
		ShopVisit.aggregate<{ _id: string; count: number }>([
			{ $match: summaryFilter },
			{ $group: { _id: "$status", count: { $sum: 1 } } },
		]),
	]);

	const summary = {
		PENDING: 0,
		ORDER_TAKEN: 0,
		NO_ORDER: 0,
		CLOSED: 0,
	};
	for (const group of statusGroups) {
		if (
			group._id === "PENDING" ||
			group._id === "ORDER_TAKEN" ||
			group._id === "NO_ORDER" ||
			group._id === "CLOSED"
		) {
			summary[group._id] = group.count;
		}
	}

	const customerIds = [...new Set(visits.map((row) => row.customerId))];
	const employeeIds = [...new Set(visits.map((row) => row.employeeId))];
	const warehouseIds = [...new Set(visits.map((row) => row.warehouseId))];

	const [customers, employees, warehouses, balances] = await Promise.all([
		Customer.find({ _id: { $in: customerIds }, orgId }).lean(),
		Employee.find({ _id: { $in: employeeIds }, orgId })
			.select({ _id: 1, name: 1 })
			.lean(),
		Warehouse.find({ _id: { $in: warehouseIds }, orgId })
			.select({ _id: 1, name: 1, code: 1 })
			.lean(),
		CustomerBalance.find({
			orgId,
			customerId: { $in: customerIds },
			warehouseId: { $in: warehouseIds },
		})
			.select({ customerId: 1, warehouseId: 1, balancePaise: 1 })
			.lean(),
	]);

	const customerMap = new Map(customers.map((doc) => [doc._id, doc]));
	const employeeMap = new Map(employees.map((doc) => [doc._id, doc.name]));
	const warehouseMap = new Map(
		warehouses.map((doc) => [doc._id, `${doc.name} (${doc.code})`])
	);
	const balanceMap = new Map(
		balances.map((doc) => [
			`${doc.warehouseId}:${doc.customerId}`,
			doc.balancePaise,
		])
	);

	const items = visits.map((visit) => {
		const customer = customerMap.get(visit.customerId) ?? null;
		const coords = fromGeoPoint(customer?.location);
		return {
			...visit,
			customer: customer
				? {
						_id: customer._id,
						shopName: customer.shopName,
						name: customer.name,
						phone: customer.phone ?? null,
						address: customer.address ?? null,
						lat: coords?.lat ?? null,
						lng: coords?.lng ?? null,
						directionsUrl: coords
							? buildGoogleMapsDirectionsUrl(coords.lat, coords.lng)
							: null,
					}
				: null,
			employeeName: employeeMap.get(visit.employeeId) ?? visit.employeeId,
			warehouseName: warehouseMap.get(visit.warehouseId) ?? visit.warehouseId,
			balancePaise:
				balanceMap.get(`${visit.warehouseId}:${visit.customerId}`) ?? 0,
		};
	});

	return { items, total, page: query.page, limit: query.limit, summary };
};

export const updateShopVisitStatus = async (
	orgId: string,
	id: string,
	input: UpdateShopVisitStatusInput,
	scope: ActorScope,
	actorUserId?: string
) => {
	const existing = await ShopVisit.findOne({ _id: id, orgId }).lean();
	if (!existing) {
		throw new HTTPException(404, { message: "Visit assignment not found" });
	}

	const isAssignedWorker =
		scope.employeeId !== null && scope.employeeId === existing.employeeId;
	if (!(canManageWarehouse(scope, existing.warehouseId) || isAssignedWorker)) {
		throw new HTTPException(403, {
			message: "You can only update your own assigned visits",
		});
	}

	const setFields: Record<string, unknown> = {
		status: input.status,
		visitedAt: input.status === "PENDING" ? null : new Date(),
	};
	if (actorUserId) {
		setFields.updatedBy = actorUserId;
	}
	if (input.note !== undefined) {
		setFields.note = input.note;
	}
	if (input.orderSaleId !== undefined) {
		setFields.orderSaleId = input.orderSaleId;
	}
	if (input.location) {
		setFields.visitedLocation = toGeoPoint(
			input.location.lat,
			input.location.lng
		);
	}

	const updated = await ShopVisit.findOneAndUpdate(
		{ _id: id, orgId },
		{ $set: setFields },
		{ new: true, runValidators: true }
	).lean();

	if (!updated) {
		throw new HTTPException(404, { message: "Visit assignment not found" });
	}

	return updated;
};

export const deleteShopVisit = async (
	orgId: string,
	id: string,
	scope: ActorScope
) => {
	const existing = await ShopVisit.findOne({ _id: id, orgId }).lean();
	if (!existing) {
		throw new HTTPException(404, { message: "Visit assignment not found" });
	}

	assertCanManageWarehouse(scope, existing.warehouseId);
	await ShopVisit.deleteOne({ _id: id, orgId });
	return { _id: id, deleted: true };
};

export const getEmployeeZoneShops = async (
	orgId: string,
	scope: ActorScope,
	requestedEmployeeId?: string
) => {
	let targetEmployeeId = scope.employeeId;
	if (requestedEmployeeId) {
		const isManagerOrAdmin =
			scope.isOwnerOrAdmin || scope.managedWarehouseIds.length > 0;
		if (!isManagerOrAdmin && requestedEmployeeId !== scope.employeeId) {
			throw new HTTPException(403, {
				message: "You can only view your own assigned area zone",
			});
		}
		targetEmployeeId = requestedEmployeeId;
	}

	if (!targetEmployeeId) {
		return { zone: null, employeeName: null, shops: [] };
	}

	const employee = await Employee.findOne({
		_id: targetEmployeeId,
		orgId,
		isActive: true,
	})
		.select({ _id: 1, name: 1, assignedZone: 1 })
		.lean();

	if (!employee) {
		return { zone: null, employeeName: null, shops: [] };
	}

	const rawZone = employee.assignedZone;
	const coords = fromGeoPoint(rawZone?.center);
	if (!(rawZone && coords)) {
		return { zone: null, employeeName: employee.name, shops: [] };
	}

	const shops = await findNearbyCustomers(orgId, {
		lat: coords.lat,
		lng: coords.lng,
		radiusKm: rawZone.radiusKm,
		limit: 100,
	});

	return {
		employeeName: employee.name,
		zone: {
			label: rawZone.label ?? null,
			lat: coords.lat,
			lng: coords.lng,
			radiusKm: rawZone.radiusKm,
			updatedAt: rawZone.updatedAt,
		},
		shops,
	};
};
