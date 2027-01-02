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
	getTodayDateKey,
} from "@godamse/utils";
import {
	CheckCircle2Icon,
	CrosshairIcon,
	MapIcon,
	MapPinIcon,
	NavigationIcon,
	PlusIcon,
	ShoppingBagIcon,
	StoreIcon,
	XCircleIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { toast } from "sonner";
import { EmployeeShopDialog } from "@/components/employee/employee-shop-dialog";
import { PreOrderDialog } from "@/components/owner/pre-orders/pre-order-dialog";
import { useAccess } from "@/hooks/use-access";
import { useNearbyCustomers } from "@/hooks/use-customers";
import {
	useMyZoneShops,
	useShopVisits,
	useUpdateShopVisitStatus,
} from "@/hooks/use-visits";
import { useWarehouses } from "@/hooks/use-warehouses";
import { ApiClientError } from "@/lib/api";
import type { NearbyCustomerRecord } from "@/services/customer.service";
import type {
	MyZoneInfo,
	ShopVisitRecord,
	ShopVisitStatus,
} from "@/services/visit.service";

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

const VISIT_STATUS_LABELS: Record<ShopVisitStatus, string> = {
	PENDING: "Pending",
	ORDER_TAKEN: "Order Taken",
	NO_ORDER: "No Order",
	CLOSED: "Closed",
};

const VISIT_STATUS_VARIANTS: Record<
	ShopVisitStatus,
	"default" | "outline" | "secondary"
> = {
	ORDER_TAKEN: "default",
	PENDING: "secondary",
	NO_ORDER: "outline",
	CLOSED: "outline",
};

const RADIUS_OPTIONS = [3, 5, 7, 10, 25] as const;

type ShopDistanceTableProps = {
	emptyText: string;
	onBookPreOrder: (shopId: string) => void;
	shops: NearbyCustomerRecord[];
};

function ShopDistanceTable({
	emptyText,
	onBookPreOrder,
	shops,
}: ShopDistanceTableProps) {
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>Shop</TableHead>
					<TableHead>Distance</TableHead>
					<TableHead className="text-right">Actions</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{shops.length > 0 ? (
					shops.map((shop) => (
						<TableRow key={shop._id}>
							<TableCell>
								<div className="font-medium">{shop.shopName}</div>
								<div className="text-muted-foreground text-xs">
									{shop.phone || "—"}
									{shop.address ? ` · ${shop.address}` : ""}
								</div>
							</TableCell>
							<TableCell>
								<Badge variant="outline">
									{formatApproxDistance(shop.distanceKm)}
								</Badge>
							</TableCell>
							<TableCell className="space-x-1 text-right">
								<Button
									onClick={() => onBookPreOrder(shop._id)}
									size="sm"
									type="button"
									variant="outline"
								>
									<ShoppingBagIcon className="mr-1 size-3.5" />
									Pre-Order
								</Button>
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
								) : null}
							</TableCell>
						</TableRow>
					))
				) : (
					<TableRow>
						<TableCell
							className="text-muted-foreground py-6 text-center"
							colSpan={3}
						>
							{emptyText}
						</TableCell>
					</TableRow>
				)}
			</TableBody>
		</Table>
	);
}

type AssignedZoneCardProps = {
	isPending: boolean;
	onBookPreOrder: (shopId: string) => void;
	shops: NearbyCustomerRecord[];
	zone: MyZoneInfo | null;
};

