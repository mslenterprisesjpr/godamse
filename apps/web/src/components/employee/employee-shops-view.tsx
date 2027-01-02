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
import { buildGoogleMapsDirectionsUrl, fromGeoPoint } from "@godamse/utils";
import {
	MapPinIcon,
	NavigationIcon,
	PencilIcon,
	PhoneIcon,
	PlusIcon,
	ShoppingBagIcon,
} from "lucide-react";
import { useState } from "react";
import { EmployeeShopDialog } from "@/components/employee/employee-shop-dialog";
import { PreOrderDialog } from "@/components/owner/pre-orders/pre-order-dialog";
import { useAccess } from "@/hooks/use-access";
import { useCustomers } from "@/hooks/use-customers";
import { useWarehouses } from "@/hooks/use-warehouses";
import type { CustomerRecord } from "@/services/customer.service";

const GPS_FILTER_LABELS: Record<string, string> = {
	__all__: "All Shops",
	with_gps: "With GPS",
	missing_gps: "Missing GPS",
};

const toHasLocationFilter = (value: string): boolean | undefined => {
	if (value === "with_gps") {
		return true;
	}
	if (value === "missing_gps") {
		return false;
	}
	return undefined;
};

function ShopCard({
	onBookPreOrder,
	onEdit,
	shop,
}: {
	onBookPreOrder: (shopId: string) => void;
	onEdit: (shop: CustomerRecord) => void;
	shop: CustomerRecord;
}) {
	const coords = fromGeoPoint(shop.location);
	const directionsUrl = coords
		? buildGoogleMapsDirectionsUrl(coords.lat, coords.lng)
		: null;

	return (
		<div className="flex flex-col justify-between gap-3 rounded-lg border p-3">
			<div className="space-y-1">
				<div className="flex items-start justify-between gap-2">
					<div>
						<p className="font-semibold">{shop.shopName}</p>
						<p className="text-muted-foreground text-xs">
							{shop.name}
							{shop.phone ? ` · ${shop.phone}` : ""}
						</p>
					</div>
					<Badge variant={coords ? "secondary" : "outline"}>
						<MapPinIcon className="mr-1 size-3" />
						{coords ? "GPS Saved" : "No GPS"}
					</Badge>
				</div>
				{shop.address ? (
					<p className="text-muted-foreground text-xs">{shop.address}</p>
				) : null}
				{shop.gstin ? (
					<p className="text-muted-foreground text-xs">GSTIN: {shop.gstin}</p>
				) : null}
			</div>
			<div className="flex flex-wrap gap-1.5">
				<Button
					onClick={() => onBookPreOrder(shop._id)}
					size="sm"
					type="button"
				>
					<ShoppingBagIcon className="mr-1 size-3.5" />
					Pre-Order
				</Button>
				<Button
					onClick={() => onEdit(shop)}
					size="sm"
					type="button"
					variant="outline"
				>
					<PencilIcon className="mr-1 size-3.5" />
					{coords ? "Edit" : "Set GPS"}
				</Button>
				{shop.phone ? (
					<a href={`tel:${shop.phone}`}>
						<Button size="sm" type="button" variant="outline">
							<PhoneIcon className="mr-1 size-3.5" />
							Call
						</Button>
					</a>
				) : null}
				{directionsUrl ? (
					<a href={directionsUrl} rel="noopener noreferrer" target="_blank">
						<Button size="sm" type="button" variant="outline">
							<NavigationIcon className="mr-1 size-3.5" />
							Go
						</Button>
					</a>
				) : null}
			</div>
		</div>
	);
}

