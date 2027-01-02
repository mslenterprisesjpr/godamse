import type { ApiPaginated, ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";
import type { WarehouseRecord } from "@/services/warehouse.service";

export type BucketStatus = "OPEN" | "CLOSED";
export type CustomerGstFilter = "with_gstin" | "without_gstin";
export type SalePaymentMode =
	| "CASH"
	| "WORKER_UPI"
	| "CREDIT"
	| "WAREHOUSE_UPI";

export type BucketProductSummary = {
	cgstPercent: number;
	defaultSellingPricePaise: number | null;
	igstPercent?: number;
	packUnit: string;
	productId: string;
	productName: string;
	qtyDamaged: number;
	qtyDispatched: number;
	qtyRemaining: number;
	qtyReturned: number;
	qtyShort: number;
	qtySold: number;
	sgstPercent: number;
	sku: string;
	subUnit: string | null;
	unitsPerPack: number | null;
};

export type EmployeeBucketRecord = {
	_id: string;
	bucketDate: string;
	clientRequestId?: string | null;
	closedAt?: string | null;
	createdAt: string;
	createdByName?: string | null;
	dispatchedAt: string;
	employeeId: string;
	employeeName: string;
	note?: string | null;
	orgId: string;
	productSummary: BucketProductSummary[];
	status: BucketStatus;
	updatedByName?: string | null;
	warehouse?: WarehouseRecord | null;
	warehouseId: string;
};

export type SaleSharePayload = {
	invoiceUrl: string;
	whatsappText: string;
	whatsappUrl: string;
};

export type SaleItemRecord = {
	cgstPaise: number;
	cgstPercent: number;
	cogsPaise?: number;
	grossProfitPaise?: number;
	igstPaise?: number;
	igstPercent?: number;
	lineTotalPaise: number;
	packUnit: string;
	productId: string;
	productName: string;
	qty: number;
	sellingPricePaise: number;
	sgstPaise: number;
	sgstPercent: number;
	sku: string;
	subUnit?: string | null;
	taxablePaise: number;
	unitsPerPack?: number | null;
};

export type SalePaymentRecord = {
	amountPaise: number;
	mode: SalePaymentMode;
	note?: string | null;
};

export type SaleRecord = {
	_id: string;
	billNo: string;
	billToken: string;
	bucketId: string;
	cashPaise: number;
	cgstPaise: number;
	cogsPaise?: number;
	creditPaise: number;
	customerAddress?: string | null;
	customerGstin?: string | null;
	customerId?: string | null;
	customerName?: string | null;
	customerPhone?: string | null;
	customerShopName?: string | null;
	employeeId: string;
	employeeName: string;
	grossProfitPaise?: number;
	igstPaise?: number;
	items: SaleItemRecord[];
	note?: string | null;
	orgId: string;
	payments: SalePaymentRecord[];
	preOrderDate?: string | null;
	preOrderId?: string | null;
	preOrderNo?: string | null;
	preOrderTakenByEmployeeId?: string | null;
	preOrderTakenByEmployeeName?: string | null;
	saleDate: string;
	saleSource?: SaleSource;
	sgstPaise: number;
	share: SaleSharePayload;
	soldAt: string;
	taxableAmountPaise: number;
	totalAmountPaise: number;
	totalQty: number;
	warehouseId: string;
	warehouseGstin?: string | null;
	warehouseName: string;
	warehouseUpiPaise: number;
	workerUpiPaise: number;
};

export type PublicInvoiceRecord = {
	billNo: string;
	billToken: string;
	creditPaise: number;
	customerAddress?: string | null;
	customerGstin?: string | null;
	customerId?: string | null;
	customerName: string | null;
	customerPhone: string | null;
	customerShopName: string | null;
	employeeName: string;
	items: Array<{
		cgstPaise: number;
		cgstPercent: number;
		igstPaise?: number;
		igstPercent?: number;
		lineTotalPaise: number;
		packUnit: string;
		productName: string;
		qty: number;
		sellingPricePaise: number;
		sgstPaise: number;
		sgstPercent: number;
		sku: string;
		subUnit: string | null;
		taxablePaise: number;
		unitsPerPack: number | null;
	}>;
	note: string | null;
	payments: SalePaymentRecord[];
	preOrderDate?: string | null;
	preOrderId?: string | null;
	preOrderNo?: string | null;
	preOrderTakenByEmployeeId?: string | null;
	preOrderTakenByEmployeeName?: string | null;
	saleDate: string;
	saleSource?: SaleSource;
	sgstPaise: number;
	cgstPaise: number;
	igstPaise?: number;
	share: SaleSharePayload;
	soldAt: string;
	taxableAmountPaise: number;
	totalAmountPaise: number;
	warehouseAddress: string | null;
	warehouseGstin?: string | null;
	warehouseId?: string;
	warehouseName: string;
	warehousePhone: string | null;
	warehouseUpiId: string | null;
};

export type DispatchBucketPayload = {
	bucketDate?: string;
	clientRequestId?: string;
	employeeId: string;
	items: Array<{ productId: string; qty: number }>;
	note?: string;
	warehouseId: string;
};

export type SaleSource = "DIRECT" | "PRE_ORDER";

export type CreateSalePayload = {
	bucketId: string;
	clientRequestId?: string;
	customerId?: string;
	preOrderId?: string;
	items: Array<{
		productId: string;
		qty: number;
		sellingPricePaise: number;
	}>;
	note?: string;
	payments: Array<{
		amountPaise: number;
		mode: SalePaymentMode;
		note?: string;
	}>;
};

export type ListBucketsParams = {
	bucketDate?: string;
	employeeId?: string;
	fromDate?: string;
	limit?: number;
	page?: number;
	status?: BucketStatus;
	toDate?: string;
	warehouseId?: string;
};

export type ListSalesParams = {
	customerGstFilter?: CustomerGstFilter;
	customerId?: string;
	employeeId?: string;
	fromDate?: string;
	limit?: number;
	page?: number;
	saleSource?: SaleSource;
	toDate?: string;
	warehouseId?: string;
};

export const salesService = {
	listBuckets: (params: ListBucketsParams = {}, signal?: AbortSignal) =>
		apiClient.get<ApiPaginated<EmployeeBucketRecord>>(
			"/buckets",
			params,
			signal
		),

	dispatchBucket: (payload: DispatchBucketPayload) =>
		apiClient.post<ApiSuccess<EmployeeBucketRecord>>(
			"/buckets/dispatch",
			payload
		),

	listSales: (params: ListSalesParams = {}, signal?: AbortSignal) =>
		apiClient.get<ApiPaginated<SaleRecord>>("/sales", params, signal),

	getSaleById: (id: string, signal?: AbortSignal) =>
		apiClient.get<ApiSuccess<SaleRecord>>(`/sales/${id}`, undefined, signal),

	createSale: (payload: CreateSalePayload) =>
		apiClient.post<ApiSuccess<SaleRecord>>("/sales", payload),

	getPublicInvoice: (billToken: string, signal?: AbortSignal) =>
		apiClient.get<ApiSuccess<PublicInvoiceRecord>>(
			`/invoices/${billToken}`,
			undefined,
			signal
		),
};
