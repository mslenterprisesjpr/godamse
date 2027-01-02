import type { GeoPoint } from "@godamse/utils";
import type { ApiPaginated, ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";
import type { ListMasterParams } from "./warehouse.service";

export type AssignedZone = {
	center: GeoPoint;
	label?: string | null;
	radiusKm: number;
	updatedAt: string;
};

export type AssignedZoneInput = {
	label?: string;
	lat: number;
	lng: number;
	radiusKm: number;
};

export type WarehouseRole = "MANAGER" | "SALESPERSON" | "DRIVER" | "WORKER";
export type StaffTab = "active" | "all" | "past";
export type AssignableOrgRole = "member" | "admin";

export type EmployeeCredentialsShare = {
	email: string;
	emailError: string | null;
	emailSent: boolean;
	loginUrl: string;
	mailtoUrl: string;
	password: string;
	shareText: string;
	whatsappUrl: string;
};

export type ActiveWarehouseAssignment = {
	_id: string;
	assignedAt: string;
	role: WarehouseRole;
	warehouseCode: string;
	warehouseId: string;
	warehouseName: string;
};

export type EmployeeRecord = {
	_id: string;
	activeWarehouses?: ActiveWarehouseAssignment[];
	assignedZone?: AssignedZone | null;
	createdAt: string;
	createdBy?: string | null;
	createdByName?: string | null;
	isActive: boolean;
	name: string;
	orgId: string;
	phone?: string | null;
	updatedAt: string;
	updatedBy?: string | null;
	updatedByName?: string | null;
	userId?: string | null;
};

export type WarehouseStaffRecord = {
	_id: string;
	assignedAt: string;
	employee: EmployeeRecord | null;
	employeeId: string;
	filterLabel: string;
	isActive: boolean;
	orgId: string;
	role: WarehouseRole;
	unassignedAt?: string | null;
	warehouseId: string;
};

export type EmployeeWarehouseHistory = {
	assignments: {
		_id: string;
		assignedAt: string;
		isActive: boolean;
		role: WarehouseRole;
		unassignedAt?: string | null;
	}[];
	buckets: Record<string, unknown>[];
	collections: Record<string, unknown>[];
	employee: EmployeeRecord;
	sales: Record<string, unknown>[];
	settlements: Record<string, unknown>[];
};

export type CreateEmployeeLoginPayload = {
	email: string;
	orgRole: AssignableOrgRole;
	password: string;
	sendCredentialsEmail: boolean;
};

export type CreateEmployeePayload = {
	loginAccount?: CreateEmployeeLoginPayload;
	name: string;
	phone?: string;
	role?: WarehouseRole;
	userId?: string | null;
	warehouseId?: string;
};

export type CreatedEmployeeRecord = EmployeeRecord & {
	credentialsShare?: EmployeeCredentialsShare;
};

export type UpdateEmployeePayload = {
	assignedZone?: AssignedZoneInput | null;
	isActive?: boolean;
	name?: string;
	phone?: string;
	userId?: string | null;
};

export type AssignEmployeePayload = {
	role: WarehouseRole;
	warehouseId: string;
};

export type TransferEmployeePayload = {
	fromWarehouseId: string;
	role: WarehouseRole;
	toWarehouseId: string;
};

export const employeeService = {
	list: (params: ListMasterParams = {}, signal?: AbortSignal) =>
		apiClient.get<ApiPaginated<EmployeeRecord>>(
			"/employees",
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
	create: (payload: CreateEmployeePayload) =>
		apiClient.post<ApiSuccess<CreatedEmployeeRecord>>("/employees", payload),
	update: (id: string, payload: UpdateEmployeePayload) =>
		apiClient.patch<ApiSuccess<EmployeeRecord>>(`/employees/${id}`, payload),
	deactivate: (id: string) =>
		apiClient.delete<ApiSuccess<EmployeeRecord>>(`/employees/${id}`),
	assign: (id: string, payload: AssignEmployeePayload) =>
		apiClient.post<ApiSuccess<WarehouseStaffRecord>>(
			`/employees/${id}/assign`,
			payload
		),
	transfer: (id: string, payload: TransferEmployeePayload) =>
		apiClient.post<ApiSuccess<WarehouseStaffRecord>>(
			`/employees/${id}/transfer`,
			payload
		),
	listWarehouseStaff: (
		warehouseId: string,
		tab: StaffTab = "active",
		signal?: AbortSignal
	) =>
		apiClient.get<ApiSuccess<WarehouseStaffRecord[]>>(
			`/employees/warehouse/${warehouseId}`,
			{ tab },
			signal
		),
	getWarehouseHistory: (
		employeeId: string,
		warehouseId: string,
		signal?: AbortSignal
	) =>
		apiClient.get<ApiSuccess<EmployeeWarehouseHistory>>(
			`/employees/${employeeId}/history/${warehouseId}`,
			undefined,
			signal
		),
};
