import { Counter } from "@godamse/db/models/counter.model";
import { Customer } from "@godamse/db/models/customer.model";
import { Employee } from "@godamse/db/models/employee.model";
import { EmployeeWarehouse } from "@godamse/db/models/employee-warehouse.model";
import { PreOrder } from "@godamse/db/models/pre-order.model";
import { Product } from "@godamse/db/models/product.model";
import { ShopVisit } from "@godamse/db/models/shop-visit.model";
import { StockBatch } from "@godamse/db/models/stock-batch.model";
import { Warehouse } from "@godamse/db/models/warehouse.model";
import {
	buildGoogleMapsDirectionsUrl,
	fromGeoPoint,
	getTodayDateKey,
} from "@godamse/utils";
import { HTTPException } from "hono/http-exception";
import type {
	AssignPreOrderDriverInput,
	CancelPreOrderInput,
	CreatePreOrderInput,
	ListPreOrdersQuery,
	PreOrderDemandQuery,
} from "../../schemas/pre-order.schema";
import type { ActorScope } from "../access/access.service";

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

const generateNextOrderNo = async (
	orgId: string,
	orderDate: string
): Promise<string> => {
	const compactDate = orderDate.replaceAll("-", "");
	const counter = await Counter.findOneAndUpdate(
		{ _id: `preorder:${orgId}:${compactDate}` },
		{ $inc: { seq: 1 } },
		{ upsert: true, new: true }
	).lean();
	const seq = String(counter?.seq ?? 1).padStart(3, "0");
	return `PO-${compactDate}-${seq}`;
};

const resolveTakenByEmployee = async (
	orgId: string,
	actorUserId: string,
	requestedEmployeeId?: string
): Promise<{ _id: string; name: string } | null> => {
	if (requestedEmployeeId) {
		const emp = await Employee.findOne({
			_id: requestedEmployeeId,
			orgId,
			isActive: true,
		})
			.select({ _id: 1, name: 1 })
			.lean();
		if (!emp) {
			throw new HTTPException(404, { message: "Booking employee not found" });
		}
		return emp;
	}
	return await Employee.findOne({ orgId, userId: actorUserId, isActive: true })
		.select({ _id: 1, name: 1 })
		.lean();
};

const resolveDeliveryEmployee = async (
	orgId: string,
	warehouseId: string,
	employeeId?: string | null
): Promise<{ _id: string; name: string } | null> => {
	if (!employeeId) {
		return null;
	}
	const [employee, mapping] = await Promise.all([
		Employee.findOne({ _id: employeeId, orgId, isActive: true })
			.select({ _id: 1, name: 1 })
			.lean(),
		EmployeeWarehouse.findOne({
			orgId,
			employeeId,
			warehouseId,
			isActive: true,
		}).lean(),
	]);
	if (!employee) {
		throw new HTTPException(404, { message: "Delivery employee not found" });
	}
	if (!mapping) {
		throw new HTTPException(400, {
			message: "Delivery employee is not actively assigned to this warehouse",
		});
	}
	return employee;
};

const buildMergedPreOrderItems = (
	rawItems: CreatePreOrderInput["items"],
	products: Array<{
		_id: string;
		defaultSellingPricePaise?: number | null;
		name: string;
		packUnit: string;
		sku: string;
		subUnit?: string | null;
		unitsPerPack?: number | null;
	}>
) => {
	const productMap = new Map(products.map((doc) => [doc._id, doc]));
	const mergedItems = new Map<
		string,
		{ expectedPricePaise?: number; qtyOrdered: number }
	>();
	for (const line of rawItems) {
		const prev = mergedItems.get(line.productId);
		if (prev) {
			prev.qtyOrdered += line.qtyOrdered;
			if (line.expectedPricePaise !== undefined) {
				prev.expectedPricePaise = line.expectedPricePaise;
			}
		} else {
			mergedItems.set(line.productId, {
				qtyOrdered: line.qtyOrdered,
				expectedPricePaise: line.expectedPricePaise,
			});
		}
	}

	const items: Array<{
		expectedPricePaise: number | null;
		packUnit: string;
		productId: string;
		productName: string;
		qtyOrdered: number;
		sku: string;
		subUnit: string | null;
		unitsPerPack: number | null;
	}> = [];
	for (const [productId, data] of mergedItems.entries()) {
		const product = productMap.get(productId);
		if (!product) {
			throw new HTTPException(404, {
				message: `Active product not found: ${productId}`,
			});
		}
		items.push({
			productId: product._id,
			productName: product.name,
			sku: product.sku,
			packUnit: product.packUnit,
			subUnit: product.subUnit ?? null,
			unitsPerPack: product.unitsPerPack ?? null,
			qtyOrdered: data.qtyOrdered,
			expectedPricePaise:
				data.expectedPricePaise ?? product.defaultSellingPricePaise ?? null,
		});
	}
	return items;
};

