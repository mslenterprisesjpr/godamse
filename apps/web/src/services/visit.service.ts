import type { ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";
import type { NearbyCustomerRecord } from "./customer.service";
import type { LocationInputPayload } from "./warehouse.service";

export type MyZoneInfo = {
	label: string | null;
	lat: number;
	lng: number;
	radiusKm: number;
	updatedAt: string;
};

export type MyZoneResponse = {
	employeeName: string | null;
	shops: NearbyCustomerRecord[];
	zone: MyZoneInfo | null;
};

export type ShopVisitStatus = "PENDING" | "ORDER_TAKEN" | "NO_ORDER" | "CLOSED";

export type ShopVisitSummary = Record<ShopVisitStatus, number>;

export type ShopVisitCustomer = {
	_id: string;
	address: string | null;
	directionsUrl: string | null;
	lat: number | null;
	lng: number | null;
	name: string;
	phone: string | null;
	shopName: string;
};

export type ShopVisitRecord = {
	_id: string;
	balancePaise: number;
	createdAt: string;
	customer: ShopVisitCustomer | null;
	customerId: string;
	employeeId: string;
	employeeName: string;
	note?: string | null;
	orderSaleId?: string | null;
	status: ShopVisitStatus;
	updatedAt: string;
	visitDate: string;
	visitedAt?: string | null;
	warehouseId: string;
	warehouseName: string;
};

export type ListShopVisitsParams = {
	employeeId?: string;
	limit?: number;
	page?: number;
	status?: ShopVisitStatus;
	visitDate?: string;
	warehouseId?: string;
};

export type ListShopVisitsResponse = {
	items: ShopVisitRecord[];
	limit: number;
	page: number;
	summary: ShopVisitSummary;
	total: number;
};

export type AssignShopVisitsPayload = {
	customerIds: string[];
	employeeId: string;
	overwriteExisting?: boolean;
	visitDate?: string;
	warehouseId: string;
};

export type AssignShopVisitsResponse = {
	assignedCount: number;
	createdCount: number;
	reassignedCount: number;
	skipped: Array<{
		customerId: string;
		employeeId: string;
		shopName: string;
	}>;
	visitDate: string;
};

export type UpdateShopVisitStatusPayload = {
	location?: LocationInputPayload;
	note?: string;
	orderSaleId?: string | null;
	status: ShopVisitStatus;
};

export const visitService = {
	list: (params: ListShopVisitsParams = {}, signal?: AbortSignal) =>
		apiClient.get<ApiSuccess<ListShopVisitsResponse>>(
			"/visits",
			{
				warehouseId: params.warehouseId,
				employeeId: params.employeeId,
				visitDate: params.visitDate,
				status: params.status,
				page: params.page,
				limit: params.limit,
			},
			signal
		),
	assign: (payload: AssignShopVisitsPayload) =>
		apiClient.post<ApiSuccess<AssignShopVisitsResponse>>(
			"/visits/assign",
			payload
		),
	updateStatus: (id: string, payload: UpdateShopVisitStatusPayload) =>
		apiClient.patch<ApiSuccess<ShopVisitRecord>>(
			`/visits/${id}/status`,
			payload
		),
	remove: (id: string) =>
		apiClient.delete<ApiSuccess<{ _id: string; deleted: boolean }>>(
			`/visits/${id}`
		),
	getMyZone: (employeeId?: string, signal?: AbortSignal) =>
		apiClient.get<ApiSuccess<MyZoneResponse>>(
			"/visits/my-zone",
			{ employeeId },
			signal
		),
};
