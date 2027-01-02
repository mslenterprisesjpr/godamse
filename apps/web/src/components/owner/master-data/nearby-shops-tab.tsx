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
import { Checkbox } from "@godamse/ui/components/checkbox";
import { Input } from "@godamse/ui/components/input";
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
	getTodayDateKey,
} from "@godamse/utils";
import {
	CrosshairIcon,
	MapIcon,
	NavigationIcon,
	SendIcon,
	WarehouseIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { toast } from "sonner";
import { useNearbyCustomers } from "@/hooks/use-customers";
import { useAssignShopVisits } from "@/hooks/use-visits";
import { ApiClientError } from "@/lib/api";
import type { NearbyCustomerRecord } from "@/services/customer.service";
import type { WarehouseRecord } from "@/services/warehouse.service";

const NearbyShopsMap = dynamic(
	() =>
		import("@/components/owner/master-data/nearby-shops-map").then(
			(mod) => mod.NearbyShopsMap
		),
	{
		ssr: false,
		loading: () => <Skeleton className="h-80 w-full rounded-lg" />,
	}
);

const RADIUS_OPTIONS = [1, 3, 5, 7, 10, 25, 50, 100] as const;

type StaffMemberOption = {
	employee?: { name: string } | null;
	employeeId: string;
};

type NearbyShopRowProps = {
	isSelected: boolean;
	onToggleSelect: (customerId: string) => void;
	shop: NearbyCustomerRecord;
};

function NearbyShopRow({
	isSelected,
	onToggleSelect,
	shop,
}: NearbyShopRowProps) {
	return (
		<TableRow>
			<TableCell>
				<Checkbox
					aria-label={`Select ${shop.shopName}`}
					checked={isSelected}
					onCheckedChange={() => onToggleSelect(shop._id)}
				/>
			</TableCell>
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

type AssignBeatBarProps = {
	activeStaff: StaffMemberOption[];
	beatDate: string;
	beatEmployeeId: string;
	beatEmployeeLabel: string;
	isPending: boolean;
	onAssign: () => Promise<void>;
	onBeatDateChange: (value: string) => void;
	onBeatEmployeeChange: (value: string) => void;
	selectedCount: number;
};

function AssignBeatBar({
	activeStaff,
	beatDate,
	beatEmployeeId,
	beatEmployeeLabel,
	isPending,
	onAssign,
	onBeatDateChange,
	onBeatEmployeeChange,
	selectedCount,
}: AssignBeatBarProps) {
	if (selectedCount === 0) {
		return null;
	}

	return (
		<div className="bg-muted/50 flex flex-wrap items-center gap-2 rounded-lg border p-3">
			<Badge>{selectedCount} selected</Badge>
			<Select
				onValueChange={(value) => onBeatEmployeeChange(value ?? "")}
				value={beatEmployeeId}
			>
				<SelectTrigger className="w-48">
					<SelectValue placeholder="Assign to worker">
						{beatEmployeeLabel}
					</SelectValue>
				</SelectTrigger>
				<SelectContent>
					{activeStaff.map((staff) => (
						<SelectItem key={staff.employeeId} value={staff.employeeId}>
							{staff.employee?.name ?? staff.employeeId}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<Input
				className="w-40"
				onChange={(e) => onBeatDateChange(e.target.value)}
				type="date"
				value={beatDate}
			/>
			<Button disabled={isPending} onClick={onAssign} size="sm" type="button">
				<SendIcon className="mr-1.5 size-3.5" />
				{isPending ? "Assigning..." : "Assign to Daily Beat"}
			</Button>
		</div>
	);
}

type NearbyShopsTableProps = {
	allSelected: boolean;
	nearbyShops: NearbyCustomerRecord[];
	onToggleAll: () => void;
	onToggleSelect: (customerId: string) => void;
	radiusKm: string;
	selectedIds: string[];
};

function NearbyShopsTable({
	allSelected,
	nearbyShops,
	onToggleAll,
	onToggleSelect,
	radiusKm,
	selectedIds,
}: NearbyShopsTableProps) {
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead className="w-10">
						<Checkbox
							aria-label="Select all nearby shops"
							checked={allSelected}
							onCheckedChange={onToggleAll}
						/>
					</TableHead>
					<TableHead>Shop</TableHead>
					<TableHead>Phone</TableHead>
					<TableHead>Distance</TableHead>
					<TableHead className="text-right">Udhar Due</TableHead>
					<TableHead className="text-right">Directions</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{nearbyShops.length > 0 ? (
					nearbyShops.map((shop) => (
						<NearbyShopRow
							isSelected={selectedIds.includes(shop._id)}
							key={shop._id}
							onToggleSelect={onToggleSelect}
							shop={shop}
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

const notifyBeatAssignment = (assignedCount: number, skippedCount: number) => {
	if (skippedCount > 0) {
		toast.warning(
			`Assigned ${assignedCount} shop(s). Skipped ${skippedCount} already assigned today.`
		);
		return;
	}
	toast.success(`Assigned ${assignedCount} shop(s) to daily beat`);
};

type NearbyShopsResultsProps = {
	activeStaff: StaffMemberOption[];
	allSelected: boolean;
	beatDate: string;
	beatEmployeeId: string;
	beatEmployeeLabel: string;
	center: { label: string; lat: number; lng: number } | null;
	isAssignPending: boolean;
	isPending: boolean;
	nearbyShops: NearbyCustomerRecord[];
	onAssignBeat: () => Promise<void>;
	onBeatDateChange: (value: string) => void;
	onBeatEmployeeChange: (value: string) => void;
	onToggleAll: () => void;
	onToggleSelect: (customerId: string) => void;
	radiusKm: string;
	selectedIds: string[];
	showMap: boolean;
};

function NearbyShopsResults({
	activeStaff,
	allSelected,
	beatDate,
	beatEmployeeId,
	beatEmployeeLabel,
	center,
	isAssignPending,
	isPending,
	nearbyShops,
	onAssignBeat,
	onBeatDateChange,
	onBeatEmployeeChange,
	onToggleAll,
	onToggleSelect,
	radiusKm,
	selectedIds,
	showMap,
}: NearbyShopsResultsProps) {
	if (!center) {
		return (
			<p className="text-muted-foreground py-8 text-center text-sm">
				Click <strong>Use My GPS</strong> or <strong>From Warehouse</strong> to
				list shops within {radiusKm} km (nearest first).
			</p>
		);
	}
	if (isPending) {
		return <Skeleton className="h-40 w-full" />;
	}
	return (
		<div className="space-y-4">
			{showMap ? (
				<NearbyShopsMap
					centerLat={center.lat}
					centerLng={center.lng}
					radiusKm={Number(radiusKm)}
					shops={nearbyShops}
				/>
			) : null}

			<AssignBeatBar
				activeStaff={activeStaff}
				beatDate={beatDate}
				beatEmployeeId={beatEmployeeId}
				beatEmployeeLabel={beatEmployeeLabel}
				isPending={isAssignPending}
				onAssign={onAssignBeat}
				onBeatDateChange={onBeatDateChange}
				onBeatEmployeeChange={onBeatEmployeeChange}
				selectedCount={selectedIds.length}
			/>

			<NearbyShopsTable
				allSelected={allSelected}
				nearbyShops={nearbyShops}
				onToggleAll={onToggleAll}
				onToggleSelect={onToggleSelect}
				radiusKm={radiusKm}
				selectedIds={selectedIds}
			/>
		</div>
	);
}

type NearbyShopsTabProps = {
	activeStaff: StaffMemberOption[];
	activeWarehouseId: string;
	onWarehouseChange: (warehouseId: string) => void;
	staffMap: Map<string, string>;
	warehouses: WarehouseRecord[];
	lockedWarehouseId?: string;
};

export function NearbyShopsTab({
	activeStaff,
	activeWarehouseId,
	lockedWarehouseId,
	onWarehouseChange,
	staffMap,
	warehouses,
}: NearbyShopsTabProps) {
	const [radiusKm, setRadiusKm] = useState("7");
	const [showMap, setShowMap] = useState(true);
	const [center, setCenter] = useState<{
		label: string;
		lat: number;
		lng: number;
		source: "gps" | "warehouse";
	} | null>(null);
	const [isLocating, setIsLocating] = useState(false);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const [beatEmployeeId, setBeatEmployeeId] = useState("");
	const [beatDate, setBeatDate] = useState(getTodayDateKey());

	const assignVisitsMutation = useAssignShopVisits();

	const selectedWarehouse = warehouses.find(
		(wh) => wh._id === activeWarehouseId
	);
	const warehouseCoords = fromGeoPoint(selectedWarehouse?.location);
	const warehouseLabel = selectedWarehouse
		? `${selectedWarehouse.name} (${selectedWarehouse.code})`
		: "Select warehouse";
	const beatEmployeeLabel = beatEmployeeId
		? (staffMap.get(beatEmployeeId) ?? "Select worker")
		: "Select worker";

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
	const allSelected =
		nearbyShops.length > 0 &&
		nearbyShops.every((shop) => selectedIds.includes(shop._id));

	const handleToggleSelect = (customerId: string) => {
		setSelectedIds((prev) =>
			prev.includes(customerId)
				? prev.filter((id) => id !== customerId)
				: [...prev, customerId]
		);
	};

	const handleToggleAll = () => {
		if (allSelected) {
			setSelectedIds([]);
			return;
		}
		setSelectedIds(nearbyShops.map((shop) => shop._id));
	};

	const handleAssignBeat = async () => {
		if (!(activeWarehouseId && beatEmployeeId && selectedIds.length > 0)) {
			toast.error("Select a warehouse, worker, and at least one shop.");
			return;
		}
		try {
			const res = await assignVisitsMutation.mutateAsync({
				warehouseId: activeWarehouseId,
				employeeId: beatEmployeeId,
				visitDate: beatDate,
				customerIds: selectedIds,
			});
			const { assignedCount, skipped } = res.data;
			notifyBeatAssignment(assignedCount, skipped.length);
			setSelectedIds([]);
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not assign daily beat"
			);
		}
	};

	const handleWarehouseSelect = (nextWarehouseId: string) => {
		onWarehouseChange(nextWarehouseId);
		setSelectedIds([]);
		setBeatEmployeeId("");

		if (center?.source !== "warehouse") {
			return;
		}
		const nextWarehouse = warehouses.find((wh) => wh._id === nextWarehouseId);
		const nextCoords = fromGeoPoint(nextWarehouse?.location);
		if (nextWarehouse && nextCoords) {
			setCenter({
				label: `${nextWarehouse.name} (${nextWarehouse.code})`,
				lat: nextCoords.lat,
				lng: nextCoords.lng,
				source: "warehouse",
			});
			return;
		}
		setCenter(null);
	};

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
					source: "gps",
				});
				setSelectedIds([]);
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
			source: "warehouse",
		});
		setSelectedIds([]);
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base">
					Nearby Shops (Map &amp; Beat Planning)
				</CardTitle>
				<CardDescription>
					Find shops inside any radius (MongoDB $geoNear), view them on map, and
					lock selected shops to a worker&apos;s Daily Beat to avoid overlap.
				</CardDescription>
				<div className="flex flex-wrap items-center gap-2 pt-2">
					{lockedWarehouseId ? null : (
						<Select
							onValueChange={(value) => {
								if (value) {
									handleWarehouseSelect(value);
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
					)}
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
					{center ? (
						<Button
							onClick={() => setShowMap((prev) => !prev)}
							size="sm"
							type="button"
							variant={showMap ? "default" : "outline"}
						>
							<MapIcon className="mr-1.5 size-4" />
							{showMap ? "Hide Map" : "Show Map"}
						</Button>
					) : null}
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
			<CardContent>
				<NearbyShopsResults
					activeStaff={activeStaff}
					allSelected={allSelected}
					beatDate={beatDate}
					beatEmployeeId={beatEmployeeId}
					beatEmployeeLabel={beatEmployeeLabel}
					center={center}
					isAssignPending={assignVisitsMutation.isPending}
					isPending={isPending}
					nearbyShops={nearbyShops}
					onAssignBeat={handleAssignBeat}
					onBeatDateChange={setBeatDate}
					onBeatEmployeeChange={setBeatEmployeeId}
					onToggleAll={handleToggleAll}
					onToggleSelect={handleToggleSelect}
					radiusKm={radiusKm}
					selectedIds={selectedIds}
					showMap={showMap}
				/>
			</CardContent>
		</Card>
	);
}
