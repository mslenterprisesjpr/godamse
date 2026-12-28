import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbList,
	BreadcrumbPage,
} from "@godamse/ui/components/breadcrumb";
import { Separator } from "@godamse/ui/components/separator";
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@godamse/ui/components/sidebar";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AccessGuard } from "@/components/auth/access-guard";
import { OrgThemeSync } from "@/components/common/org-theme-sync";
import {
	WarehouseBreadcrumbLabel,
	WorkspaceViewBadge,
} from "@/components/common/workspace-view-indicator";
import { WarehouseSidebar } from "@/components/warehouse/sidebar/warehouse-sidebar";
import { authClient } from "@/lib/auth-client";

type WarehouseLayoutProps = {
	children: ReactNode;
	params: Promise<{ warehouseId: string }>;
};

export default async function WarehouseLayout({
	children,
	params,
}: WarehouseLayoutProps) {
	const { warehouseId } = await params;
	const incomingHeaders = await headers();
	const cookie = incomingHeaders.get("cookie");
	let session: typeof authClient.$Infer.Session | null = null;

	try {
		const result = await authClient.getSession({
			fetchOptions: {
				headers: cookie ? { cookie } : {},
			},
		});
		session = result.data ?? null;
	} catch {
		session = null;
	}

	if (!session?.user) {
		redirect("/login");
	}

	return (
		<SidebarProvider>
			<OrgThemeSync />
			<WarehouseSidebar warehouseId={warehouseId} />
			<SidebarInset>
				<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
					<SidebarTrigger className="-ml-1" />
					<Separator
						className="mr-2 data-vertical:h-4 data-vertical:self-auto"
						orientation="vertical"
					/>
					<Breadcrumb>
						<BreadcrumbList>
							<BreadcrumbItem>
								<BreadcrumbPage>
									<WarehouseBreadcrumbLabel warehouseId={warehouseId} />
								</BreadcrumbPage>
							</BreadcrumbItem>
						</BreadcrumbList>
					</Breadcrumb>
					<WorkspaceViewBadge
						currentView="warehouse"
						warehouseId={warehouseId}
					/>
				</header>
				<div className="flex flex-1 flex-col gap-4 p-4">
					<AccessGuard allow="warehouse" warehouseId={warehouseId}>
						{children}
					</AccessGuard>
				</div>
			</SidebarInset>
		</SidebarProvider>
	);
}