function AssignedZoneCard({
	isPending,
	onBookPreOrder,
	shops,
	zone,
}: AssignedZoneCardProps) {
	const [showMap, setShowMap] = useState(false);

	let content = (
		<p className="text-muted-foreground py-6 text-center text-sm">
			No area zone assigned yet. Ask your owner or warehouse manager to set your
			center point and radius from the Staff page.
		</p>
	);
	if (isPending) {
		content = <Skeleton className="h-36 w-full" />;
	} else if (zone) {
		content = (
			<div className="space-y-4">
				{showMap ? (
					<NearbyShopsMap
						centerLat={zone.lat}
						centerLng={zone.lng}
						radiusKm={zone.radiusKm}
						shops={shops}
					/>
				) : null}
				<ShopDistanceTable
					emptyText={`No geolocated shops found inside your ${zone.radiusKm} km area yet.`}
					onBookPreOrder={onBookPreOrder}
					shops={shops}
				/>
			</div>
		);
	}

	return (
		<Card>
			<CardHeader>
				<div className="flex flex-wrap items-start justify-between gap-2">
					<div>
						<CardTitle className="flex items-center gap-2 text-base">
							<MapPinIcon className="size-4" />
							My Assigned Area
						</CardTitle>
						<CardDescription>
							{zone
								? `${zone.label || "Assigned Center"} · ${zone.radiusKm} km radius · ${shops.length} shop(s)`
								: "Shops inside your assigned center point and radius load automatically here."}
						</CardDescription>
					</div>
					{zone ? (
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
			</CardHeader>
			<CardContent>{content}</CardContent>
		</Card>
	);
}

type VisitCardProps = {
	isUpdating: boolean;
	noteValue: string;
	onBookPreOrder: (visit: ShopVisitRecord) => void;
	onNoteChange: (visitId: string, note: string) => void;
	onUpdateStatus: (visitId: string, status: ShopVisitStatus) => Promise<void>;
	showWorkerLabel: boolean;
	visit: ShopVisitRecord;
};

function VisitCard({
	isUpdating,
	noteValue,
	onBookPreOrder,
	onNoteChange,
	onUpdateStatus,
	showWorkerLabel,
	visit,
}: VisitCardProps) {
	return (
		<div className="space-y-3 rounded-lg border p-3">
			<div className="flex items-start justify-between gap-2">
				<div>
					<p className="font-semibold">
						{visit.customer?.shopName ?? visit.customerId}
					</p>
					{showWorkerLabel ? (
						<Badge className="mt-1" variant="outline">
							{visit.employeeName}
						</Badge>
					) : null}
					<p className="text-muted-foreground text-xs">
						{visit.customer?.name}
						{visit.customer?.phone ? ` · ${visit.customer.phone}` : ""}
					</p>
					{visit.customer?.address ? (
						<p className="text-muted-foreground text-xs">
							{visit.customer.address}
						</p>
					) : null}
				</div>
				<Badge variant={VISIT_STATUS_VARIANTS[visit.status]}>
					{VISIT_STATUS_LABELS[visit.status]}
				</Badge>
			</div>
			<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
				<span>
					Udhar Due: <strong>{formatPaiseToINR(visit.balancePaise)}</strong>
				</span>
				{visit.customer?.directionsUrl ? (
					<a
						href={visit.customer.directionsUrl}
						rel="noopener noreferrer"
						target="_blank"
					>
						<Button size="sm" type="button" variant="outline">
							<NavigationIcon className="mr-1.5 size-3.5" />
							Directions
						</Button>
					</a>
				) : null}
			</div>
			<Input
				onChange={(e) => onNoteChange(visit._id, e.target.value)}
				placeholder="Visit note (optional)..."
				value={noteValue}
			/>
			<div className="flex flex-wrap gap-1.5">
				<Button
					disabled={isUpdating}
					onClick={() => onUpdateStatus(visit._id, "ORDER_TAKEN")}
					size="sm"
					type="button"
					variant={visit.status === "ORDER_TAKEN" ? "default" : "outline"}
				>
					<CheckCircle2Icon className="mr-1 size-3.5" />
					Order Taken
				</Button>
				<Button
					disabled={isUpdating}
					onClick={() => onUpdateStatus(visit._id, "NO_ORDER")}
					size="sm"
					type="button"
					variant={visit.status === "NO_ORDER" ? "default" : "outline"}
				>
					<XCircleIcon className="mr-1 size-3.5" />
					No Order
				</Button>
				<Button
					disabled={isUpdating}
					onClick={() => onUpdateStatus(visit._id, "CLOSED")}
					size="sm"
					type="button"
					variant={visit.status === "CLOSED" ? "default" : "outline"}
				>
					<StoreIcon className="mr-1 size-3.5" />
					Closed
				</Button>
				<Button
					onClick={() => onBookPreOrder(visit)}
					size="sm"
					type="button"
					variant="outline"
				>
					<ShoppingBagIcon className="mr-1 size-3.5" />
					Pre-Order
				</Button>
			</div>
		</div>
	);
}

export default function EmployeeVisitsView() {
	const todayKey = getTodayDateKey();
	const { data: accessData } = useAccess();
	const showWorkerLabel =
		Boolean(accessData?.data.isOwnerOrAdmin) ||
		Boolean(
			accessData?.data.assignedWarehouses.some((wh) => wh.role === "MANAGER")
		);
	const [radiusKm, setRadiusKm] = useState("7");
	const [notesById, setNotesById] = useState<Record<string, string>>({});
	const [gpsCenter, setGpsCenter] = useState<{
		lat: number;
		lng: number;
	} | null>(null);
	const [isLocating, setIsLocating] = useState(false);
	const [isAddShopOpen, setIsAddShopOpen] = useState(false);
	const [preOrderTarget, setPreOrderTarget] = useState<{
		customerId: string;
		warehouseId: string;
	} | null>(null);

	const { data: warehousesData } = useWarehouses({ limit: 50 });
	const warehouses = warehousesData?.data ?? [];
	const defaultWarehouseId =
		accessData?.data.assignedWarehouses[0]?.warehouseId ??
		warehouses[0]?._id ??
		"";
	const openPreOrderForShop = (customerId: string, warehouseId?: string) => {
		setPreOrderTarget({
			customerId,
			warehouseId: warehouseId || defaultWarehouseId,
		});
	};
	const { data: zoneData, isPending: isZonePending } = useMyZoneShops();
	const { data: visitsData, isPending: isVisitsPending } = useShopVisits({
		visitDate: todayKey,
		limit: 100,
	});
	const updateStatusMutation = useUpdateShopVisitStatus();

	const {
		data: nearbyData,
		isPending: isNearbyPending,
		isFetching: isNearbyFetching,
	} = useNearbyCustomers(
		gpsCenter
			? {
					lat: gpsCenter.lat,
					lng: gpsCenter.lng,
					radiusKm: Number(radiusKm),
					limit: 100,
				}
			: null
	);

	const visits = visitsData?.data.items ?? [];
	const summary = visitsData?.data.summary ?? {
		PENDING: 0,
		ORDER_TAKEN: 0,
		NO_ORDER: 0,
		CLOSED: 0,
	};
	const nearbyShops = nearbyData?.data ?? [];

	const handleUpdateStatus = async (id: string, status: ShopVisitStatus) => {
		const noteValue = notesById[id];
		try {
			await updateStatusMutation.mutateAsync({
				id,
				payload: {
					status,
					note: noteValue === undefined ? undefined : noteValue.trim(),
					location: gpsCenter
						? { lat: gpsCenter.lat, lng: gpsCenter.lng, source: "GPS" }
						: undefined,
				},
			});
			toast.success(`Marked as ${VISIT_STATUS_LABELS[status]}`);
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not update visit status"
			);
		}
	};

	const handleFindNearby = () => {
		if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
			toast.error("GPS is not supported on this browser.");
			return;
		}
		setIsLocating(true);
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				setGpsCenter({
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

	let visitsContent = (
		<p className="text-muted-foreground py-6 text-center text-sm">
			No locked beat visits assigned for today.
		</p>
	);
	if (isVisitsPending) {
		visitsContent = <Skeleton className="h-36 w-full" />;
	} else if (visits.length > 0) {
		visitsContent = (
			<div className="grid gap-3 md:grid-cols-2">
				{visits.map((visit) => (
					<VisitCard
						isUpdating={updateStatusMutation.isPending}
						key={visit._id}
						noteValue={notesById[visit._id] ?? visit.note ?? ""}
						onBookPreOrder={(row) =>
							setPreOrderTarget({
								customerId: row.customerId,
								warehouseId: row.warehouseId,
							})
						}
						onNoteChange={(visitId, note) =>
							setNotesById((prev) => ({
								...prev,
								[visitId]: note,
							}))
						}
						onUpdateStatus={handleUpdateStatus}
						showWorkerLabel={showWorkerLabel}
						visit={visit}
					/>
				))}
			</div>
		);
	}

	let nearbyContent = (
		<p className="text-muted-foreground py-6 text-center text-sm">
			Tap <strong>Find Shops Around Me</strong> to see geolocated shops within{" "}
			{radiusKm} km.
		</p>
	);
	if (gpsCenter && isNearbyPending) {
		nearbyContent = <Skeleton className="h-32 w-full" />;
	} else if (gpsCenter) {
		nearbyContent = (
			<ShopDistanceTable
				emptyText={`No geolocated shops found within ${radiusKm} km.`}
				onBookPreOrder={(shopId) => openPreOrderForShop(shopId)}
				shops={nearbyShops}
			/>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">My Visits &amp; Nearby Shops</h1>
					<p className="text-muted-foreground text-sm">
						Your assigned area zone, today&apos;s beat ({todayKey}), and live
						GPS lookup.
					</p>
				</div>
				<Button onClick={() => setIsAddShopOpen(true)} size="sm" type="button">
					<PlusIcon className="mr-1.5 size-4" />
					Add Shop
				</Button>
			</div>

			<AssignedZoneCard
				isPending={isZonePending}
				onBookPreOrder={(shopId) => openPreOrderForShop(shopId)}
				shops={zoneData?.data.shops ?? []}
				zone={zoneData?.data.zone ?? null}
			/>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Today&apos;s Beat</CardTitle>
					<CardDescription>
						Optional locked shop visits assigned specifically for today.
					</CardDescription>
					<div className="flex flex-wrap gap-2 pt-1">
						<Badge variant="secondary">Pending: {summary.PENDING}</Badge>
						<Badge variant="default">Order Taken: {summary.ORDER_TAKEN}</Badge>
						<Badge variant="outline">No Order: {summary.NO_ORDER}</Badge>
						<Badge variant="outline">Closed: {summary.CLOSED}</Badge>
					</div>
				</CardHeader>
				<CardContent>{visitsContent}</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Nearby Shops (Live GPS)</CardTitle>
					<CardDescription>
						Find shops around your current location within any radius.
					</CardDescription>
					<div className="flex flex-wrap items-center gap-2 pt-2">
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
							onClick={handleFindNearby}
							size="sm"
							type="button"
						>
							<CrosshairIcon className="mr-1.5 size-4" />
							{isLocating ? "Locating..." : "Find Shops Around Me"}
						</Button>
						{gpsCenter && isNearbyFetching ? (
							<span className="text-muted-foreground text-xs">Updating...</span>
						) : null}
					</div>
				</CardHeader>
				<CardContent>{nearbyContent}</CardContent>
			</Card>

			<PreOrderDialog
				defaultCustomerId={preOrderTarget?.customerId}
				defaultWarehouseId={preOrderTarget?.warehouseId}
				key={preOrderTarget?.customerId ?? "visit-po"}
				onOpenChange={(open) => {
					if (!open) {
						setPreOrderTarget(null);
					}
				}}
				open={Boolean(preOrderTarget)}
				showDriverSelect={false}
				warehouses={warehouses}
			/>

			<EmployeeShopDialog
				defaultEmployeeId={accessData?.data.employeeId ?? undefined}
				defaultWarehouseId={defaultWarehouseId}
				key={isAddShopOpen ? "visit-add-shop" : "visit-shop-closed"}
				onOpenChange={setIsAddShopOpen}
				open={isAddShopOpen}
			/>
		</div>
	);
}
