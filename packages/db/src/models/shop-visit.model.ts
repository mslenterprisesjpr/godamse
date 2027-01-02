import { generateId } from "@godamse/utils";
import type { InferSchemaType } from "mongoose";
import mongoose from "mongoose";
import { auditUserFields } from "./audit.schema";
import { geoPointSchema } from "./geo.schema";

const { Schema, model } = mongoose;

export const SHOP_VISIT_STATUSES = [
	"PENDING",
	"ORDER_TAKEN",
	"NO_ORDER",
	"CLOSED",
] as const;
export type ShopVisitStatus = (typeof SHOP_VISIT_STATUSES)[number];

const shopVisitSchema = new Schema(
	{
		_id: { type: String, required: true, default: generateId },
		orgId: { type: String, required: true },
		warehouseId: { type: String, ref: "Warehouse", required: true },
		employeeId: { type: String, ref: "Employee", required: true },
		customerId: { type: String, ref: "Customer", required: true },
		visitDate: { type: String, required: true },
		status: {
			type: String,
			enum: SHOP_VISIT_STATUSES,
			required: true,
			default: "PENDING",
		},
		note: { type: String, trim: true },
		visitedAt: { type: Date, default: null },
		visitedLocation: { type: geoPointSchema, default: undefined },
		orderSaleId: { type: String, ref: "Sale", default: null },
		...auditUserFields,
	},
	{ collection: "shopVisits", timestamps: true }
);

shopVisitSchema.index(
	{ orgId: 1, customerId: 1, visitDate: 1 },
	{ unique: true }
);
shopVisitSchema.index({ orgId: 1, employeeId: 1, visitDate: 1, status: 1 });
shopVisitSchema.index({ orgId: 1, warehouseId: 1, visitDate: 1, status: 1 });

export type ShopVisitDocument = InferSchemaType<typeof shopVisitSchema>;

export const ShopVisit = model("ShopVisit", shopVisitSchema);