export const createPreOrder = async (
	orgId: string,
	actorUserId: string,
	input: CreatePreOrderInput
) => {
	if (input.clientRequestId) {
		const existing = await PreOrder.findOne({
			orgId,
			clientRequestId: input.clientRequestId,
		}).lean();
		if (existing) {
			return existing;
		}
	}

	const productIds = [...new Set(input.items.map((item) => item.productId))];
	const [warehouse, customer, products, takenBy, deliveryEmp] =
		await Promise.all([
			Warehouse.findOne({
				_id: input.warehouseId,
				orgId,
				isActive: true,
			}).lean(),
			Customer.findOne({
				_id: input.customerId,
				orgId,
				isActive: true,
			}).lean(),
			Product.find({
				_id: { $in: productIds },
				orgId,
				isActive: true,
			}).lean(),
			resolveTakenByEmployee(orgId, actorUserId, input.takenByEmployeeId),
			resolveDeliveryEmployee(
				orgId,
				input.warehouseId,
				input.assignedDeliveryEmployeeId
			),
		]);

	if (!warehouse) {
		throw new HTTPException(404, { message: "Active warehouse not found" });
	}
	if (!customer) {
		throw new HTTPException(404, { message: "Active shop not found" });
	}

	const items = buildMergedPreOrderItems(input.items, products);

	const orderDate = getTodayDateKey();
	const orderNo = await generateNextOrderNo(orgId, orderDate);

	const created = await PreOrder.create({
		orgId,
		warehouseId: warehouse._id,
		orderNo,
		orderDate,
		expectedDeliveryDate: input.expectedDeliveryDate,
		customerId: customer._id,
		customerShopName: customer.shopName,
		customerName: customer.name,
		customerPhone: customer.phone ?? null,
		customerAddress: customer.address ?? null,
		takenByEmployeeId: takenBy?._id ?? null,
		takenByEmployeeName: takenBy?.name ?? null,
		assignedDeliveryEmployeeId: deliveryEmp?._id ?? null,
		assignedDeliveryEmployeeName: deliveryEmp?.name ?? null,
		status: deliveryEmp ? "ASSIGNED" : "PENDING",
		items,
		note: input.note || null,
		clientRequestId: input.clientRequestId || null,
		createdBy: actorUserId,
		updatedBy: actorUserId,
	});

	await ShopVisit.updateOne(
		{
			orgId,
			customerId: customer._id,
			visitDate: orderDate,
			status: "PENDING",
		},
		{
			$set: {
				status: "ORDER_TAKEN",
				visitedAt: new Date(),
				updatedBy: actorUserId,
			},
		}
	);

	return created;
};

const applyPreOrderScopeFilter = (
	filter: Record<string, unknown>,
	query: ListPreOrdersQuery,
	scope: ActorScope
): boolean => {
	if (query.scope === "assigned_to_me") {
		if (!scope.employeeId) {
			return false;
		}
		filter.assignedDeliveryEmployeeId = scope.employeeId;
		return true;
	}
	if (query.scope === "booked_by_me") {
		if (!scope.employeeId) {
			return false;
		}
		filter.takenByEmployeeId = scope.employeeId;
		return true;
	}

	if (scope.isOwnerOrAdmin) {
		if (query.warehouseId) {
			filter.warehouseId = query.warehouseId;
		}
		return true;
	}
	if (scope.managedWarehouseIds.length > 0) {
		if (query.warehouseId) {
			assertCanManageWarehouse(scope, query.warehouseId);
			filter.warehouseId = query.warehouseId;
		} else {
			filter.warehouseId = { $in: scope.managedWarehouseIds };
		}
		return true;
	}
	if (scope.employeeId) {
		filter.$or = [
			{ assignedDeliveryEmployeeId: scope.employeeId },
			{ takenByEmployeeId: scope.employeeId },
		];
		return true;
	}
	return false;
};

