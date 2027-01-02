import type { GeoPoint, LatLng, LocationSource } from "@godamse/utils";
import type { ApiPaginated, ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";
import type {
	ListMasterParams,
	LocationInputPayload,
} from "./warehouse.service";

export type CustomerRecord = {
	_id: string;
	address?: string | null;
	createdAt: string;
	createdBy?: string | null;
	createdByName?: string | null;
	gstin?: string | null;
	isActive: boolean;
	location?: GeoPoint | null;
	locationAccuracyMeters?: number | null;
	locationSource?: LocationSource | null;
	locationUpdatedAt?: string | null;
	name: string;
	orgId: string;
	phone?: string | null;
	shopName: string;
	updatedAt: string;
	updatedBy?: string | null;
	updatedByName?: string | null;
};

export type NearbyCustomerRecord = {
	_id: string;
	address?: string | null;
	assignedEmployeeId: string | null;
	balancePaise: number;
	directionsUrl: string | null;
	distanceInMeters: number;
	distanceKm: number;
	gstin?: string | null;
	lat: number | null;
	lng: number | null;
	locationAccuracyMeters?: number | null;
	locationSource?: LocationSource | null;
	name: string;
	phone?: string | null;
	shopName: string;
};

export type ListNearbyCustomersParams = {
	assignedEmployeeId?: string;
	lat: number;
	limit?: number;
	lng: number;
	radiusKm?: number;
	warehouseId?: string;
};

export type CustomerBalanceRecord = {
	_id: string;
	assignedEmployeeId: string | null;
	balancePaise: number;
	createdAt: string;
	customer: CustomerRecord | null;
	customerId: string;
	orgId: string;
	updatedAt: string;
	warehouseId: string;
};

export type CreateCustomerPayload = {
	address?: string;
	assignedEmployeeId?: string | null;
	gstin?: string;
	location?: LocationInputPayload;
	name: string;
	phone: string;
	shopName: string;
	warehouseId?: string;
};

export type UpdateCustomerPayload = Partial<
	Omit<CreateCustomerPayload, "location">
> & {
	isActive?: boolean;
	location?: LocationInputPayload | null;
};

export type ListBalancesParams = {
	assignedEmployeeId?: string;
	limit?: number;
	onlyDue?: boolean;
	page?: number;
	warehouseId: string;
};

export type CustomerLedgerEntry = {
	_id: string;
	amountPaise: number;
	balanceAfterPaise: number;
	createdAt: string;
	note?: string | null;
	paymentMode?: string | null;
	type: "CREDIT_SALE" | "CREDIT_COLLECTION" | "ADJUSTMENT";
	warehouseId: string;
};

export type CustomerLedgerResponse = {
	customer: CustomerRecord;
	entries: CustomerLedgerEntry[];
	totalDuePaise: number;
	whatsappUrl: string;
};

export type ListCustomersParams = ListMasterParams & {
	hasLocation?: boolean;
};

export const customerService = {
	list: (params: ListCustomersParams = {}, signal?: AbortSignal) =>
		apiClient.get<ApiPaginated<CustomerRecord>>(
			"/customers",
			{
				search: params.search,
				includeInactive:
					params.includeInactive === undefined
						? undefined
						: String(params.includeInactive),
				hasLocation:
					params.hasLocation === undefined
						? undefined
						: String(params.hasLocation),
				page: params.page,
				limit: params.limit,
			},
			signal
		),
	create: (payload: CreateCustomerPayload) =>
		apiClient.post<ApiSuccess<CustomerRecord>>("/customers", payload),
	update: (id: string, payload: UpdateCustomerPayload) =>
		apiClient.patch<ApiSuccess<CustomerRecord>>(`/customers/${id}`, payload),
	deactivate: (id: string) =>
		apiClient.delete<ApiSuccess<CustomerRecord>>(`/customers/${id}`),
	listBalances: (params: ListBalancesParams, signal?: AbortSignal) =>
		apiClient.get<ApiPaginated<CustomerBalanceRecord>>(
			"/customers/balances",
			{
				warehouseId: params.warehouseId,
				assignedEmployeeId: params.assignedEmployeeId,
				onlyDue:
					params.onlyDue === undefined ? undefined : String(params.onlyDue),
				page: params.page,
				limit: params.limit,
			},
			signal
		),
	assignEmployee: (
		customerId: string,
		payload: { assignedEmployeeId: string | null; warehouseId: string }
	) =>
		apiClient.patch<ApiSuccess<CustomerBalanceRecord>>(
			`/customers/${customerId}/assign-employee`,
			payload
		),
	getLedger: (customerId: string, warehouseId?: string, signal?: AbortSignal) =>
		apiClient.get<ApiSuccess<CustomerLedgerResponse>>(
			`/customers/${customerId}/ledger`,
			{ warehouseId },
			signal
		),
	listNearby: (params: ListNearbyCustomersParams, signal?: AbortSignal) =>
		apiClient.get<ApiSuccess<NearbyCustomerRecord[]>>(
			"/customers/nearby",
			{
				lat: params.lat,
				lng: params.lng,
				radiusKm: params.radiusKm,
				warehouseId: params.warehouseId,
				assignedEmployeeId: params.assignedEmployeeId,
				limit: params.limit,
			},
			signal
		),
	parseLocationLink: (input: string) =>
		apiClient.post<ApiSuccess<LatLng>>("/customers/parse-location-link", {
			input,
		}),
};