export default function EmployeeShopsView() {
	const [search, setSearch] = useState("");
	const [gpsFilter, setGpsFilter] = useState("__all__");
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const [editing, setEditing] = useState<CustomerRecord | null>(null);
	const [preOrderShopId, setPreOrderShopId] = useState<string | null>(null);

	const { data: accessData } = useAccess();
	const employeeId = accessData?.data.employeeId ?? undefined;
	const { data: warehousesData } = useWarehouses({ limit: 50 });
	const warehouses = warehousesData?.data ?? [];
	const defaultWarehouseId =
		accessData?.data.assignedWarehouses[0]?.warehouseId ??
		warehouses[0]?._id ??
		"";

	const { data, isPending } = useCustomers({
		search: search.trim() || undefined,
		hasLocation: toHasLocationFilter(gpsFilter),
		limit: 100,
	});
	const shops = data?.data ?? [];

	let withGpsCount = 0;
	for (const shop of shops) {
		if (fromGeoPoint(shop.location)) {
			withGpsCount += 1;
		}
	}
	const missingGpsCount = shops.length - withGpsCount;

	const openCreate = () => {
		setEditing(null);
		setIsDialogOpen(true);
	};

	const openEdit = (shop: CustomerRecord) => {
		setEditing(shop);
		setIsDialogOpen(true);
	};

	let shopsContent = (
		<div className="space-y-3 py-8 text-center">
			<p className="text-muted-foreground text-sm">
				No shops found matching your filter.
			</p>
			<Button onClick={openCreate} size="sm" type="button">
				<PlusIcon className="mr-1.5 size-4" />
				Add First Shop
			</Button>
		</div>
	);
	if (isPending) {
		shopsContent = <Skeleton className="h-40 w-full" />;
	} else if (shops.length > 0) {
		shopsContent = (
			<div className="grid gap-3 md:grid-cols-2">
				{shops.map((shop) => (
					<ShopCard
						key={shop._id}
						onBookPreOrder={setPreOrderShopId}
						onEdit={openEdit}
						shop={shop}
					/>
				))}
			</div>
		);
	}

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">Shops</h1>
					<p className="text-muted-foreground text-sm">
						Add new shops from the field, capture GPS pins, and book pre-orders.
					</p>
				</div>
				<Button onClick={openCreate} type="button">
					<PlusIcon className="mr-1.5 size-4" />
					Add Shop
				</Button>
			</div>

			<div className="grid gap-3 sm:grid-cols-3">
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Total Shops</CardDescription>
						<CardTitle className="text-2xl">{shops.length}</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>With GPS</CardDescription>
						<CardTitle className="text-2xl">{withGpsCount}</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Missing GPS</CardDescription>
						<CardTitle className="text-2xl">{missingGpsCount}</CardTitle>
					</CardHeader>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<div className="flex flex-wrap items-center gap-2">
						<Input
							className="w-full sm:w-64"
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Search shop, owner, or mobile..."
							value={search}
						/>
						<Select
							onValueChange={(value) => setGpsFilter(value ?? "__all__")}
							value={gpsFilter}
						>
							<SelectTrigger className="w-40">
								<SelectValue placeholder="All Shops">
									{GPS_FILTER_LABELS[gpsFilter]}
								</SelectValue>
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="__all__">All Shops</SelectItem>
								<SelectItem value="with_gps">With GPS</SelectItem>
								<SelectItem value="missing_gps">Missing GPS</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardHeader>
				<CardContent>{shopsContent}</CardContent>
			</Card>

			<EmployeeShopDialog
				defaultEmployeeId={employeeId}
				defaultWarehouseId={defaultWarehouseId}
				editing={editing}
				key={editing?._id ?? (isDialogOpen ? "new-shop" : "closed-shop")}
				onOpenChange={setIsDialogOpen}
				open={isDialogOpen}
			/>

			<PreOrderDialog
				defaultCustomerId={preOrderShopId ?? undefined}
				defaultWarehouseId={defaultWarehouseId}
				key={preOrderShopId ?? "shop-po"}
				onOpenChange={(open) => {
					if (!open) {
						setPreOrderShopId(null);
					}
				}}
				open={Boolean(preOrderShopId)}
				showDriverSelect={false}
				warehouses={warehouses}
			/>
		</div>
	);
}
