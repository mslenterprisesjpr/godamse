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
import { Skeleton } from "@godamse/ui/components/skeleton";
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@godamse/ui/components/tabs";
import { NavigationIcon, PlusIcon, ReceiptIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmployeeShopDialog } from "@/components/employee/employee-shop-dialog";
import { PreOrderDialog } from "@/components/owner/pre-orders/pre-order-dialog";
import { CreateSaleDialog } from "@/components/owner/sales/create-sale-dialog";
import { useAccess } from "@/hooks/use-access";
import { usePreOrders } from "@/hooks/use-pre-orders";
import { useBuckets } from "@/hooks/use-sales";
import { useWarehouses } from "@/hooks/use-warehouses";
import type { PreOrderRecord } from "@/services/pre-order.service";
import type { EmployeeBucketRecord } from "@/services/sales.service";

type OrderCardProps = {
	onConvert?: (order: PreOrderRecord) => void;
	order: PreOrderRecord;
};

function EmployeePreOrderCard({ onConvert, order }: OrderCardProps) {
	const isOpen = order.status === "PENDING" || order.status === "ASSIGNED";
	return (
		<div className="space-y-2 rounded-lg border p-3 text-sm">
			<div className="flex items-start justify-between gap-2">
				<div>
					<p className="font-semibold">{order.customerShopName}</p>
					<p className="text-muted-foreground text-xs">
						{order.orderNo} · Deliver {order.expectedDeliveryDate}
					</p>
				</div>
				<Badge variant={order.status === "DELIVERED" ? "default" : "outline"}>
					{order.status}
				</Badge>
			</div>
			<div className="space-y-0.5 text-xs">
				{order.items.map((item) => (
					<div key={item.productId}>
						{item.productName}: <strong>{item.qtyOrdered}</strong>{" "}
						{item.packUnit}
					</div>
				))}
			</div>
			{order.note ? (
				<p className="text-muted-foreground text-xs">Note: {order.note}</p>
			) : null}
			<div className="flex flex-wrap gap-2 pt-1">
				{order.directionsUrl ? (
					<a
						href={order.directionsUrl}
						rel="noopener noreferrer"
						target="_blank"
					>
						<Button size="sm" type="button" variant="outline">
							<NavigationIcon className="mr-1.5 size-3.5" />
							Directions
						</Button>
					</a>
				) : null}
				{isOpen && onConvert ? (
					<Button onClick={() => onConvert(order)} size="sm" type="button">
						<ReceiptIcon className="mr-1.5 size-3.5" />
						Convert to Bill
					</Button>
				) : null}
			</div>
		</div>
	);
}

export default function EmployeePreOrdersView() {
	const [isBookOpen, setIsBookOpen] = useState(false);
	const [isAddShopOpen, setIsAddShopOpen] = useState(false);
	const [convertOrder, setConvertOrder] = useState<PreOrderRecord | null>(null);

	const { data: accessData } = useAccess();
	const employeeId = accessData?.data.employeeId ?? "";
	const defaultWarehouseId =
		accessData?.data.assignedWarehouses[0]?.warehouseId ?? "";

	const { data: warehousesData } = useWarehouses({ limit: 50 });
	const warehouses = warehousesData?.data ?? [];

	const { data: assignedData, isPending: isAssignedPending } = usePreOrders({
		scope: "assigned_to_me",
		limit: 50,
	});
	const { data: bookedData, isPending: isBookedPending } = usePreOrders({
		scope: "booked_by_me",
		limit: 50,
	});
	const { data: bucketsData } = useBuckets(
		{ employeeId, status: "OPEN", limit: 10 },
		Boolean(employeeId)
	);

	const assignedOrders = assignedData?.data.items ?? [];
	const bookedOrders = bookedData?.data.items ?? [];
	const myBucket: EmployeeBucketRecord | null = bucketsData?.data[0] ?? null;

	const handleConvert = (order: PreOrderRecord) => {
		if (!myBucket) {
			toast.error("You don't have an OPEN bucket right now for billing.");
			return;
		}
		if (myBucket.warehouseId !== order.warehouseId) {
			toast.error("This pre-order belongs to a different warehouse bucket.");
			return;
		}
		setConvertOrder(order);
	};

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">Pre-Orders</h1>
					<p className="text-muted-foreground text-sm">
						Book advance shop orders (no stock needed) or deliver assigned
						pre-orders.
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button
						onClick={() => setIsAddShopOpen(true)}
						type="button"
						variant="outline"
					>
						<PlusIcon className="mr-1.5 size-4" />
						Add Shop
					</Button>
					<Button onClick={() => setIsBookOpen(true)} type="button">
						<PlusIcon className="mr-1.5 size-4" />
						Book Pre-Order
					</Button>
				</div>
			</div>

			<Tabs defaultValue="assigned">
				<TabsList>
					<TabsTrigger value="assigned">
						Assigned to Me ({assignedOrders.length})
					</TabsTrigger>
					<TabsTrigger value="booked">
						Booked by Me ({bookedOrders.length})
					</TabsTrigger>
				</TabsList>

				<TabsContent className="pt-2" value="assigned">
					<Card>
						<CardHeader>
							<CardTitle className="text-base">Assigned for Delivery</CardTitle>
							<CardDescription>
								Convert assigned pre-orders to final GST bills using your open
								bucket.
							</CardDescription>
						</CardHeader>
						<CardContent>
							{isAssignedPending ? (
								<Skeleton className="h-32 w-full" />
							) : (
								<div className="grid gap-3 md:grid-cols-2">
									{assignedOrders.length > 0 ? (
										assignedOrders.map((order) => (
											<EmployeePreOrderCard
												key={order._id}
												onConvert={handleConvert}
												order={order}
											/>
										))
									) : (
										<p className="text-muted-foreground py-6 text-sm">
											No pre-orders assigned to you for delivery.
										</p>
									)}
								</div>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent className="pt-2" value="booked">
					<Card>
						<CardHeader>
							<CardTitle className="text-base">Booked by Me</CardTitle>
							<CardDescription>
								Track pre-orders you took from shops.
							</CardDescription>
						</CardHeader>
						<CardContent>
							{isBookedPending ? (
								<Skeleton className="h-32 w-full" />
							) : (
								<div className="grid gap-3 md:grid-cols-2">
									{bookedOrders.length > 0 ? (
										bookedOrders.map((order) => (
											<EmployeePreOrderCard key={order._id} order={order} />
										))
									) : (
										<p className="text-muted-foreground py-6 text-sm">
											You haven&apos;t booked any pre-orders yet.
										</p>
									)}
								</div>
							)}
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>

			<PreOrderDialog
				defaultWarehouseId={defaultWarehouseId}
				onOpenChange={setIsBookOpen}
				open={isBookOpen}
				showDriverSelect={false}
				warehouses={warehouses}
			/>

			<CreateSaleDialog
				bucket={convertOrder ? myBucket : null}
				onClose={() => setConvertOrder(null)}
				onSaleCreated={() => setConvertOrder(null)}
				preOrder={convertOrder}
			/>

			<EmployeeShopDialog
				defaultEmployeeId={employeeId || undefined}
				defaultWarehouseId={defaultWarehouseId || undefined}
				key={isAddShopOpen ? "po-add-shop" : "po-shop-closed"}
				onOpenChange={setIsAddShopOpen}
				open={isAddShopOpen}
			/>
		</div>
	);
}
