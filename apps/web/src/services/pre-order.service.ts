import type { ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";

export type PreOrderStatus = "PENDING" | "ASSIGNED" | "DELIVERED" | "CANCELLED";

export type PreOrderSummary = Record<PreOrderStatus, number>;

export type PreOrderItemRecord = {
	expectedPricePaise: number | null;
	packUnit: string;
	productId: string;
	productName: string;
	qtyOrdered: number;
	sku: string;
	subUnit: string | null;
	unitsPerPack: number | null;
};

export type PreOrderRecord = {
	_id: string;
	assignedDeliveryEmployeeId: string | null;
	assignedDeliveryEmployeeName: string | null;
	cancelReason?: string | null;
	createdAt: string;
	customerAddress: string | null;
	customerId: string;
	customerName: string | null;
	customerPhone: string | null;
	customerShopName: string;
	deliveredAt?: string | null;
	deliveredByEmployeeId?: string | null;
	deliveredByEmployeeName?: string | null;
	directionsUrl?: string | null;
	expectedDeliveryDate: string;
	items: PreOrderItemRecord[];
	note?: string | null;
	orderDate: string;
	orderNo: string;
	orgId: string;
	saleId?: string | null;
	status: PreOrderStatus;
	takenByEmployeeId: string | null;
	takenByEmployeeName: string | null;
	updatedAt: string;
	warehouseId: string;
	warehouseName?: string;
};

export type ListPreOrdersParams = {
	assignedDeliveryEmployeeId?: string;
	customerId?: string;
	expectedDeliveryDate?: string;
	limit?: number;
	page?: number;
	scope?: "all" | "assigned_to_me" | "booked_by_me";
	status?: PreOrderStatus;
	takenByEmployeeId?: string;
	warehouseId?: string;
};

export type ListPreOrdersResponse = {
	items: PreOrderRecord[];
	limit: number;
	page: number;
	summary: PreOrderSummary;
	total: number;
};

export type CreatePreOrderPayload = {
	assignedDeliveryEmployeeId?: string | null;
	clientRequestId?: string;
	customerId: string;
	expectedDeliveryDate?: string;
	items: Array<{
		expectedPricePaise?: number;
		productId: string;
		qtyOrdered: number;
	}>;
	note?: string;
	takenByEmployeeId?: string;
	warehouseId: string;
};

export type PreOrderDemandItem = {
	orderCount: number;
	packUnit: string;
	productId: string;
	productName: string;
	qtyAvailable: number;
	qtyOrdered: number;
	shortQty: number;
	sku: string;
	subUnit: string | null;
	unitsPerPack: number | null;
};

export type PreOrderDemandSummary = {
	expectedDeliveryDate: string;
	items: PreOrderDemandItem[];
	warehouseId: string;
};

export const preOrderService = {
	list: (params: ListPreOrdersParams = {}, signal?: AbortSignal) =>
		apiClient.get<ApiSuccess<ListPreOrdersResponse>>(
			"/pre-orders",
			params,
			signal
		),
	create: (payload: CreatePreOrderPayload) =>
		apiClient.post<ApiSuccess<PreOrderRecord>>("/pre-orders", payload),
	assignDriver: (payload: {
		deliveryEmployeeId: string | null;
		preOrderIds: string[];
	}) =>
		apiClient.patch<
			ApiSuccess<{
				deliveryEmployeeName: string | null;
				modifiedCount: number;
			}>
		>("/pre-orders/assign-driver", payload),
	cancel: (id: string, reason?: string) =>
		apiClient.patch<ApiSuccess<PreOrderRecord>>(`/pre-orders/${id}/cancel`, {
			reason,
		}),
	getDemandSummary: (
		params: { expectedDeliveryDate: string; warehouseId: string },
		signal?: AbortSignal
	) =>
		apiClient.get<ApiSuccess<PreOrderDemandSummary>>(
			"/pre-orders/demand",
			params,
			signal
		),
};
