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
import { formatPackQuantity, getTodayDateKey } from "@godamse/utils";
import {
	BanIcon,
	NavigationIcon,
	PlusIcon,
	ReceiptIcon,
	TruckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PreOrderDialog } from "@/components/owner/pre-orders/pre-order-dialog";
import { CreateSaleDialog } from "@/components/owner/sales/create-sale-dialog";
import { useWarehouseStaff } from "@/hooks/use-employees";
import {
	useAssignPreOrderDriver,
	useCancelPreOrder,
	usePreOrderDemand,
	usePreOrders,
} from "@/hooks/use-pre-orders";
import { useBuckets } from "@/hooks/use-sales";
import { useWarehouses } from "@/hooks/use-warehouses";
import { ApiClientError } from "@/lib/api";
import type {
	PreOrderRecord,
	PreOrderStatus,
} from "@/services/pre-order.service";
import type { EmployeeBucketRecord } from "@/services/sales.service";

const STATUS_LABELS: Record<PreOrderStatus, string> = {
	PENDING: "Pending",
	ASSIGNED: "Driver Assigned",
	DELIVERED: "Delivered",
	CANCELLED: "Cancelled",
};

const STATUS_VARIANTS: Record<
	PreOrderStatus,
	"default" | "outline" | "secondary"
> = {
	DELIVERED: "default",
	ASSIGNED: "secondary",
	PENDING: "outline",
	CANCELLED: "outline",
};

type PreOrdersViewProps = {
	lockedWarehouseId?: string;
};

type PreOrderRowProps = {
	isSelected: boolean;
	onCancel: (id: string) => Promise<void>;
	onConvert: (order: PreOrderRecord) => void;
	onToggleSelect: (id: string) => void;
	order: PreOrderRecord;
};

function PreOrderRow({
	isSelected,
	onCancel,
	onConvert,
	onToggleSelect,
	order,
}: PreOrderRowProps) {
	const isOpen = order.status === "PENDING" || order.status === "ASSIGNED";
	return (
		<TableRow className={order.status === "CANCELLED" ? "opacity-60" : ""}>
			<TableCell>
				<Checkbox
					aria-label={`Select ${order.orderNo}`}
					checked={isSelected}
					disabled={!isOpen}
					onCheckedChange={() => onToggleSelect(order._id)}
				/>
			</TableCell>
			<TableCell>
				<div className="font-medium">{order.orderNo}</div>
				<div className="text-muted-foreground text-xs">
					Booked {order.orderDate}
				</div>
			</TableCell>
			<TableCell>
				<div className="font-medium">{order.customerShopName}</div>
				<div className="text-muted-foreground text-xs">
					{order.customerPhone || "—"}
				</div>
			</TableCell>
			<TableCell>
				<div className="space-y-0.5 text-xs">
					{order.items.map((item) => (
						<div key={item.productId}>
							{item.productName}: <strong>{item.qtyOrdered}</strong>{" "}
							{item.packUnit}
						</div>
					))}
				</div>
			</TableCell>
			<TableCell className="text-xs">
				<div>Booked: {order.takenByEmployeeName || "—"}</div>
				<div>Driver: {order.assignedDeliveryEmployeeName || "Unassigned"}</div>
			</TableCell>
			<TableCell>
				<Badge variant={STATUS_VARIANTS[order.status]}>
					{STATUS_LABELS[order.status]}
				</Badge>
			</TableCell>
			<TableCell className="space-x-1 text-right">
				{order.directionsUrl ? (
					<a
						href={order.directionsUrl}
						rel="noopener noreferrer"
						target="_blank"
					>
						<Button
							size="icon-sm"
							title="Directions"
							type="button"
							variant="ghost"
						>
							<NavigationIcon className="size-4" />
						</Button>
					</a>
				) : null}
				{isOpen ? (
					<>
						<Button
							onClick={() => onConvert(order)}
							size="sm"
							type="button"
							variant="outline"
						>
							<ReceiptIcon className="mr-1 size-3.5" />
							Bill
						</Button>
						<Button
							onClick={() => onCancel(order._id)}
							size="icon-sm"
							title="Cancel pre-order"
							type="button"
							variant="ghost"
						>
							<BanIcon className="text-destructive size-4" />
						</Button>
					</>
				) : null}
			</TableCell>
		</TableRow>
	);
}

type DemandSummaryCardProps = {
	deliveryDate: string;
	items: Array<{
		packUnit: string;
		productId: string;
		productName: string;
		qtyAvailable: number;
		qtyOrdered: number;
		shortQty: number;
		subUnit: string | null;
		unitsPerPack: number | null;
	}>;
};

