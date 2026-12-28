import type { ApiPaginated, ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";

export type WarehouseRecord = {
	_id: string;
	address?: string | null;
	code: string;
	createdAt: string;
	gstin?: string | null;
	isActive: boolean;
	name: string;
	orgId: string;
	phone?: string | null;
	updatedAt: string;
	upiId?: string | null;
};

export type ListMasterParams = {
	includeInactive?: boolean;
	limit?: number;
	page?: number;
	search?: string;
};

export type CreateWarehousePayload = {
	address?: string;
	code: string;
	gstin?: string;
	name: string;
	phone?: string;
	upiId?: string;
};

export type UpdateWarehousePayload = Partial<
	Omit<CreateWarehousePayload, "gstin">
> & {
	gstin?: string | null;
	isActive?: boolean;
};

export const warehouseService = {
	list: (params: ListMasterParams = {}, signal?: AbortSignal) =>
		apiClient.get<ApiPaginated<WarehouseRecord>>(
			"/warehouses",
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
	create: (payload: CreateWarehousePayload) =>
		apiClient.post<ApiSuccess<WarehouseRecord>>("/warehouses", payload),
	update: (id: string, payload: UpdateWarehousePayload) =>
		apiClient.patch<ApiSuccess<WarehouseRecord>>(`/warehouses/${id}`, payload),
	deactivate: (id: string) =>
		apiClient.delete<ApiSuccess<WarehouseRecord>>(`/warehouses/${id}`),
};
