"use client";

import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarRail,
} from "@godamse/ui/components/sidebar";
import {
	ArrowLeftIcon,
	IndianRupeeIcon,
	LayoutDashboardIcon,
	MapPinIcon,
	ReceiptIcon,
	ShoppingBagIcon,
	StoreIcon,
	WarehouseIcon,
} from "lucide-react";
import type * as React from "react";
import { WorkspaceViewSwitcher } from "@/components/common/workspace-view-indicator";
import type { OwnerNavItem } from "@/components/owner/sidebar/nav-main";
import { NavMain } from "@/components/owner/sidebar/nav-main";
import { NavUser } from "@/components/owner/sidebar/nav-user";
import { TeamSwitcher } from "@/components/owner/sidebar/team-switcher";
import { useAccess } from "@/hooks/use-access";

export function EmployeeSidebar({
	...props
}: React.ComponentProps<typeof Sidebar>) {
	const { data } = useAccess();
	const access = data?.data;
	const managerWarehouse = access?.assignedWarehouses.find(
		(entry) => entry.role === "MANAGER"
	);

	const navItems: OwnerNavItem[] = [
		{
			title: "My Dashboard",
			url: "/employee",
			icon: <LayoutDashboardIcon />,
		},
		{
			title: "Mera Market Udhar",
			url: "/employee/udhar",
			icon: <IndianRupeeIcon />,
		},
		{
			title: "My Visits & Nearby",
			url: "/employee/visits",
			icon: <MapPinIcon />,
		},
		{
			title: "Shops",
			url: "/employee/shops",
			icon: <StoreIcon />,
		},
		{
			title: "Pre-Orders",
			url: "/employee/pre-orders",
			icon: <ShoppingBagIcon />,
		},
		{
			title: "My Bills",
			url: "/employee/bills",
			icon: <ReceiptIcon />,
		},
	];

	if (managerWarehouse) {
		navItems.push({
			title: `Warehouse (${managerWarehouse.warehouseCode || managerWarehouse.warehouseName})`,
			url: `/warehouse/${managerWarehouse.warehouseId}`,
			icon: <WarehouseIcon />,
		});
	}

	if (access?.isOwnerOrAdmin) {
		navItems.push({
			title: "Owner Portal",
			url: "/owner/dashboard",
			icon: <ArrowLeftIcon />,
		});
	}

	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<TeamSwitcher />
				<WorkspaceViewSwitcher currentView="employee" />
			</SidebarHeader>
			<SidebarContent>
				<NavMain items={navItems} label="Worker Workspace" />
			</SidebarContent>
			<SidebarFooter>
				<NavUser />
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}
