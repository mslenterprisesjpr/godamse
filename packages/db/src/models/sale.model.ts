import { generateId } from "@godamse/utils";
import type { InferSchemaType } from "mongoose";
import mongoose from "mongoose";

const { Schema, model } = mongoose;

export const SALE_SOURCES = ["DIRECT", "PRE_ORDER"] as const;
export type SaleSource = (typeof SALE_SOURCES)[number];

export const SALE_PAYMENT_MODES = [
	"CASH",
	"WORKER_UPI",
	"CREDIT",
	"WAREHOUSE_UPI",
] as const;

const saleBatchAllocationSchema = new Schema(
	{
		bucketItemId: { type: String, required: true },
		sourceBatchId: { type: String, ref: "StockBatch", required: true },
		qty: { type: Number, required: true, min: 1 },
		unitCostPaise: { type: Number, required: true, min: 0 },
	},
	{ _id: false }
);

const saleItemSchema = new Schema(
	{
		productId: { type: String, ref: "Product", required: true },
		productName: { type: String, required: true },
		sku: { type: String, required: true },
		packUnit: { type: String, required: true },
		subUnit: { type: String, default: null },
		unitsPerPack: { type: Number, default: null },
		qty: { type: Number, required: true, min: 1 },
		sellingPricePaise: { type: Number, required: true, min: 0 },
		lineTotalPaise: { type: Number, required: true, min: 0 },
		cgstPercent: { type: Number, required: true, default: 0 },
		sgstPercent: { type: Number, required: true, default: 0 },
		igstPercent: { type: Number, required: true, default: 0 },
		taxablePaise: { type: Number, required: true, min: 0 },
		cgstPaise: { type: Number, required: true, min: 0 },
		sgstPaise: { type: Number, required: true, min: 0 },
		igstPaise: { type: Number, required: true, min: 0, default: 0 },
		cogsPaise: { type: Number, required: true, min: 0 },
		grossProfitPaise: { type: Number, required: true },
		batchAllocations: {
			type: [saleBatchAllocationSchema],
			required: true,
			default: [],
		},
	},
	{ _id: false }
);

const salePaymentSchema = new Schema(
	{
		mode: { type: String, enum: SALE_PAYMENT_MODES, required: true },
		amountPaise: { type: Number, required: true, min: 1 },
		note: { type: String, trim: true, default: null },
	},
	{ _id: false }
);

const saleSchema = new Schema(
	{
		_id: { type: String, required: true, default: generateId },
		orgId: { type: String, required: true },
		warehouseId: { type: String, ref: "Warehouse", required: true },
		warehouseName: { type: String, required: true },
		warehouseGstin: { type: String, default: null },
		bucketId: { type: String, ref: "EmployeeBucket", required: true },
		employeeId: { type: String, ref: "Employee", required: true },
		employeeName: { type: String, required: true },
		customerId: { type: String, ref: "Customer", default: null },
		customerShopName: { type: String, default: null },
		customerName: { type: String, default: null },
		customerPhone: { type: String, default: null },
		customerGstin: { type: String, default: null },
		customerAddress: { type: String, default: null },
		billNo: { type: String, required: true },
		billToken: { type: String, required: true },
		saleSource: {
			type: String,
			enum: SALE_SOURCES,
			required: true,
			default: "DIRECT",
		},
		preOrderId: { type: String, ref: "PreOrder", default: null },
		preOrderNo: { type: String, default: null },
		preOrderDate: { type: String, default: null },
		preOrderTakenByEmployeeId: {
			type: String,
			ref: "Employee",
			default: null,
		},
		preOrderTakenByEmployeeName: { type: String, default: null },
		saleDate: { type: String, required: true },
		soldAt: { type: Date, required: true, default: Date.now },
		items: { type: [saleItemSchema], required: true, default: [] },
		payments: { type: [salePaymentSchema], required: true, default: [] },
		taxableAmountPaise: { type: Number, required: true, min: 0 },
		cgstPaise: { type: Number, required: true, min: 0 },
		sgstPaise: { type: Number, required: true, min: 0 },
		igstPaise: { type: Number, required: true, min: 0, default: 0 },
		totalAmountPaise: { type: Number, required: true, min: 0 },
		cogsPaise: { type: Number, required: true, min: 0 },
		grossProfitPaise: { type: Number, required: true },
		cashPaise: { type: Number, required: true, default: 0, min: 0 },
		workerUpiPaise: { type: Number, required: true, default: 0, min: 0 },
		warehouseUpiPaise: { type: Number, required: true, default: 0, min: 0 },
		creditPaise: { type: Number, required: true, default: 0, min: 0 },
		totalQty: { type: Number, required: true, min: 1 },
		note: { type: String, trim: true, default: null },
		clientRequestId: { type: String, trim: true, default: null },
		createdBy: { type: String, required: true },
	},
	{ collection: "sales", timestamps: true }
);

saleSchema.index({ orgId: 1, warehouseId: 1, soldAt: -1, employeeId: 1 });
saleSchema.index(
	{ orgId: 1, clientRequestId: 1 },
	{
		unique: true,
		partialFilterExpression: { clientRequestId: { $type: "string" } },
	}
);
saleSchema.index({ billToken: 1 }, { unique: true });
saleSchema.index({ orgId: 1, billNo: 1 }, { unique: true });
saleSchema.index({ orgId: 1, saleDate: -1, employeeId: 1 });
saleSchema.index({ orgId: 1, saleSource: 1, saleDate: -1 });
saleSchema.index(
	{ orgId: 1, preOrderId: 1 },
	{
		unique: true,
		partialFilterExpression: { preOrderId: { $type: "string" } },
	}
);

export type SaleDocument = InferSchemaType<typeof saleSchema>;

export const Sale = model("Sale", saleSchema);
