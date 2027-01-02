"use client";

import { Badge } from "@godamse/ui/components/badge";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from "@godamse/ui/components/dropdown-menu";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@godamse/ui/components/sidebar";
import { Skeleton } from "@godamse/ui/components/skeleton";
import {
	CheckIcon,
	ChevronsUpDownIcon,
	ShieldCheckIcon,
	TruckIcon,
	WarehouseIcon,
} from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useAccess } from "@/hooks/use-access";
import { useWarehouses } from "@/hooks/use-warehouses";
import type { UserAccessInfo } from "@/services/access.service";

export type WorkspaceViewType = "owner" | "warehouse" | "employee";

type ViewOption = {
	href: string;
	id: string;
	label: string;
	subtitle: string;
	view: WorkspaceViewType;
	warehouseId?: string;
};

type WarehouseSummary = {
	_id: string;
	code: string;
	isActive: boolean;
	name: string;
};

export const getDisplayRoleLabel = (
	access: UserAccessInfo | undefined
): string => {
	if (!access) {
		return "Member";
	}
	if (access.orgRole === "owner") {
		return "Owner";
	}
	if (access.orgRole === "admin") {
		return "Admin";
	}
	const isManager = access.assignedWarehouses.some(
		(entry) => entry.role === "MANAGER"
	);
	if (isManager) {
		return "Manager";
	}
	const isSalesPerson = access.assignedWarehouses.some(
		(entry) => entry.role === "SALESPERSON"
	);
	if (isSalesPerson) {
		return "Sales Person";
	}
	const isDriver = access.assignedWarehouses.some(
		(entry) => entry.role === "DRIVER"
	);
	if (isDriver) {
		return "Driver";
	}
	if (access.employeeId) {
		return "Field Worker";
	}
	return "Member";
};

const formatAssignedWarehouseSummary = (
	assigned: UserAccessInfo["assignedWarehouses"]
): string => {
	if (assigned.length === 0) {
		return "No warehouse assigned";
	}
	if (assigned.length === 1) {
		const [first] = assigned;
		return `${first.warehouseName} (${first.warehouseCode})`;
	}
	const codes = assigned.map((entry) => entry.warehouseCode).join(", ");
	return `${codes} (${assigned.length} warehouses)`;
};

const getEmployeeViewSubtitle = (
	access: UserAccessInfo | undefined
): string => {
	if (access?.isOwnerOrAdmin && access.assignedWarehouses.length === 0) {
		return "Route billing & udhar";
	}
	return formatAssignedWarehouseSummary(access?.assignedWarehouses ?? []);
};

const buildViewOptions = (
	access: UserAccessInfo | undefined,
	warehouses: WarehouseSummary[]
): ViewOption[] => {
	if (!access) {
		return [];
	}

	const options: ViewOption[] = [];

	if (access.isOwnerOrAdmin) {
		options.push({
			id: "owner",
			view: "owner",
			label: "Owner Portal",
			subtitle: "All warehouses & P&L",
			href: "/owner/dashboard",
		});

		for (const warehouse of warehouses) {
			if (!warehouse.isActive) {
				continue;
			}
			options.push({
				id: `warehouse:${warehouse._id}`,
				view: "warehouse",
				warehouseId: warehouse._id,
				label: warehouse.name,
				subtitle: `${warehouse.code} · Warehouse`,
				href: `/warehouse/${warehouse._id}`,
			});
		}

		options.push({
			id: "employee",
			view: "employee",
			label: "Field Worker View",
			subtitle: getEmployeeViewSubtitle(access),
			href: "/employee",
		});
		return options;
	}

	for (const entry of access.assignedWarehouses) {
		if (entry.role !== "MANAGER") {
			continue;
		}
		options.push({
			id: `warehouse:${entry.warehouseId}`,
			view: "warehouse",
			warehouseId: entry.warehouseId,
			label: entry.warehouseName,
			subtitle: `${entry.warehouseCode} · Manager`,
			href: `/warehouse/${entry.warehouseId}`,
		});
	}

	if (access.employeeId) {
		options.push({
			id: "employee",
			view: "employee",
			label: "Field Worker View",
			subtitle: getEmployeeViewSubtitle(access),
			href: "/employee",
		});
	}

	return options;
};

const getViewIcon = (view: WorkspaceViewType, className = "size-4") => {
	if (view === "owner") {
		return <ShieldCheckIcon className={className} />;
	}
	if (view === "warehouse") {
		return <WarehouseIcon className={className} />;
	}
	return <TruckIcon className={className} />;
};

const getViewBadgeVariant = (
	view: WorkspaceViewType
): "default" | "secondary" | "outline" => {
	if (view === "owner") {
		return "default";
	}
	if (view === "warehouse") {
		return "secondary";
	}
	return "outline";
};

