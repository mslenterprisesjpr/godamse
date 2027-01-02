import { generateId } from "@godamse/utils";
import type { InferSchemaType } from "mongoose";
import mongoose from "mongoose";
import { auditUserFields } from "./audit.schema";
import { geoPointSchema } from "./geo.schema";

const { Schema, model } = mongoose;

const assignedZoneSchema = new Schema(
	{
		label: { type: String, trim: true },
		center: { type: geoPointSchema, required: true },
		radiusKm: { type: Number, required: true, min: 0.5, max: 100, default: 7 },
		updatedAt: { type: Date, required: true, default: Date.now },
	},
	{ _id: false }
);

const employeeSchema = new Schema(
	{
		_id: { type: String, required: true, default: generateId },
		orgId: { type: String, required: true },
		name: { type: String, required: true, trim: true },
		phone: { type: String, trim: true },
		userId: { type: String, default: null },
		assignedZone: { type: assignedZoneSchema, default: undefined },
		isActive: { type: Boolean, required: true, default: true },
		...auditUserFields,
	},
	{ collection: "employees", timestamps: true }
);

employeeSchema.index(
	{ orgId: 1, userId: 1 },
	{
		unique: true,
		partialFilterExpression: { userId: { $type: "string" } },
	}
);
employeeSchema.index({ orgId: 1, isActive: 1, name: 1 });

export type EmployeeDocument = InferSchemaType<typeof employeeSchema>;

export const Employee = model("Employee", employeeSchema);
