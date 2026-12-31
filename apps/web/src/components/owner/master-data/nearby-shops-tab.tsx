"use client";

import { Badge } from "@godamse/ui/components/badge";
import { Button } from "@godamse/ui/components/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@godamse/ui/components/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@godamse/ui/components/select";
import { Skeleton } from "@godamse/ui/components/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@godamse/ui/components/table";
import {
	formatApproxDistance,
	formatPaiseToINR,
	fromGeoPoint,
} from "@godamse/utils";
import { CrosshairIcon, NavigationIcon, WarehouseIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useNearbyCustomers } from "@/hooks/use-customers";
import type { NearbyCustomerRecord } from "@/services/customer.service";
import type { WarehouseRecord } from "@/services/warehouse.service";

const RADIUS_OPTIONS = [1, 3, 5, 7, 10, 25] as const;

type StaffMemberOption = {
	employee?: { name: string } | null;
	employeeId: string;
};

type NearbyShopRowProps = {
	activeStaff: StaffMemberOption[];
	activeWarehouseId: string;
	onAssignEmployee: (
		customerId: string,
		assignedEmployeeId: string | null
	) => Promise<void>;
	shop: NearbyCustomerRecord;
	staffMap: Map<string, string>;
};

function NearbyShopRow({
	activeStaff,
	activeWarehouseId,
	onAssignEmployee,
	shop,
	staffMap,
}: NearbyShopRowProps) {
	const assignedLabel = shop.assignedEmployeeId
		? (staffMap.get(shop.assignedEmployeeId) ?? "Unassigned")
		: "Unassigned";

	return (
		<TableRow>
			<TableCell>
				<div className="font-medium">{shop.shopName}</div>
				<div className="text-muted-foreground text-xs">
					{shop.name}
					{shop.address ? ` · ${shop.address}` : ""}
				</div>
			</TableCell>
			<TableCell>{shop.phone || "—"}</TableCell>
			<TableCell>
				<Badge variant="outline">{formatApproxDistance(shop.distanceKm)}</Badge>
			</TableCell>
			<TableCell>
				{activeWarehouseId ? (
					<Select
						onValueChange={(value) => {
							onAssignEmployee(
								shop._id,
								!value || value === "__unassigned__" ? null : value
							);
						}}
						value={shop.assignedEmployeeId ?? "__unassigned__"}
					>
						<SelectTrigger className="w-44">
							<SelectValue placeholder="Unassigned">
								{assignedLabel}
							</SelectValue>
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="__unassigned__">Unassigned</SelectItem>
							{activeStaff.map((staff) => (
								<SelectItem key={staff.employeeId} value={staff.employeeId}>
									{staff.employee?.name ?? staff.employeeId}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				) : (
					<span className="text-muted-foreground text-xs">
						Select warehouse
					</span>
				)}
			</TableCell>
			<TableCell className="text-right font-medium">
				{formatPaiseToINR(shop.balancePaise)}
			</TableCell>
			<TableCell className="text-right">
				{shop.directionsUrl ? (
					<a
						href={shop.directionsUrl}
						rel="noopener noreferrer"
						target="_blank"
					>
						<Button size="sm" type="button" variant="outline">
							<NavigationIcon className="mr-1.5 size-3.5" />
							Go
						</Button>
					</a>
				) : (
					"—"
				)}
			</TableCell>
		</TableRow>
	);
}

type NearbyShopsTabProps = {
	activeStaff: StaffMemberOption[];
	activeWarehouseId: string;
	onAssignEmployee: (
		customerId: string,
		assignedEmployeeId: string | null
	) => Promise<void>;
	onWarehouseChange: (warehouseId: string) => void;
	staffMap: Map<string, string>;
	warehouses: WarehouseRecord[];
};

export function NearbyShopsTab({
	activeStaff,
	activeWarehouseId,
	onAssignEmployee,
	onWarehouseChange,
	staffMap,
	warehouses,
}: NearbyShopsTabProps) {
	const [radiusKm, setRadiusKm] = useState("7");
	const [center, setCenter] = useState<{
		label: string;
		lat: number;
		lng: number;
	} | null>(null);
	const [isLocating, setIsLocating] = useState(false);

	const selectedWarehouse = warehouses.find(
		(wh) => wh._id === activeWarehouseId
	);
	const warehouseCoords = fromGeoPoint(selectedWarehouse?.location);
	const warehouseLabel = selectedWarehouse
		? `${selectedWarehouse.name} (${selectedWarehouse.code})`
		: "Select warehouse";

	const { data, isPending, isFetching } = useNearbyCustomers(
		center
			? {
					lat: center.lat,
					lng: center.lng,
					radiusKm: Number(radiusKm),
					warehouseId: activeWarehouseId || undefined,
					limit: 100,
				}
			: null
	);
	const nearbyShops = data?.data ?? [];

	const handleUseMyGps = () => {
		if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
			toast.error("GPS is not supported on this browser.");
			return;
		}
		setIsLocating(true);
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				setCenter({
					label: "Current GPS",
					lat: Number(pos.coords.latitude.toFixed(6)),
					lng: Number(pos.coords.longitude.toFixed(6)),
				});
				setIsLocating(false);
			},
			() => {
				setIsLocating(false);
				toast.error("Could not fetch GPS location. Check browser permission.");
			},
			{ enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 }
		);
	};

	const handleUseWarehouse = () => {
		if (!(selectedWarehouse && warehouseCoords)) {
			toast.error(
				"Save GPS location on this warehouse first from the Warehouses page."
			);
			return;
		}
		setCenter({
			label: `${selectedWarehouse.name} (${selectedWarehouse.code})`,
			lat: warehouseCoords.lat,
			lng: warehouseCoords.lng,
		});
	};

	let content = (
		<p className="text-muted-foreground py-8 text-center text-sm">
			Click <strong>Use My GPS</strong> or <strong>From Warehouse</strong> to
			list shops within {radiusKm} km (nearest first).
		</p>
	);

	if (center && isPending) {
		content = <Skeleton className="h-40 w-full" />;
	} else if (center) {
		content = (
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Shop</TableHead>
						<TableHead>Phone</TableHead>
						<TableHead>Distance</TableHead>
						<TableHead>Route Employee</TableHead>
						<TableHead className="text-right">Udhar Due</TableHead>
						<TableHead className="text-right">Directions</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{nearbyShops.length > 0 ? (
						nearbyShops.map((shop) => (
							<NearbyShopRow
								activeStaff={activeStaff}
								activeWarehouseId={activeWarehouseId}
								key={shop._id}
								onAssignEmployee={onAssignEmployee}
								shop={shop}
								staffMap={staffMap}
							/>
						))
					) : (
						<TableRow>
							<TableCell
								className="text-muted-foreground py-8 text-center"
								colSpan={6}
							>
								No geolocated shops found within {radiusKm} km. Save shop
								locations first or increase the radius.
							</TableCell>
						</TableRow>
					)}
				</TableBody>
			</Table>
		);
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base">
					Nearby Shops (Radius Search)
				</CardTitle>
				<CardDescription>
					Find shops inside a straight-line radius (MongoDB $geoNear) to plan
					routes, avoid overlap, and assign workers.
				</CardDescription>
				<div className="flex flex-wrap items-center gap-2 pt-2">
					<Select
						onValueChange={(value) => {
							if (value) {
								onWarehouseChange(value);
							}
						}}
						value={activeWarehouseId}
					>
						<SelectTrigger className="w-56">
							<SelectValue placeholder="Select warehouse">
								{warehouseLabel}
							</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{warehouses.map((wh) => (
								<SelectItem key={wh._id} value={wh._id}>
									{wh.name} ({wh.code})
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Select
						onValueChange={(value) => {
							if (value) {
								setRadiusKm(value);
							}
						}}
						value={radiusKm}
					>
						<SelectTrigger className="w-28">
							<SelectValue placeholder="Radius">{radiusKm} km</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{RADIUS_OPTIONS.map((km) => (
								<SelectItem key={km} value={String(km)}>
									{km} km
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button
						disabled={isLocating}
						onClick={handleUseMyGps}
						size="sm"
						type="button"
						variant="outline"
					>
						<CrosshairIcon className="mr-1.5 size-4" />
						{isLocating ? "Locating..." : "Use My GPS"}
					</Button>
					<Button
						onClick={handleUseWarehouse}
						size="sm"
						type="button"
						variant="outline"
					>
						<WarehouseIcon className="mr-1.5 size-4" />
						From Warehouse
					</Button>
				</div>
				{center ? (
					<div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
						<Badge variant="secondary">Center: {center.label}</Badge>
						<span className="text-muted-foreground">
							{center.lat.toFixed(5)}, {center.lng.toFixed(5)} ·{" "}
							{isFetching ? "Searching..." : `${nearbyShops.length} shop(s)`}
						</span>
					</div>
				) : null}
			</CardHeader>
			<CardContent>{content}</CardContent>
		</Card>
	);
}
