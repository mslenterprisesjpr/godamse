import { SHOP_VISIT_STATUSES } from "@godamse/db/models/shop-visit.model";
import { getTodayDateKey, isValidDateKey } from "@godamse/utils";
import { z } from "zod";
import { locationInputSchema } from "./master-data.schema";

const MAX_PAGE_LIMIT = 100;
const DEFAULT_PAGE_LIMIT = 50;

const dateKeySchema = z
	.string()
	.trim()
	.refine(isValidDateKey, "Expected date in YYYY-MM-DD format");

export const assignShopVisitsSchema = z.object({
	warehouseId: z.string().trim().min(1, "Warehouse ID is required"),
	employeeId: z.string().trim().min(1, "Employee ID is required"),
	visitDate: dateKeySchema.default(getTodayDateKey),
	customerIds: z
		.array(z.string().trim().min(1))
		.min(1, "Select at least one shop")
		.max(100, "Maximum 100 shops per batch"),
	overwriteExisting: z.boolean().default(false),
});

export const listShopVisitsQuerySchema = z.object({
	warehouseId: z.string().trim().optional(),
	employeeId: z.string().trim().optional(),
	visitDate: dateKeySchema.optional(),
	status: z.enum(SHOP_VISIT_STATUSES).optional(),
	page: z.coerce.number().int().positive().default(1),
	limit: z.coerce
		.number()
		.int()
		.positive()
		.max(MAX_PAGE_LIMIT)
		.default(DEFAULT_PAGE_LIMIT),
});

export const updateShopVisitStatusSchema = z.object({
	status: z.enum(SHOP_VISIT_STATUSES),
	note: z.string().trim().max(500).optional(),
	location: locationInputSchema.optional(),
	orderSaleId: z.string().trim().min(1).nullable().optional(),
});

export const myZoneQuerySchema = z.object({
	employeeId: z.string().trim().min(1).optional(),
});

export type AssignShopVisitsInput = z.infer<typeof assignShopVisitsSchema>;
export type ListShopVisitsQuery = z.infer<typeof listShopVisitsQuerySchema>;
export type MyZoneQuery = z.infer<typeof myZoneQuerySchema>;
export type UpdateShopVisitStatusInput = z.infer<
	typeof updateShopVisitStatusSchema
>;
