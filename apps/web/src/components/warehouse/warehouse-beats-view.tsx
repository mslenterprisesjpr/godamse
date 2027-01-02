"use client";

import { Button } from "@godamse/ui/components/button";
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@godamse/ui/components/tabs";
import { ArrowLeftIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { DailyBeatsTab } from "@/components/owner/master-data/daily-beats-tab";
import { NearbyShopsTab } from "@/components/owner/master-data/nearby-shops-tab";
import { useWarehouseStaff } from "@/hooks/use-employees";
import { useWarehouses } from "@/hooks/use-warehouses";

type WarehouseBeatsViewProps = {
	warehouseId: string;
};

export default function WarehouseBeatsView({
	warehouseId,
}: WarehouseBeatsViewProps) {
	const { data: warehousesData } = useWarehouses({ limit: 50 });
	const warehouses = warehousesData?.data ?? [];
	const currentWarehouse = warehouses.find((wh) => wh._id === warehouseId);

	const { data: activeStaffData } = useWarehouseStaff(
		warehouseId,
		"active",
		Boolean(warehouseId)
	);
	const activeStaff = activeStaffData?.data ?? [];
	const staffMap = new Map(
		activeStaff.map((staff) => [
			staff.employeeId,
			staff.employee?.name ?? staff.employeeId,
		])
	);

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center gap-3">
				<Link href={`/warehouse/${warehouseId}` as Route}>
					<Button size="icon-sm" type="button" variant="outline">
						<ArrowLeftIcon className="size-4" />
					</Button>
				</Link>
				<div>
					<h1 className="text-2xl font-bold">
						{currentWarehouse
							? `${currentWarehouse.name} — Shops & Beats`
							: "Shops & Beats"}
					</h1>
					<p className="text-muted-foreground text-sm">
						Find nearby geolocated shops and assign overlap-free daily beats to
						this warehouse&apos;s staff.
					</p>
				</div>
			</div>

			<Tabs defaultValue="nearby">
				<TabsList>
					<TabsTrigger value="nearby">Nearby Shops</TabsTrigger>
					<TabsTrigger value="beats">Daily Beats</TabsTrigger>
				</TabsList>

				<TabsContent className="pt-2" value="nearby">
					<NearbyShopsTab
						activeStaff={activeStaff}
						activeWarehouseId={warehouseId}
						lockedWarehouseId={warehouseId}
						onWarehouseChange={() => {
							// Locked to current warehouse
						}}
						staffMap={staffMap}
						warehouses={warehouses}
					/>
				</TabsContent>

				<TabsContent className="pt-2" value="beats">
					<DailyBeatsTab
						lockedWarehouseId={warehouseId}
						warehouses={warehouses}
					/>
				</TabsContent>
			</Tabs>
		</div>
	);
}
