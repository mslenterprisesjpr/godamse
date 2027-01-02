import { z } from "zod";

const MAX_PAGE_LIMIT = 100;
const DEFAULT_PAGE_LIMIT = 20;

export const WAREHOUSE_ROLES = [
	"MANAGER",
	"SALESPERSON",
	"DRIVER",
	"WORKER",
] as const;
export const ORG_ASSIGNABLE_ROLES = ["member", "admin"] as const;
export const STAFF_TABS = ["active", "past", "all"] as const;

export const employeeIdParamSchema = z.object({
	id: z.string().trim().min(1, "Employee ID is required"),
});

export const warehouseIdParamSchema = z.object({
	warehouseId: z.string().trim().min(1, "Warehouse ID is required"),
});

export const employeeHistoryParamSchema = z.object({
	id: z.string().trim().min(1, "Employee ID is required"),
	warehouseId: z.string().trim().min(1, "Warehouse ID is required"),
});

export const listEmployeesQuerySchema = z.object({
	search: z.string().trim().optional(),
	includeInactive: z
		.enum(["true", "false"])
		.transform((val) => val === "true")
		.optional(),
	page: z.coerce.number().int().positive().default(1),
	limit: z.coerce
		.number()
		.int()
		.positive()
		.max(MAX_PAGE_LIMIT)
		.default(DEFAULT_PAGE_LIMIT),
});

export const listWarehouseStaffQuerySchema = z.object({
	tab: z.enum(STAFF_TABS).default("active"),
});

export const createEmployeeLoginSchema = z.object({
	email: z
		.email("Enter a valid login email")
		.transform((val) => val.toLowerCase()),
	password: z
		.string()
		.min(8, "Password must be at least 8 characters")
		.max(128, "Password must be at most 128 characters"),
	orgRole: z.enum(ORG_ASSIGNABLE_ROLES).default("member"),
	sendCredentialsEmail: z.boolean().default(true),
});

export const createEmployeeSchema = z
	.object({
		name: z.string().trim().min(2, "Employee name is required"),
		phone: z.string().trim().optional(),
		userId: z.string().trim().min(1).nullable().optional(),
		loginAccount: createEmployeeLoginSchema.optional(),
		warehouseId: z.string().trim().min(1).optional(),
		role: z.enum(WAREHOUSE_ROLES).default("WORKER"),
	})
	.refine((data) => !(data.userId && data.loginAccount), {
		message: "Choose either an existing member or create a new login account",
		path: ["loginAccount"],
	});

export const assignedZoneInputSchema = z.object({
	label: z.string().trim().max(80).optional(),
	lat: z.number().finite().min(-90).max(90),
	lng: z.number().finite().min(-180).max(180),
	radiusKm: z.number().finite().min(0.5).max(100).default(7),
});

export const updateEmployeeSchema = z.object({
	name: z.string().trim().min(2).optional(),
	phone: z.string().trim().optional(),
	userId: z.string().trim().min(1).nullable().optional(),
	assignedZone: assignedZoneInputSchema.nullable().optional(),
	isActive: z.boolean().optional(),
});

export const assignEmployeeWarehouseSchema = z.object({
	warehouseId: z.string().trim().min(1, "Warehouse ID is required"),
	role: z.enum(WAREHOUSE_ROLES).default("WORKER"),
});

export const transferEmployeeSchema = z
	.object({
		fromWarehouseId: z.string().trim().min(1, "Source warehouse is required"),
		toWarehouseId: z.string().trim().min(1, "Target warehouse is required"),
		role: z.enum(WAREHOUSE_ROLES).default("WORKER"),
	})
	.refine((data) => data.fromWarehouseId !== data.toWarehouseId, {
		message: "Source and target warehouses must be different",
		path: ["toWarehouseId"],
	});

export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
export type ListWarehouseStaffQuery = z.infer<
	typeof listWarehouseStaffQuerySchema
>;
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type AssignEmployeeWarehouseInput = z.infer<
	typeof assignEmployeeWarehouseSchema
>;
export type AssignedZoneInput = z.infer<typeof assignedZoneInputSchema>;
export type TransferEmployeeInput = z.infer<typeof transferEmployeeSchema>;
