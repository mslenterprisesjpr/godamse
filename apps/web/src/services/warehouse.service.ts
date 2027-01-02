import type { GeoPoint, LocationSource } from "@godamse/utils";
import type { ApiPaginated, ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";

export type LocationInputPayload = {
	accuracyMeters?: number;
	lat: number;
	lng: number;
	source?: LocationSource;
};

export type WarehouseRecord = {
	_id: string;
	address?: string | null;
	code: string;
	createdAt: string;
	createdBy?: string | null;
	createdByName?: string | null;
	gstin?: string | null;
	isActive: boolean;
	location?: GeoPoint | null;
	locationUpdatedAt?: string | null;
	name: string;
	orgId: string;
	phone?: string | null;
	updatedAt: string;
	updatedBy?: string | null;
	updatedByName?: string | null;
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
	location?: LocationInputPayload;
	name: string;
	phone?: string;
	upiId?: string;
};

export type UpdateWarehousePayload = Partial<
	Omit<CreateWarehousePayload, "gstin" | "location">
> & {
	gstin?: string | null;
	isActive?: boolean;
	location?: LocationInputPayload | null;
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
