import { PRE_ORDER_STATUSES } from "@godamse/db/models/pre-order.model";
import { getTodayDateKey, isValidDateKey } from "@godamse/utils";
import { z } from "zod";

const MAX_PAGE_LIMIT = 100;
const DEFAULT_PAGE_LIMIT = 30;

const dateKeySchema = z
	.string()
	.trim()
	.refine(isValidDateKey, "Expected date in YYYY-MM-DD format");

export const preOrderItemInputSchema = z.object({
	productId: z.string().trim().min(1, "Product is required"),
	qtyOrdered: z.coerce
		.number()
		.int("Quantity must be a whole number")
		.positive("Quantity must be greater than 0"),
	expectedPricePaise: z.coerce.number().int().min(0).optional(),
});

export const createPreOrderSchema = z.object({
	warehouseId: z.string().trim().min(1, "Warehouse is required"),
	customerId: z.string().trim().min(1, "Shop (customer) is required"),
	expectedDeliveryDate: dateKeySchema.default(getTodayDateKey),
	takenByEmployeeId: z.string().trim().min(1).optional(),
	assignedDeliveryEmployeeId: z.string().trim().min(1).nullable().optional(),
	items: z
		.array(preOrderItemInputSchema)
		.min(1, "Add at least one product line"),
	note: z.string().trim().max(500).optional(),
	clientRequestId: z.string().trim().min(1).max(100).optional(),
});

export const listPreOrdersQuerySchema = z.object({
	warehouseId: z.string().trim().optional(),
	expectedDeliveryDate: dateKeySchema.optional(),
	status: z.enum(PRE_ORDER_STATUSES).optional(),
	takenByEmployeeId: z.string().trim().optional(),
	assignedDeliveryEmployeeId: z.string().trim().optional(),
	customerId: z.string().trim().optional(),
	scope: z.enum(["all", "assigned_to_me", "booked_by_me"]).default("all"),
	page: z.coerce.number().int().positive().default(1),
	limit: z.coerce
		.number()
		.int()
		.positive()
		.max(MAX_PAGE_LIMIT)
		.default(DEFAULT_PAGE_LIMIT),
});

export const assignPreOrderDriverSchema = z.object({
	preOrderIds: z
		.array(z.string().trim().min(1))
		.min(1, "Select at least one pre-order")
		.max(100),
	deliveryEmployeeId: z.string().trim().min(1).nullable(),
});

export const cancelPreOrderSchema = z.object({
	reason: z.string().trim().max(300).optional(),
});

export const preOrderDemandQuerySchema = z.object({
	warehouseId: z.string().trim().min(1, "Warehouse is required"),
	expectedDeliveryDate: dateKeySchema.default(getTodayDateKey),
});

export type CreatePreOrderInput = z.infer<typeof createPreOrderSchema>;
export type ListPreOrdersQuery = z.infer<typeof listPreOrdersQuerySchema>;
export type AssignPreOrderDriverInput = z.infer<
	typeof assignPreOrderDriverSchema
>;
export type CancelPreOrderInput = z.infer<typeof cancelPreOrderSchema>;
export type PreOrderDemandQuery = z.infer<typeof preOrderDemandQuerySchema>;
