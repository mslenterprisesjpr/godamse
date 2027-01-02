import {
	isValidIndianPhone,
	LOCATION_SOURCES,
	normalizeIndianPhone,
} from "@godamse/utils";
import { z } from "zod";

const MAX_RADIUS_KM = 100;
const DEFAULT_RADIUS_KM = 7;

export const locationInputSchema = z.object({
	lat: z.number().finite().min(-90).max(90),
	lng: z.number().finite().min(-180).max(180),
	accuracyMeters: z.number().finite().min(0).max(100_000).optional(),
	source: z.enum(LOCATION_SOURCES).optional(),
});

const indianPhoneSchema = z
	.string()
	.trim()
	.min(1, "Mobile number is required")
	.transform(normalizeIndianPhone)
	.refine(isValidIndianPhone, "Enter a valid 10-digit Indian mobile number");

const MAX_PAGE_LIMIT = 100;
const DEFAULT_PAGE_LIMIT = 20;

export const idParamSchema = z.object({
	id: z.string().trim().min(1, "ID is required"),
});

export const listMasterQuerySchema = z.object({
	search: z.string().trim().optional(),
	includeInactive: z
		.enum(["true", "false"])
		.transform((val) => val === "true")
		.optional(),
	hasLocation: z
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

export const createWarehouseSchema = z.object({
	name: z.string().trim().min(2, "Warehouse name is required"),
	code: z
		.string()
		.trim()
		.min(2, "Warehouse code is required")
		.max(20, "Code must be at most 20 characters")
		.transform((val) => val.toUpperCase()),
	address: z.string().trim().optional(),
	phone: z.string().trim().optional(),
	gstin: z
		.string()
		.trim()
		.transform((val) => val.toUpperCase())
		.optional(),
	upiId: z.string().trim().optional(),
	location: locationInputSchema.optional(),
});

export const updateWarehouseSchema = createWarehouseSchema.partial().extend({
	isActive: z.boolean().optional(),
	gstin: z
		.string()
		.trim()
		.transform((val) => val.toUpperCase())
		.nullable()
		.optional(),
	location: locationInputSchema.nullable().optional(),
});

export const createProductSchema = z.object({
	name: z.string().trim().min(2, "Product name is required"),
	sku: z
		.string()
		.trim()
		.min(2, "SKU is required")
		.max(40, "SKU must be at most 40 characters")
		.transform((val) => val.toUpperCase()),
	packUnit: z.string().trim().min(1, "Pack unit is required").default("case"),
	subUnit: z.string().trim().optional(),
	unitsPerPack: z.number().int().positive().optional(),
	defaultSellingPricePaise: z.number().int().min(0).optional(),
	cgstPercent: z.number().min(0).max(50).default(0),
	sgstPercent: z.number().min(0).max(50).default(0),
	igstPercent: z.number().min(0).max(100).default(0),
});

export const updateProductSchema = createProductSchema.partial().extend({
	isActive: z.boolean().optional(),
	subUnit: z.string().trim().nullable().optional(),
	unitsPerPack: z.number().int().positive().nullable().optional(),
	defaultSellingPricePaise: z.number().int().min(0).nullable().optional(),
});

export const createSupplierSchema = z.object({
	name: z.string().trim().min(2, "Supplier name is required"),
	phone: z.string().trim().optional(),
	gstin: z
		.string()
		.trim()
		.transform((val) => val.toUpperCase())
		.optional(),
	address: z.string().trim().optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial().extend({
	isActive: z.boolean().optional(),
});

export const createCustomerSchema = z.object({
	name: z.string().trim().min(2, "Owner/contact name is required"),
	shopName: z.string().trim().min(2, "Shop name is required"),
	phone: indianPhoneSchema,
	gstin: z
		.string()
		.trim()
		.transform((val) => val.toUpperCase())
		.optional(),
	address: z.string().trim().optional(),
	location: locationInputSchema.optional(),
	warehouseId: z.string().trim().min(1).optional(),
	assignedEmployeeId: z.string().trim().min(1).nullable().optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial().extend({
	isActive: z.boolean().optional(),
	location: locationInputSchema.nullable().optional(),
});

export const nearbyCustomersQuerySchema = z.object({
	lat: z.coerce.number().finite().min(-90).max(90),
	lng: z.coerce.number().finite().min(-180).max(180),
	radiusKm: z.coerce
		.number()
		.finite()
		.positive()
		.max(MAX_RADIUS_KM)
		.default(DEFAULT_RADIUS_KM),
	warehouseId: z.string().trim().min(1).optional(),
	assignedEmployeeId: z.string().trim().min(1).optional(),
	limit: z.coerce.number().int().positive().max(MAX_PAGE_LIMIT).default(50),
});

export const parseLocationLinkSchema = z.object({
	input: z.string().trim().min(3, "Paste a Google Maps link or coordinates"),
});

export const listCustomerBalancesQuerySchema = z.object({
	warehouseId: z.string().trim().min(1, "Warehouse ID is required"),
	assignedEmployeeId: z.string().trim().optional(),
	onlyDue: z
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

export const assignCustomerEmployeeSchema = z.object({
	warehouseId: z.string().trim().min(1, "Warehouse ID is required"),
	assignedEmployeeId: z.string().trim().min(1).nullable(),
});

export type ListMasterQuery = z.infer<typeof listMasterQuerySchema>;
export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomerBalancesQuery = z.infer<
	typeof listCustomerBalancesQuerySchema
>;
export type AssignCustomerEmployeeInput = z.infer<
	typeof assignCustomerEmployeeSchema
>;
export type LocationInput = z.infer<typeof locationInputSchema>;
export type NearbyCustomersQuery = z.infer<typeof nearbyCustomersQuerySchema>;
export type ParseLocationLinkInput = z.infer<typeof parseLocationLinkSchema>;