export const listPreOrders = async (
	orgId: string,
	query: ListPreOrdersQuery,
	scope: ActorScope
) => {
	const filter: Record<string, unknown> = { orgId };
	if (!applyPreOrderScopeFilter(filter, query, scope)) {
		return {
			items: [],
			total: 0,
			page: query.page,
			limit: query.limit,
			summary: { PENDING: 0, ASSIGNED: 0, DELIVERED: 0, CANCELLED: 0 },
		};
	}

	if (query.expectedDeliveryDate) {
		filter.expectedDeliveryDate = query.expectedDeliveryDate;
	}
	if (query.takenByEmployeeId) {
		filter.takenByEmployeeId = query.takenByEmployeeId;
	}
	if (query.assignedDeliveryEmployeeId) {
		filter.assignedDeliveryEmployeeId = query.assignedDeliveryEmployeeId;
	}
	if (query.customerId) {
		filter.customerId = query.customerId;
	}

	const summaryFilter: Record<string, unknown> = { ...filter };
	if (query.status) {
		filter.status = query.status;
	}

	const skip = (query.page - 1) * query.limit;
	const [orders, total, groups] = await Promise.all([
		PreOrder.find(filter)
			.sort({ expectedDeliveryDate: 1, createdAt: -1 })
			.skip(skip)
			.limit(query.limit)
			.lean(),
		PreOrder.countDocuments(filter),
		PreOrder.aggregate<{ _id: string; count: number }>([
			{ $match: summaryFilter },
			{ $group: { _id: "$status", count: { $sum: 1 } } },
		]),
	]);

	const summary = {
		PENDING: 0,
		ASSIGNED: 0,
		DELIVERED: 0,
		CANCELLED: 0,
	};
	for (const group of groups) {
		if (
			group._id === "PENDING" ||
			group._id === "ASSIGNED" ||
			group._id === "DELIVERED" ||
			group._id === "CANCELLED"
		) {
			summary[group._id] = group.count;
		}
	}

	const customerIds = [...new Set(orders.map((doc) => doc.customerId))];
	const warehouseIds = [...new Set(orders.map((doc) => doc.warehouseId))];
	const [customers, warehouses] = await Promise.all([
		Customer.find({ _id: { $in: customerIds }, orgId })
			.select({ _id: 1, location: 1 })
			.lean(),
		Warehouse.find({ _id: { $in: warehouseIds }, orgId })
			.select({ _id: 1, name: 1, code: 1 })
			.lean(),
	]);

	const customerMap = new Map(customers.map((doc) => [doc._id, doc]));
	const warehouseMap = new Map(
		warehouses.map((doc) => [doc._id, `${doc.name} (${doc.code})`])
	);

	const items = orders.map((order) => {
		const customer = customerMap.get(order.customerId);
		const coords = fromGeoPoint(customer?.location);
		return {
			...order,
			warehouseName: warehouseMap.get(order.warehouseId) ?? order.warehouseId,
			directionsUrl: coords
				? buildGoogleMapsDirectionsUrl(coords.lat, coords.lng)
				: null,
		};
	});

	return { items, total, page: query.page, limit: query.limit, summary };
};

export const assignPreOrderDriver = async (
	orgId: string,
	actorUserId: string,
	input: AssignPreOrderDriverInput,
	scope: ActorScope
) => {
	const orders = await PreOrder.find({
		orgId,
		_id: { $in: input.preOrderIds },
		status: { $in: ["PENDING", "ASSIGNED"] },
	}).lean();

	if (orders.length === 0) {
		throw new HTTPException(404, {
			message: "No pending/assigned pre-orders found to update",
		});
	}

	const warehouseIds = [...new Set(orders.map((doc) => doc.warehouseId))];
	for (const warehouseId of warehouseIds) {
		assertCanManageWarehouse(scope, warehouseId);
	}

	let deliveryEmployee: { _id: string; name: string } | null = null;
	if (input.deliveryEmployeeId) {
		deliveryEmployee = await Employee.findOne({
			_id: input.deliveryEmployeeId,
			orgId,
			isActive: true,
		})
			.select({ _id: 1, name: 1 })
			.lean();
		if (!deliveryEmployee) {
			throw new HTTPException(404, { message: "Delivery employee not found" });
		}
		for (const warehouseId of warehouseIds) {
			// biome-ignore lint/performance/noAwaitInLoops: bounded by distinct warehouses
			const mapping = await EmployeeWarehouse.findOne({
				orgId,
				employeeId: deliveryEmployee._id,
				warehouseId,
				isActive: true,
			}).lean();
			if (!mapping) {
				throw new HTTPException(400, {
					message:
						"Delivery employee is not actively assigned to all selected warehouses",
				});
			}
		}
	}

	const result = await PreOrder.updateMany(
		{
			orgId,
			_id: { $in: orders.map((doc) => doc._id) },
			status: { $in: ["PENDING", "ASSIGNED"] },
		},
		{
			$set: {
				assignedDeliveryEmployeeId: deliveryEmployee?._id ?? null,
				assignedDeliveryEmployeeName: deliveryEmployee?.name ?? null,
				status: deliveryEmployee ? "ASSIGNED" : "PENDING",
				updatedBy: actorUserId,
			},
		}
	);

	return {
		modifiedCount: result.modifiedCount,
		deliveryEmployeeName: deliveryEmployee?.name ?? null,
	};
};

