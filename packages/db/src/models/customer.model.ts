import { generateId, LOCATION_SOURCES } from "@godamse/utils";
import type { InferSchemaType } from "mongoose";
import mongoose from "mongoose";
import { auditUserFields } from "./audit.schema";
import { geoPointSchema } from "./geo.schema";

const { Schema, model } = mongoose;

const customerSchema = new Schema(
	{
		_id: { type: String, required: true, default: generateId },
		orgId: { type: String, required: true },
		name: { type: String, required: true, trim: true },
		shopName: { type: String, required: true, trim: true },
		phone: { type: String, required: true, trim: true },
		gstin: { type: String, trim: true, uppercase: true },
		address: { type: String, trim: true },
		location: { type: geoPointSchema, default: undefined },
		locationAccuracyMeters: { type: Number, min: 0 },
		locationSource: { type: String, enum: LOCATION_SOURCES },
		locationUpdatedAt: { type: Date },
		isActive: { type: Boolean, required: true, default: true },
		...auditUserFields,
	},
	{ collection: "customers", timestamps: true }
);

customerSchema.index({ orgId: 1, isActive: 1, shopName: 1 });
customerSchema.index({ orgId: 1, phone: 1 }, { unique: true });
customerSchema.index(
	{ orgId: 1, location: "2dsphere" },
	{ partialFilterExpression: { location: { $exists: true } } }
);

export type CustomerDocument = InferSchemaType<typeof customerSchema>;

export const Customer = model("Customer", customerSchema);