const useWorkspaceViewMeta = (
	currentView: WorkspaceViewType,
	warehouseId?: string
) => {
	const { data: accessRes, isPending } = useAccess();
	const access = accessRes?.data;
	const { data: warehousesRes } = useWarehouses(
		{ limit: 50 },
		Boolean(access?.isOwnerOrAdmin)
	);
	const warehouses = warehousesRes?.data ?? [];
	const options = buildViewOptions(access, warehouses);
	const roleLabel = getDisplayRoleLabel(access);

	const activeId =
		currentView === "warehouse" && warehouseId
			? `warehouse:${warehouseId}`
			: currentView;
	const matched = options.find((option) => option.id === activeId);

	let activeOption: ViewOption;
	if (matched) {
		activeOption = matched;
	} else if (currentView === "owner") {
		activeOption = {
			id: "owner",
			view: "owner",
			label: "Owner Portal",
			subtitle: "All warehouses & P&L",
			href: "/owner/dashboard",
		};
	} else if (currentView === "warehouse") {
		activeOption = {
			id: activeId,
			view: "warehouse",
			warehouseId,
			label: "Warehouse View",
			subtitle: "Godam operations",
			href: warehouseId ? `/warehouse/${warehouseId}` : "/dashboard",
		};
	} else {
		activeOption = {
			id: "employee",
			view: "employee",
			label: "Field Worker View",
			subtitle: "Route billing & udhar",
			href: "/employee",
		};
	}

	return {
		activeId,
		activeOption,
		assignedWarehouses: access?.assignedWarehouses ?? [],
		isOwnerOrAdmin: access?.isOwnerOrAdmin ?? false,
		isPending,
		options,
		roleLabel,
	};
};

type WorkspaceViewProps = {
	currentView: WorkspaceViewType;
	warehouseId?: string;
};

export function WorkspaceViewSwitcher({
	currentView,
	warehouseId,
}: WorkspaceViewProps) {
	const { isMobile } = useSidebar();
	const router = useRouter();
	const { activeId, activeOption, isPending, options } = useWorkspaceViewMeta(
		currentView,
		warehouseId
	);

	if (isPending) {
		return <Skeleton className="h-10 w-full" />;
	}

	const canSwitch = options.length > 1;
	const triggerContent = (
		<>
			<div className="bg-sidebar-accent text-sidebar-accent-foreground flex aspect-square size-7 items-center justify-center rounded-md border">
				{getViewIcon(activeOption.view, "size-3.5")}
			</div>
			<div className="grid flex-1 text-left text-xs leading-tight">
				<span className="truncate font-semibold">{activeOption.label}</span>
				<span className="text-muted-foreground truncate">
					{activeOption.subtitle}
				</span>
			</div>
			{canSwitch ? <ChevronsUpDownIcon className="ml-auto size-3.5" /> : null}
		</>
	);

	if (!canSwitch) {
		return (
			<SidebarMenu>
				<SidebarMenuItem>
					<SidebarMenuButton
						className="border-sidebar-border bg-sidebar-accent/40 cursor-default border"
						size="lg"
						tooltip={activeOption.label}
					>
						{triggerContent}
					</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
		);
	}

	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<SidebarMenuButton
								className="border-sidebar-border bg-sidebar-accent/40 data-open:bg-sidebar-accent border"
								size="lg"
								tooltip={`${activeOption.label} (Switch view)`}
							/>
						}
					>
						{triggerContent}
					</DropdownMenuTrigger>
					<DropdownMenuContent
						align="start"
						className="w-64"
						side={isMobile ? "bottom" : "right"}
						sideOffset={4}
					>
						<DropdownMenuGroup>
							<DropdownMenuLabel className="text-muted-foreground text-xs">
								Switch Workspace View
							</DropdownMenuLabel>
							{options.map((option) => {
								const isCurrent = option.id === activeId;
								return (
									<DropdownMenuItem
										className="gap-2 p-2"
										key={option.id}
										onClick={() => {
											if (!isCurrent) {
												router.push(option.href as Route);
											}
										}}
									>
										<div className="flex size-6 items-center justify-center rounded-md border">
											{getViewIcon(option.view, "size-3.5")}
										</div>
										<div className="grid flex-1 text-left text-xs leading-tight">
											<span className="truncate font-medium">
												{option.label}
											</span>
											<span className="text-muted-foreground truncate">
												{option.subtitle}
											</span>
										</div>
										{isCurrent ? (
											<CheckIcon className="text-primary size-4" />
										) : null}
									</DropdownMenuItem>
								);
							})}
						</DropdownMenuGroup>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}

export function WorkspaceViewBadge({
	currentView,
	warehouseId,
}: WorkspaceViewProps) {
	const {
		activeOption,
		assignedWarehouses,
		isOwnerOrAdmin,
		isPending,
		roleLabel,
	} = useWorkspaceViewMeta(currentView, warehouseId);

	if (isPending) {
		return <Skeleton className="ml-auto h-6 w-28 rounded-full" />;
	}

	const showAssignedWarehouseBadge =
		currentView === "employee" &&
		(assignedWarehouses.length > 0 || !isOwnerOrAdmin);
	const assignedWarehouseLabel =
		formatAssignedWarehouseSummary(assignedWarehouses);

	return (
		<div className="ml-auto flex items-center gap-2">
			<span className="text-muted-foreground hidden text-xs sm:inline">
				Role: <span className="text-foreground font-medium">{roleLabel}</span>
			</span>
			{showAssignedWarehouseBadge ? (
				<Badge
					className="hidden h-6 gap-1 px-2 md:inline-flex"
					variant="outline"
				>
					<WarehouseIcon className="size-3" />
					<span>{assignedWarehouseLabel}</span>
				</Badge>
			) : null}
			<Badge
				className="h-6 gap-1.5 px-2.5"
				variant={getViewBadgeVariant(activeOption.view)}
			>
				{getViewIcon(activeOption.view, "size-3")}
				<span>{activeOption.label}</span>
			</Badge>
		</div>
	);
}

export function WarehouseBreadcrumbLabel({
	warehouseId,
}: {
	warehouseId: string;
}) {
	const { activeOption } = useWorkspaceViewMeta("warehouse", warehouseId);
	return <>{activeOption.label}</>;
}
