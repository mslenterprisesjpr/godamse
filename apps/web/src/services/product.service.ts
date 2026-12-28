import type { ApiPaginated, ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";
import type { ListMasterParams } from "./warehouse.service";

export type ProductRecord = {
	_id: string;
	cgstPercent: number;
	createdAt: string;
	defaultSellingPricePaise?: number | null;
	igstPercent?: number;
	isActive: boolean;
	name: string;
	orgId: string;
	packUnit: string;
	sgstPercent: number;
	sku: string;
	subUnit?: string | null;
	unitsPerPack?: number | null;
	updatedAt: string;
};

export type CreateProductPayload = {
	cgstPercent: number;
	defaultSellingPricePaise?: number;
	igstPercent?: number;
	name: string;
	packUnit: string;
	sgstPercent: number;
	sku: string;
	subUnit?: string;
	unitsPerPack?: number;
};

export type UpdateProductPayload = Partial<
	Omit<
		CreateProductPayload,
		"defaultSellingPricePaise" | "subUnit" | "unitsPerPack"
	>
> & {
	defaultSellingPricePaise?: number | null;
	isActive?: boolean;
	subUnit?: string | null;
	unitsPerPack?: number | null;
};

export const productService = {
	list: (params: ListMasterParams = {}, signal?: AbortSignal) =>
		apiClient.get<ApiPaginated<ProductRecord>>(
			"/products",
			{
				search: params.search,
				includeInactive:
					params.includeInactive === undefined
						? undefined
						: String(params.includeInactive),
				page: params.page,
				limit: params.limit,
			},
			signal
		),
	create: (payload: CreateProductPayload) =>
		apiClient.post<ApiSuccess<ProductRecord>>("/products", payload),
	update: (id: string, payload: UpdateProductPayload) =>
		apiClient.patch<ApiSuccess<ProductRecord>>(`/products/${id}`, payload),
	deactivate: (id: string) =>
		apiClient.delete<ApiSuccess<ProductRecord>>(`/products/${id}`),
};
