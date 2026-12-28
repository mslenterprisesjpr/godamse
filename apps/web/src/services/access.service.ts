import type { OrgThemeColor } from "@godamse/utils";
import type { ApiSuccess } from "@/lib/api";
import { apiClient } from "@/lib/api";

export type OrgRole = "owner" | "admin" | "member" | null;

export type AssignedWarehouseAccess = {
	role: "MANAGER" | "SALESPERSON" | "DRIVER" | "WORKER";
	warehouseCode: string;
	warehouseId: string;
	warehouseName: string;
};

export type UserAccessInfo = {
	assignedWarehouses: AssignedWarehouseAccess[];
	defaultRedirect: string;
	employeeId: string | null;
	employeeName: string | null;
	isOwnerOrAdmin: boolean;
	orgId: string | null;
	orgRole: OrgRole;
	orgThemeColor: OrgThemeColor;
};

export const accessService = {
	get: (signal?: AbortSignal) =>
		apiClient.get<ApiSuccess<UserAccessInfo>>("/access", undefined, signal),
};
