import { Warehouse } from "@godamse/db/models/warehouse.model";
import { toGeoPoint } from "@godamse/utils";
import { HTTPException } from "hono/http-exception";
import { attachAuditUserNames } from "../../lib/audit-users";
import { escapeRegex } from "../../lib/regex";
import type {
	CreateWarehouseInput,
	ListMasterQuery,
	LocationInput,
	UpdateWarehouseInput,
} from "../../schemas/master-data.schema";

const buildWarehouseLocationSet = (location: LocationInput) => ({
	location: toGeoPoint(location.lat, location.lng),
	locationUpdatedAt: new Date(),
});

export const listWarehouses = async (orgId: string, query: ListMasterQuery) => {
	const filter: Record<string, unknown> = { orgId };

	if (!query.includeInactive) {
		filter.isActive = true;
	}

	if (query.search) {
		const pattern = new RegExp(escapeRegex(query.search), "iu");
		filter.$or = [{ name: pattern }, { code: pattern }, { address: pattern }];
	}

	const skip = (query.page - 1) * query.limit;
	const [items, total] = await Promise.all([
		Warehouse.find(filter)
			.sort({ isActive: -1, name: 1 })
			.skip(skip)
			.limit(query.limit)
			.lean(),
		Warehouse.countDocuments(filter),
	]);

	return {
		items: await attachAuditUserNames(items),
		total,
		page: query.page,
		limit: query.limit,
	};
};

export const getWarehouseById = async (orgId: string, id: string) => {
	const warehouse = await Warehouse.findOne({ _id: id, orgId }).lean();
	if (!warehouse) {
		throw new HTTPException(404, { message: "Warehouse not found" });
	}

	return warehouse;
};

export const createWarehouse = async (
	orgId: string,
	input: CreateWarehouseInput,
	actorUserId?: string
) => {
	const { location, ...rest } = input;
	const doc: Record<string, unknown> = {
		...rest,
		orgId,
		createdBy: actorUserId ?? null,
		updatedBy: actorUserId ?? null,
	};
	if (location) {
		Object.assign(doc, buildWarehouseLocationSet(location));
	}
	return await Warehouse.create(doc);
};

export const updateWarehouse = async (
	orgId: string,
	id: string,
	input: UpdateWarehouseInput,
	actorUserId?: string
) => {
	const { location, ...rest } = input;
	const update: Record<string, unknown> = {};
	const setFields: Record<string, unknown> = { ...rest };
	if (actorUserId) {
		setFields.updatedBy = actorUserId;
	}

	if (location) {
		Object.assign(setFields, buildWarehouseLocationSet(location));
	} else if (location === null) {
		update.$unset = { location: "", locationUpdatedAt: "" };
	}

	if (Object.keys(setFields).length > 0) {
		update.$set = setFields;
	}

	const warehouse = await Warehouse.findOneAndUpdate(
		{ _id: id, orgId },
		update,
		{ new: true, runValidators: true }
	).lean();

	if (!warehouse) {
		throw new HTTPException(404, { message: "Warehouse not found" });
	}

	return warehouse;
};

export const deactivateWarehouse = async (
	orgId: string,
	id: string,
	actorUserId?: string
) => await updateWarehouse(orgId, id, { isActive: false }, actorUserId);
