import { generateId } from "@godamse/utils";
import type { InferSchemaType } from "mongoose";
import mongoose from "mongoose";
import { auditUserFields } from "./audit.schema";

const { Schema, model } = mongoose;

export const PRE_ORDER_STATUSES = [
	"PENDING",
	"ASSIGNED",
	"DELIVERED",
	"CANCELLED",
] as const;
export type PreOrderStatus = (typeof PRE_ORDER_STATUSES)[number];

const preOrderItemSchema = new Schema(
	{
		productId: { type: String, ref: "Product", required: true },
		productName: { type: String, required: true },
		sku: { type: String, required: true },
		packUnit: { type: String, required: true },
		subUnit: { type: String, default: null },
		unitsPerPack: { type: Number, default: null },
		qtyOrdered: { type: Number, required: true, min: 1 },
		expectedPricePaise: { type: Number, default: null, min: 0 },
	},
	{ _id: false }
);

const preOrderSchema = new Schema(
	{
		_id: { type: String, required: true, default: generateId },
		orgId: { type: String, required: true },
		warehouseId: { type: String, ref: "Warehouse", required: true },
		orderNo: { type: String, required: true },
		orderDate: { type: String, required: true },
		expectedDeliveryDate: { type: String, required: true },
		customerId: { type: String, ref: "Customer", required: true },
		customerShopName: { type: String, required: true },
		customerName: { type: String, default: null },
		customerPhone: { type: String, default: null },
		customerAddress: { type: String, default: null },
		takenByEmployeeId: { type: String, ref: "Employee", default: null },
		takenByEmployeeName: { type: String, default: null },
		assignedDeliveryEmployeeId: {
			type: String,
			ref: "Employee",
			default: null,
		},
		assignedDeliveryEmployeeName: { type: String, default: null },
		deliveredByEmployeeId: { type: String, ref: "Employee", default: null },
		deliveredByEmployeeName: { type: String, default: null },
		deliveredAt: { type: Date, default: null },
		saleId: { type: String, ref: "Sale", default: null },
		status: {
			type: String,
			enum: PRE_ORDER_STATUSES,
			required: true,
			default: "PENDING",
		},
		items: { type: [preOrderItemSchema], required: true, default: [] },
		note: { type: String, trim: true, default: null },
		cancelReason: { type: String, trim: true, default: null },
		clientRequestId: { type: String, trim: true, default: null },
		...auditUserFields,
	},
	{ collection: "preOrders", timestamps: true }
);

preOrderSchema.index({ orgId: 1, orderNo: 1 }, { unique: true });
preOrderSchema.index(
	{ orgId: 1, clientRequestId: 1 },
	{
		unique: true,
		partialFilterExpression: { clientRequestId: { $type: "string" } },
	}
);
preOrderSchema.index({
	orgId: 1,
	warehouseId: 1,
	expectedDeliveryDate: 1,
	status: 1,
});
preOrderSchema.index({
	orgId: 1,
	assignedDeliveryEmployeeId: 1,
	expectedDeliveryDate: 1,
	status: 1,
});
preOrderSchema.index({ orgId: 1, takenByEmployeeId: 1, orderDate: -1 });

export type PreOrderDocument = InferSchemaType<typeof preOrderSchema>;

export const PreOrder = model("PreOrder", preOrderSchema);