export const cancelPreOrder = async (
	orgId: string,
	id: string,
	actorUserId: string,
	input: CancelPreOrderInput,
	scope: ActorScope
) => {
	const existing = await PreOrder.findOne({ _id: id, orgId }).lean();
	if (!existing) {
		throw new HTTPException(404, { message: "Pre-order not found" });
	}
	if (existing.status === "DELIVERED") {
		throw new HTTPException(400, {
			message: "Delivered pre-orders cannot be cancelled",
		});
	}

	const isBooker =
		scope.employeeId !== null &&
		scope.employeeId === existing.takenByEmployeeId;
	if (!(canManageWarehouse(scope, existing.warehouseId) || isBooker)) {
		throw new HTTPException(403, {
			message: "Permission required to cancel this pre-order",
		});
	}

	const updated = await PreOrder.findOneAndUpdate(
		{ _id: id, orgId, status: { $in: ["PENDING", "ASSIGNED"] } },
		{
			$set: {
				status: "CANCELLED",
				cancelReason: input.reason || null,
				updatedBy: actorUserId,
			},
		},
		{ new: true }
	).lean();

	if (!updated) {
		throw new HTTPException(409, {
			message: "Pre-order can no longer be cancelled",
		});
	}

	return updated;
};

export const getPreOrderDemandSummary = async (
	orgId: string,
	query: PreOrderDemandQuery,
	scope: ActorScope
) => {
	assertCanManageWarehouse(scope, query.warehouseId);

	const [demandRows, stockRows] = await Promise.all([
		PreOrder.aggregate<{
			_id: string;
			orderCount: number;
			packUnit: string;
			productName: string;
			qtyOrdered: number;
			sku: string;
			subUnit: string | null;
			unitsPerPack: number | null;
		}>([
			{
				$match: {
					orgId,
					warehouseId: query.warehouseId,
					expectedDeliveryDate: query.expectedDeliveryDate,
					status: { $in: ["PENDING", "ASSIGNED"] },
				},
			},
			{ $unwind: "$items" },
			{
				$group: {
					_id: "$items.productId",
					productName: { $first: "$items.productName" },
					sku: { $first: "$items.sku" },
					packUnit: { $first: "$items.packUnit" },
					subUnit: { $first: "$items.subUnit" },
					unitsPerPack: { $first: "$items.unitsPerPack" },
					qtyOrdered: { $sum: "$items.qtyOrdered" },
					orderCount: { $sum: 1 },
				},
			},
			{ $sort: { productName: 1 } },
		]),
		StockBatch.aggregate<{ _id: string; qtyAvailable: number }>([
			{
				$match: {
					orgId,
					warehouseId: query.warehouseId,
					qtyRemaining: { $gt: 0 },
				},
			},
			{
				$group: {
					_id: "$productId",
					qtyAvailable: { $sum: "$qtyRemaining" },
				},
			},
		]),
	]);

	const stockMap = new Map(stockRows.map((row) => [row._id, row.qtyAvailable]));

	const items = demandRows.map((row) => {
		const qtyAvailable = stockMap.get(row._id) ?? 0;
		return {
			productId: row._id,
			productName: row.productName,
			sku: row.sku,
			packUnit: row.packUnit,
			subUnit: row.subUnit,
			unitsPerPack: row.unitsPerPack,
			qtyOrdered: row.qtyOrdered,
			qtyAvailable,
			shortQty: Math.max(0, row.qtyOrdered - qtyAvailable),
			orderCount: row.orderCount,
		};
	});

	return {
		warehouseId: query.warehouseId,
		expectedDeliveryDate: query.expectedDeliveryDate,
		items,
	};
};
