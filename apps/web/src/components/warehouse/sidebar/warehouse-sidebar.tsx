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
	BoxesIcon,
	ClipboardListIcon,
	LayoutDashboardIcon,
	MapPinIcon,
	ReceiptIcon,
	ShoppingBagIcon,
	UserIcon,
	UsersIcon,
	WalletIcon,
} from "lucide-react";
import type * as React from "react";
import { WorkspaceViewSwitcher } from "@/components/common/workspace-view-indicator";
import type { OwnerNavItem } from "@/components/owner/sidebar/nav-main";
import { NavMain } from "@/components/owner/sidebar/nav-main";
import { NavUser } from "@/components/owner/sidebar/nav-user";
import { TeamSwitcher } from "@/components/owner/sidebar/team-switcher";
import { useAccess } from "@/hooks/use-access";

type WarehouseSidebarProps = React.ComponentProps<typeof Sidebar> & {
	warehouseId: string;
};

export function WarehouseSidebar({
	warehouseId,
	...props
}: WarehouseSidebarProps) {
	const { data } = useAccess();
	const isOwnerOrAdmin = data?.data.isOwnerOrAdmin ?? false;
	const hasEmployeeProfile = Boolean(data?.data.employeeId);
	const base = `/warehouse/${warehouseId}`;

	const navItems: OwnerNavItem[] = [
		{
			title: "Warehouse Overview",
			url: base,
			icon: <LayoutDashboardIcon />,
		},
		{
			title: "Stock & FIFO",
			url: `${base}/stock`,
			icon: <BoxesIcon />,
		},
		{
			title: "Staff",
			url: `${base}/employees`,
			icon: <UsersIcon />,
		},
		{
			title: "Shops & Beats",
			url: `${base}/beats`,
			icon: <MapPinIcon />,
		},
		{
			title: "Pre-Orders",
			url: `${base}/pre-orders`,
			icon: <ShoppingBagIcon />,
		},
		{
			title: "Dispatch & Sales",
			url: `${base}/sales`,
			icon: <ClipboardListIcon />,
		},
		{
			title: "Night Settlements",
			url: `${base}/settlements`,
			icon: <WalletIcon />,
		},
		{
			title: "Expenses",
			url: `${base}/expenses`,
			icon: <ReceiptIcon />,
		},
	];

	if (isOwnerOrAdmin) {
		navItems.push({
			title: "Back to Owner Portal",
			url: "/owner/dashboard",
			icon: <ArrowLeftIcon />,
		});
	} else if (hasEmployeeProfile) {
		navItems.push({
			title: "My Worker View",
			url: "/employee",
			icon: <UserIcon />,
		});
	}

	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<TeamSwitcher />
				<WorkspaceViewSwitcher
					currentView="warehouse"
					warehouseId={warehouseId}
				/>
			</SidebarHeader>
			<SidebarContent>
				<NavMain items={navItems} label="Warehouse Workspace" />
			</SidebarContent>
			<SidebarFooter>
				<NavUser />
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}