function DemandSummaryCard({ deliveryDate, items }: DemandSummaryCardProps) {
	if (items.length === 0) {
		return null;
	}
	return (
		<Card>
			<CardHeader className="pb-2">
				<CardTitle className="text-base">
					Morning Loading Demand ({deliveryDate})
				</CardTitle>
				<CardDescription>
					Total pending/assigned pre-order demand vs available FIFO stock.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
					{items.map((item) => (
						<div
							className="flex items-center justify-between rounded-lg border p-3 text-sm"
							key={item.productId}
						>
							<div>
								<div className="font-medium">{item.productName}</div>
								<div className="text-muted-foreground text-xs">
									Demand:{" "}
									{formatPackQuantity(
										item.qtyOrdered,
										item.packUnit,
										item.subUnit,
										item.unitsPerPack
									)}
								</div>
							</div>
							<Badge variant={item.shortQty > 0 ? "destructive" : "default"}>
								{item.shortQty > 0
									? `Short ${item.shortQty}`
									: `Stock ${item.qtyAvailable}`}
							</Badge>
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}

type AssignDriverBarProps = {
	activeStaff: Array<{
		employee?: { name: string } | null;
		employeeId: string;
	}>;
	assignDriverId: string;
	driverLabel: string;
	isPending: boolean;
	onAssign: () => Promise<void>;
	onDriverChange: (value: string) => void;
	selectedCount: number;
};

function AssignDriverBar({
	activeStaff,
	assignDriverId,
	driverLabel,
	isPending,
	onAssign,
	onDriverChange,
	selectedCount,
}: AssignDriverBarProps) {
	if (selectedCount === 0) {
		return null;
	}
	return (
		<div className="bg-muted/50 mt-2 flex flex-wrap items-center gap-2 rounded-lg border p-3">
			<Badge>{selectedCount} selected</Badge>
			<Select
				onValueChange={(value) => onDriverChange(value ?? "")}
				value={assignDriverId}
			>
				<SelectTrigger className="w-52">
					<SelectValue placeholder="Assign delivery worker">
						{driverLabel}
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
			<Button disabled={isPending} onClick={onAssign} size="sm" type="button">
				<TruckIcon className="mr-1.5 size-4" />
				Assign Driver
			</Button>
		</div>
	);
}

export default function PreOrdersView({
	lockedWarehouseId,
}: PreOrdersViewProps = {}) {
	const [selectedWarehouseId, setSelectedWarehouseId] = useState(
		lockedWarehouseId ?? ""
	);
	const [deliveryDate, setDeliveryDate] = useState(getTodayDateKey());
	const [statusFilter, setStatusFilter] = useState("__all__");
	const [isCreateOpen, setIsCreateOpen] = useState(false);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const [assignDriverId, setAssignDriverId] = useState("");
	const [convertTarget, setConvertTarget] = useState<{
		bucket: EmployeeBucketRecord;
		order: PreOrderRecord;
	} | null>(null);

	const { data: warehousesData } = useWarehouses({ limit: 50 });
	const warehouses = warehousesData?.data ?? [];
	const activeWarehouseId =
		lockedWarehouseId || selectedWarehouseId || warehouses[0]?._id || "";

	const { data: staffData } = useWarehouseStaff(
		activeWarehouseId,
		"active",
		Boolean(activeWarehouseId)
	);
	const activeStaff = staffData?.data ?? [];
	const staffMap = new Map(
		activeStaff.map((staff) => [
			staff.employeeId,
			staff.employee?.name ?? staff.employeeId,
		])
	);

	const { data: demandData } = usePreOrderDemand(
		{ warehouseId: activeWarehouseId, expectedDeliveryDate: deliveryDate },
		Boolean(activeWarehouseId)
	);
	const { data: ordersData, isPending } = usePreOrders(
		{
			warehouseId: activeWarehouseId || undefined,
			expectedDeliveryDate: deliveryDate,
			status:
				statusFilter === "__all__"
					? undefined
					: (statusFilter as PreOrderStatus),
			limit: 100,
		},
		Boolean(activeWarehouseId)
	);
	const { data: bucketsData } = useBuckets(
		{ warehouseId: activeWarehouseId, status: "OPEN", limit: 100 },
		Boolean(activeWarehouseId)
	);

	const assignDriverMutation = useAssignPreOrderDriver();
	const cancelMutation = useCancelPreOrder();

	const demandItems = demandData?.data.items ?? [];
	const orders = ordersData?.data.items ?? [];
	const summary = ordersData?.data.summary ?? {
		PENDING: 0,
		ASSIGNED: 0,
		DELIVERED: 0,
		CANCELLED: 0,
	};
	const openBuckets = bucketsData?.data ?? [];

	const selectedWarehouse = warehouses.find(
		(wh) => wh._id === activeWarehouseId
	);
	const warehouseLabel = selectedWarehouse
		? `${selectedWarehouse.name} (${selectedWarehouse.code})`
		: "Select warehouse";
	const driverLabel = assignDriverId
		? (staffMap.get(assignDriverId) ?? "Select driver")
		: "Select driver";

	const handleToggleSelect = (id: string) => {
		setSelectedIds((prev) =>
			prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
		);
	};

	const handleAssignDriver = async () => {
		if (!(assignDriverId && selectedIds.length > 0)) {
			toast.error("Select at least one order and a delivery worker");
			return;
		}
		try {
			const res = await assignDriverMutation.mutateAsync({
				preOrderIds: selectedIds,
				deliveryEmployeeId: assignDriverId,
			});
			toast.success(
				`Assigned ${res.data.modifiedCount} order(s) to ${res.data.deliveryEmployeeName}`
			);
			setSelectedIds([]);
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not assign driver"
			);
		}
	};

	const handleCancel = async (id: string) => {
		try {
			await cancelMutation.mutateAsync({ id });
			toast.success("Pre-order cancelled");
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not cancel pre-order"
			);
		}
	};

	const handleConvert = (order: PreOrderRecord) => {
		const matchedBucket = order.assignedDeliveryEmployeeId
			? openBuckets.find(
					(b) => b.employeeId === order.assignedDeliveryEmployeeId
				)
			: openBuckets[0];
		if (!matchedBucket) {
			toast.error(
				"No OPEN bucket found for this delivery worker. Dispatch a bucket first from Dispatch & Sales."
			);
			return;
		}
		setConvertTarget({ bucket: matchedBucket, order });
	};

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">Pre-Orders</h1>
					<p className="text-muted-foreground text-sm">
						Book advance orders without stock deduction, check loading demand,
						assign any driver, and convert to final bill on delivery.
					</p>
				</div>
				<Button onClick={() => setIsCreateOpen(true)} type="button">
					<PlusIcon className="mr-1.5 size-4" />
					Book Pre-Order
				</Button>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				{lockedWarehouseId ? null : (
					<Select
						onValueChange={(value) => {
							setSelectedWarehouseId(value ?? "");
							setSelectedIds([]);
							setAssignDriverId("");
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
				<Input
					className="w-40"
					onChange={(e) => {
						setDeliveryDate(e.target.value);
						setSelectedIds([]);
					}}
					type="date"
					value={deliveryDate}
				/>
				<Select
					onValueChange={(value) => setStatusFilter(value ?? "__all__")}
					value={statusFilter}
				>
					<SelectTrigger className="w-44">
						<SelectValue placeholder="All Statuses">
							{statusFilter === "__all__"
								? "All Statuses"
								: STATUS_LABELS[statusFilter as PreOrderStatus]}
						</SelectValue>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="__all__">All Statuses</SelectItem>
						<SelectItem value="PENDING">Pending</SelectItem>
						<SelectItem value="ASSIGNED">Driver Assigned</SelectItem>
						<SelectItem value="DELIVERED">Delivered</SelectItem>
						<SelectItem value="CANCELLED">Cancelled</SelectItem>
					</SelectContent>
				</Select>
			</div>

			<DemandSummaryCard deliveryDate={deliveryDate} items={demandItems} />

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Orders ({orders.length})</CardTitle>
					<div className="flex flex-wrap gap-2 pt-1">
						<Badge variant="outline">Pending: {summary.PENDING}</Badge>
						<Badge variant="secondary">Assigned: {summary.ASSIGNED}</Badge>
						<Badge variant="default">Delivered: {summary.DELIVERED}</Badge>
						<Badge variant="outline">Cancelled: {summary.CANCELLED}</Badge>
					</div>
					<AssignDriverBar
						activeStaff={activeStaff}
						assignDriverId={assignDriverId}
						driverLabel={driverLabel}
						isPending={assignDriverMutation.isPending}
						onAssign={handleAssignDriver}
						onDriverChange={setAssignDriverId}
						selectedCount={selectedIds.length}
					/>
				</CardHeader>
				<CardContent>
					{isPending ? (
						<Skeleton className="h-40 w-full" />
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="w-10" />
									<TableHead>Order</TableHead>
									<TableHead>Shop</TableHead>
									<TableHead>Items</TableHead>
									<TableHead>Booked / Driver</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{orders.length > 0 ? (
									orders.map((order) => (
										<PreOrderRow
											isSelected={selectedIds.includes(order._id)}
											key={order._id}
											onCancel={handleCancel}
											onConvert={handleConvert}
											onToggleSelect={handleToggleSelect}
											order={order}
										/>
									))
								) : (
									<TableRow>
										<TableCell
											className="text-muted-foreground py-8 text-center"
											colSpan={7}
										>
											No pre-orders for {deliveryDate}.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<PreOrderDialog
				defaultWarehouseId={activeWarehouseId}
				lockedWarehouseId={lockedWarehouseId}
				onOpenChange={setIsCreateOpen}
				open={isCreateOpen}
				warehouses={warehouses}
			/>

			<CreateSaleDialog
				bucket={convertTarget?.bucket ?? null}
				onClose={() => setConvertTarget(null)}
				onSaleCreated={() => {
					setConvertTarget(null);
				}}
				preOrder={convertTarget?.order ?? null}
			/>
		</div>
	);
}
