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
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@godamse/ui/components/dialog";
import { Input } from "@godamse/ui/components/input";
import { Label } from "@godamse/ui/components/label";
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
	formatPackQuantity,
	formatPaiseToINR,
	getTodayDateKey,
	rupeesToPaise,
} from "@godamse/utils";
import {
	ExternalLinkIcon,
	IndianRupeeIcon,
	MapPinIcon,
	MessageCircleIcon,
	NavigationIcon,
	PhoneIcon,
	PlusIcon,
	ReceiptIcon,
	ShoppingBagIcon,
	WarehouseIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { EmployeeShopDialog } from "@/components/employee/employee-shop-dialog";
import { CreateSaleDialog } from "@/components/owner/sales/create-sale-dialog";
import { useAccess } from "@/hooks/use-access";
import {
	useCreateCollection,
	useEmployeeDashboard,
} from "@/hooks/use-operations";
import { useBuckets } from "@/hooks/use-sales";
import { ApiClientError } from "@/lib/api";
import type {
	CollectionPaymentMode,
	EmployeeDashboardResponse,
} from "@/services/operations.service";
import type {
	EmployeeBucketRecord,
	SaleRecord,
} from "@/services/sales.service";

const MODE_LABELS: Record<CollectionPaymentMode, string> = {
	CASH: "Cash (Add to my due)",
	WORKER_UPI: "Personal UPI (Add to my due)",
	WAREHOUSE_UPI: "Warehouse UPI (Direct)",
};

const SHORT_MODE_LABELS: Record<CollectionPaymentMode, string> = {
	CASH: "Cash",
	WORKER_UPI: "W-UPI",
	WAREHOUSE_UPI: "WH-UPI",
};

const WAREHOUSE_ROLE_LABELS: Record<string, string> = {
	MANAGER: "Manager",
	SALESPERSON: "Sales Person",
	DRIVER: "Driver",
	WORKER: "Worker",
};

type UdharEntry = EmployeeDashboardResponse["marketUdhar"][number];
type RecentBillRow = EmployeeDashboardResponse["recentBills"][number];
type PendingSettlementRow = NonNullable<
	EmployeeDashboardResponse["pendingSettlements"]
>[number];
type TodayCollectionRow = NonNullable<
	EmployeeDashboardResponse["todayCollections"]
>[number];

type EmployeeDashboardViewProps = {
	section?: "overview" | "udhar" | "bills";
};

const getBillPaymentSummary = (bill: RecentBillRow): string => {
	const parts: string[] = [];
	if ((bill.cashPaise ?? 0) > 0) {
		parts.push(`Cash ${formatPaiseToINR(bill.cashPaise ?? 0)}`);
	}
	if ((bill.workerUpiPaise ?? 0) > 0) {
		parts.push(`W-UPI ${formatPaiseToINR(bill.workerUpiPaise ?? 0)}`);
	}
	if ((bill.warehouseUpiPaise ?? 0) > 0) {
		parts.push(`WH-UPI ${formatPaiseToINR(bill.warehouseUpiPaise ?? 0)}`);
	}
	if (bill.creditPaise > 0) {
		parts.push(`Credit ${formatPaiseToINR(bill.creditPaise)}`);
	}
	return parts.join(" · ");
};

function PendingSettlementsCard({ rows }: { rows: PendingSettlementRow[] }) {
	if (rows.length === 0) {
		return null;
	}
	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base">Pending Settlements</CardTitle>
				<CardDescription>
					Previous day dues waiting to be submitted at the warehouse.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Date</TableHead>
							<TableHead className="text-right">Expected</TableHead>
							<TableHead className="text-right">Pending Due</TableHead>
							<TableHead>Status</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map((row) => (
							<TableRow key={row._id}>
								<TableCell>{row.settlementDate}</TableCell>
								<TableCell className="text-right">
									{formatPaiseToINR(row.expectedAmountPaise)}
								</TableCell>
								<TableCell className="text-right font-semibold">
									{formatPaiseToINR(row.shortageAmountPaise)}
								</TableCell>
								<TableCell>
									<Badge variant="secondary">{row.status}</Badge>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}

function TodayCollectionsCard({ rows }: { rows: TodayCollectionRow[] }) {
	if (rows.length === 0) {
		return null;
	}
	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base">
					Today&apos;s Udhar Collections
				</CardTitle>
			</CardHeader>
			<CardContent>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Shop</TableHead>
							<TableHead>Mode</TableHead>
							<TableHead className="text-right">Amount</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map((row) => (
							<TableRow key={row._id}>
								<TableCell className="font-medium">
									{row.shopName}
									{row.note ? (
										<div className="text-muted-foreground text-xs">
											{row.note}
										</div>
									) : null}
								</TableCell>
								<TableCell>
									<Badge variant="outline">
										{SHORT_MODE_LABELS[row.paymentMode]}
									</Badge>
								</TableCell>
								<TableCell className="text-right font-medium">
									{formatPaiseToINR(row.amountPaise)}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}

function MarketUdharCard({
	onCollect,
	rows,
	showSearch,
}: {
	onCollect: (row: UdharEntry) => void;
	rows: UdharEntry[];
	showSearch: boolean;
}) {
	const [search, setSearch] = useState("");
	const normalized = search.trim().toLowerCase();
	const filtered = normalized
		? rows.filter((row) => {
				const shop = row.customer?.shopName.toLowerCase() ?? "";
				const phone = row.customer?.phone?.toLowerCase() ?? "";
				return shop.includes(normalized) || phone.includes(normalized);
			})
		: rows;

	let totalUdharPaise = 0;
	for (const row of filtered) {
		totalUdharPaise += row.balancePaise;
	}

	return (
		<Card>
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div>
						<CardTitle className="text-base">Mera Market Udhar</CardTitle>
						<CardDescription>
							Shops assigned to your route with pending udhar.
						</CardDescription>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<Badge className="text-sm" variant="secondary">
							Total: {formatPaiseToINR(totalUdharPaise)}
						</Badge>
						{showSearch ? (
							<Input
								className="w-56"
								onChange={(e) => setSearch(e.target.value)}
								placeholder="Search shop or phone..."
								value={search}
							/>
						) : null}
					</div>
				</div>
			</CardHeader>
			<CardContent>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Shop</TableHead>
							<TableHead className="text-right">Pending Udhar</TableHead>
							<TableHead className="text-right">Action</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{filtered.length > 0 ? (
							filtered.map((row) => (
								<TableRow key={row._id}>
									<TableCell>
										<div className="font-medium">
											{row.customer?.shopName ?? row.customerId}
										</div>
										<div className="text-muted-foreground text-xs">
											{row.customer?.phone || "No phone"}
											{row.customer?.address
												? ` · ${row.customer.address}`
												: ""}
										</div>
									</TableCell>
									<TableCell className="text-right font-semibold">
										{formatPaiseToINR(row.balancePaise)}
									</TableCell>
									<TableCell className="space-x-1 text-right">
										{row.customer?.phone ? (
											<a href={`tel:${row.customer.phone}`}>
												<Button
													size="icon-sm"
													title="Call shop"
													type="button"
													variant="ghost"
												>
													<PhoneIcon className="size-4" />
												</Button>
											</a>
										) : null}
										{row.customer?.directionsUrl ? (
											<a
												href={row.customer.directionsUrl}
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
										<Button
											onClick={() => onCollect(row)}
											size="sm"
											type="button"
											variant="outline"
										>
											<IndianRupeeIcon className="mr-1 size-3.5" />
											Collect
										</Button>
									</TableCell>
								</TableRow>
							))
						) : (
							<TableRow>
								<TableCell
									className="text-muted-foreground py-6 text-center"
									colSpan={3}
								>
									{normalized
										? "No matching shops found."
										: "No pending market udhar on your route."}
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}

const BILL_SOURCE_LABELS: Record<string, string> = {
	__all__: "All Sources",
	PRE_ORDER: "Pre-Order",
	DIRECT: "Direct",
};

function RecentBillsCard({
	bills,
	showSearch,
}: {
	bills: RecentBillRow[];
	showSearch: boolean;
}) {
	const [search, setSearch] = useState("");
	const [sourceFilter, setSourceFilter] = useState("__all__");
	const normalized = search.trim().toLowerCase();
	const filtered = bills.filter((bill) => {
		const billSource = bill.saleSource ?? "DIRECT";
		if (sourceFilter !== "__all__" && billSource !== sourceFilter) {
			return false;
		}
		if (!normalized) {
			return true;
		}
		return (
			bill.billNo.toLowerCase().includes(normalized) ||
			bill.customerShopName.toLowerCase().includes(normalized)
		);
	});

	return (
		<Card>
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div>
						<CardTitle className="text-base">Recent Bills</CardTitle>
						<CardDescription>
							Latest {bills.length} bill(s) with quick share and print links.
						</CardDescription>
					</div>
					{showSearch ? (
						<div className="flex flex-wrap items-center gap-2">
							<Select
								onValueChange={(value) => setSourceFilter(value ?? "__all__")}
								value={sourceFilter}
							>
								<SelectTrigger className="w-36">
									<SelectValue placeholder="All Sources">
										{BILL_SOURCE_LABELS[sourceFilter]}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__all__">All Sources</SelectItem>
									<SelectItem value="PRE_ORDER">Pre-Order</SelectItem>
									<SelectItem value="DIRECT">Direct</SelectItem>
								</SelectContent>
							</Select>
							<Input
								className="w-56"
								onChange={(e) => setSearch(e.target.value)}
								placeholder="Search bill or shop..."
								value={search}
							/>
						</div>
					) : null}
				</div>
			</CardHeader>
			<CardContent>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Bill</TableHead>
							<TableHead>Shop</TableHead>
							<TableHead className="text-right">Total</TableHead>
							<TableHead className="text-right">Actions</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{filtered.length > 0 ? (
							filtered.map((bill) => {
								const paymentSummary = getBillPaymentSummary(bill);
								return (
									<TableRow key={bill._id}>
										<TableCell>
											<div className="flex flex-wrap items-center gap-1.5 font-medium">
												<span>{bill.billNo}</span>
												<Badge variant="outline">{bill.saleDate}</Badge>
												{bill.saleSource === "PRE_ORDER" ? (
													<Badge className="text-[10px]" variant="secondary">
														PO{bill.preOrderNo ? ` · ${bill.preOrderNo}` : ""}
													</Badge>
												) : null}
											</div>
											{paymentSummary ? (
												<div className="text-muted-foreground text-xs">
													{paymentSummary}
												</div>
											) : null}
										</TableCell>
										<TableCell>{bill.customerShopName}</TableCell>
										<TableCell className="text-right font-medium">
											{formatPaiseToINR(bill.totalAmountPaise)}
										</TableCell>
										<TableCell className="space-x-1 text-right">
											<Link
												href={`/i/${bill.billToken}`}
												rel="noopener noreferrer"
												target="_blank"
											>
												<Button
													size="icon-sm"
													title="Printable invoice"
													type="button"
													variant="ghost"
												>
													<ExternalLinkIcon className="size-4" />
												</Button>
											</Link>
											<a
												href={bill.share.whatsappUrl}
												rel="noopener noreferrer"
												target="_blank"
											>
												<Button
													size="icon-sm"
													title="Share on WhatsApp"
													type="button"
													variant="ghost"
												>
													<MessageCircleIcon className="size-4" />
												</Button>
											</a>
										</TableCell>
									</TableRow>
								);
							})
						) : (
							<TableRow>
								<TableCell
									className="text-muted-foreground py-6 text-center"
									colSpan={4}
								>
									{normalized ? "No matching bills found." : "No bills yet."}
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}

function ActiveBucketCard({
	fullOpenBucket,
	onNewSale,
	openBucket,
	warehouseLabel,
}: {
	fullOpenBucket: EmployeeBucketRecord | null;
	onNewSale: (bucket: EmployeeBucketRecord) => void;
	openBucket: EmployeeDashboardResponse["openBucket"];
	warehouseLabel?: string;
}) {
	return (
		<Card>
			<CardHeader className="flex flex-row items-center justify-between gap-2">
				<div>
					<CardTitle className="text-base">Active Bucket Stock</CardTitle>
					{openBucket ? (
						<CardDescription>
							{warehouseLabel ? `${warehouseLabel} · ` : ""}
							Dispatched on {openBucket.bucketDate}
						</CardDescription>
					) : null}
				</div>
				{fullOpenBucket ? (
					<Button
						onClick={() => onNewSale(fullOpenBucket)}
						size="sm"
						type="button"
					>
						<ReceiptIcon className="mr-1.5 size-4" />
						New Sale
					</Button>
				) : null}
			</CardHeader>
			<CardContent>
				{openBucket ? (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Product</TableHead>
								<TableHead className="text-right">Dispatched</TableHead>
								<TableHead className="text-right">Sold</TableHead>
								<TableHead className="text-right">Left</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{openBucket.items.map((item) => (
								<TableRow key={item.productId}>
									<TableCell className="font-medium">
										{item.productName}
									</TableCell>
									<TableCell className="text-right">
										{formatPackQuantity(
											item.qtyDispatched,
											item.packUnit,
											item.subUnit,
											item.unitsPerPack
										)}
									</TableCell>
									<TableCell className="text-right">{item.qtySold}</TableCell>
									<TableCell className="text-right font-semibold">
										{formatPackQuantity(
											item.qtyRemaining,
											item.packUnit,
											item.subUnit,
											item.unitsPerPack
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				) : (
					<p className="text-muted-foreground text-sm">
						No active open bucket right now.
					</p>
				)}
			</CardContent>
		</Card>
	);
}

function EmployeeOverviewSection({
	bucketWarehouseLabel,
	dashboard,
	fullOpenBucket,
	onNewSale,
	pendingSettlements,
}: {
	bucketWarehouseLabel?: string;
	dashboard: EmployeeDashboardResponse;
	fullOpenBucket: EmployeeBucketRecord | null;
	onNewSale: (bucket: EmployeeBucketRecord) => void;
	pendingSettlements: PendingSettlementRow[];
}) {
	const preOrderBills = dashboard.today.preOrderBillCount ?? 0;
	const directBills = dashboard.today.directBillCount ?? 0;
	const dueHint =
		pendingSettlements.length > 0
			? `${pendingSettlements.length} previous due(s) pending`
			: "No previous dues pending";

	return (
		<>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Today&apos;s Sales</CardDescription>
						<CardTitle className="text-2xl">
							{formatPaiseToINR(dashboard.today.totalRevenuePaise)}
						</CardTitle>
						<CardDescription>
							{dashboard.today.billCount} bill(s) · PO: {preOrderBills} ·
							Direct: {directBills}
						</CardDescription>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Cash / Worker UPI</CardDescription>
						<CardTitle className="text-lg">
							{formatPaiseToINR(dashboard.today.cashPaise)} /{" "}
							{formatPaiseToINR(dashboard.today.workerUpiPaise)}
						</CardTitle>
						<CardDescription>
							Udhar collected:{" "}
							{formatPaiseToINR(dashboard.today.creditCollectedPaise)}
						</CardDescription>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Warehouse UPI / Credit</CardDescription>
						<CardTitle className="text-lg">
							{formatPaiseToINR(dashboard.today.warehouseUpiPaise)} /{" "}
							{formatPaiseToINR(dashboard.today.creditPaise)}
						</CardTitle>
						<CardDescription>
							Direct to warehouse &amp; udhar bills
						</CardDescription>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Due to Submit Today</CardDescription>
						<CardTitle className="text-2xl">
							{formatPaiseToINR(dashboard.today.dueToSubmitPaise)}
						</CardTitle>
						<CardDescription>{dueHint}</CardDescription>
					</CardHeader>
				</Card>
			</div>

			<ActiveBucketCard
				fullOpenBucket={fullOpenBucket}
				onNewSale={onNewSale}
				openBucket={dashboard.openBucket}
				warehouseLabel={bucketWarehouseLabel}
			/>

			<PendingSettlementsCard rows={pendingSettlements} />
		</>
	);
}

function AssignedWarehouseBadges({
	assignedWarehouses,
}: {
	assignedWarehouses: Array<{
		role: string;
		warehouseCode: string;
		warehouseId: string;
		warehouseName: string;
	}>;
}) {
	if (assignedWarehouses.length === 0) {
		return null;
	}
	return (
		<div className="mt-2 flex flex-wrap gap-1.5">
			{assignedWarehouses.map((entry) => (
				<Badge className="gap-1" key={entry.warehouseId} variant="outline">
					<WarehouseIcon className="size-3" />
					<span>
						{entry.warehouseName} ({entry.warehouseCode}) ·{" "}
						{WAREHOUSE_ROLE_LABELS[entry.role] ?? entry.role}
					</span>
				</Badge>
			))}
		</div>
	);
}

const getBucketWarehouseLabel = (
	assignedWarehouses: Array<{
		warehouseCode: string;
		warehouseId: string;
		warehouseName: string;
	}>,
	warehouseId: string | undefined
): string | undefined => {
	const match = assignedWarehouses.find(
		(entry) => entry.warehouseId === warehouseId
	);
	return match ? `${match.warehouseName} (${match.warehouseCode})` : undefined;
};

function UdharSummaryCards({
	collectedTodayPaise,
	rows,
}: {
	collectedTodayPaise: number;
	rows: UdharEntry[];
}) {
	let totalPaise = 0;
	for (const row of rows) {
		totalPaise += row.balancePaise;
	}
	return (
		<div className="grid gap-4 sm:grid-cols-3">
			<Card>
				<CardHeader className="pb-2">
					<CardDescription>Pending Shops</CardDescription>
					<CardTitle className="text-2xl">{rows.length}</CardTitle>
				</CardHeader>
			</Card>
			<Card>
				<CardHeader className="pb-2">
					<CardDescription>Total Pending Udhar</CardDescription>
					<CardTitle className="text-2xl">
						{formatPaiseToINR(totalPaise)}
					</CardTitle>
				</CardHeader>
			</Card>
			<Card>
				<CardHeader className="pb-2">
					<CardDescription>Collected Today</CardDescription>
					<CardTitle className="text-2xl">
						{formatPaiseToINR(collectedTodayPaise)}
					</CardTitle>
				</CardHeader>
			</Card>
		</div>
	);
}

function BillsSummaryCards({ bills }: { bills: RecentBillRow[] }) {
	let totalPaise = 0;
	let poCount = 0;
	let directCount = 0;
	for (const bill of bills) {
		totalPaise += bill.totalAmountPaise;
		if (bill.saleSource === "PRE_ORDER") {
			poCount += 1;
		} else {
			directCount += 1;
		}
	}
	return (
		<div className="grid gap-4 sm:grid-cols-4">
			<Card>
				<CardHeader className="pb-2">
					<CardDescription>Recent Bills</CardDescription>
					<CardTitle className="text-2xl">{bills.length}</CardTitle>
				</CardHeader>
			</Card>
			<Card>
				<CardHeader className="pb-2">
					<CardDescription>Total Value</CardDescription>
					<CardTitle className="text-2xl">
						{formatPaiseToINR(totalPaise)}
					</CardTitle>
				</CardHeader>
			</Card>
			<Card>
				<CardHeader className="pb-2">
					<CardDescription>Pre-Order Bills</CardDescription>
					<CardTitle className="text-2xl">{poCount}</CardTitle>
				</CardHeader>
			</Card>
			<Card>
				<CardHeader className="pb-2">
					<CardDescription>Direct Bills</CardDescription>
					<CardTitle className="text-2xl">{directCount}</CardTitle>
				</CardHeader>
			</Card>
		</div>
	);
}

function EmployeeUnavailableState({
	error,
	isOwnerOrAdmin,
}: {
	error: unknown;
	isOwnerOrAdmin: boolean;
}) {
	return (
		<div className="mx-auto max-w-md space-y-4 p-8 text-center">
			<div>
				<h1 className="text-xl font-bold">Employee Dashboard Unavailable</h1>
				<p className="text-muted-foreground mt-2 text-sm">
					{error instanceof ApiClientError
						? error.message
						: "Link this login to an Employee profile first."}
				</p>
			</div>
			<div className="flex flex-wrap justify-center gap-2">
				<Link href={"/employee/shops" as Route}>
					<Button size="sm" type="button">
						Open Shops
					</Button>
				</Link>
				{isOwnerOrAdmin ? (
					<Link href={"/owner/employees" as Route}>
						<Button size="sm" type="button" variant="outline">
							Link in Employees
						</Button>
					</Link>
				) : null}
			</div>
		</div>
	);
}

function EmployeeHeaderActions({
	onAddShop,
	onStatDateChange,
	preOrdersBadge,
	statDate,
	todayKey,
}: {
	onAddShop: () => void;
	onStatDateChange: (value: string) => void;
	preOrdersBadge: string;
	statDate: string;
	todayKey: string;
}) {
	return (
		<div className="flex flex-wrap items-center gap-2">
			<Input
				aria-label="Dashboard date"
				className="w-40"
				max={todayKey}
				onChange={(e) => {
					if (e.target.value) {
						onStatDateChange(e.target.value);
					}
				}}
				type="date"
				value={statDate}
			/>
			<Link href={"/employee/visits" as Route}>
				<Button size="sm" type="button" variant="outline">
					<MapPinIcon className="mr-1.5 size-4" />
					My Visits
				</Button>
			</Link>
			<Link href={"/employee/pre-orders" as Route}>
				<Button size="sm" type="button" variant="outline">
					<ShoppingBagIcon className="mr-1.5 size-4" />
					Pre-Orders{preOrdersBadge}
				</Button>
			</Link>
			<Button onClick={onAddShop} size="sm" type="button">
				<PlusIcon className="mr-1.5 size-4" />
				Add Shop
			</Button>
		</div>
	);
}

function CollectUdharDialog({
	amountRupees,
	collectTarget,
	isPending,
	mode,
	note,
	onAmountChange,
	onClose,
	onModeChange,
	onNoteChange,
	onSubmit,
}: {
	amountRupees: string;
	collectTarget: UdharEntry | null;
	isPending: boolean;
	mode: CollectionPaymentMode;
	note: string;
	onAmountChange: (value: string) => void;
	onClose: () => void;
	onModeChange: (value: CollectionPaymentMode) => void;
	onNoteChange: (value: string) => void;
	onSubmit: (e: React.FormEvent<HTMLFormElement>) => Promise<void>;
}) {
	return (
		<Dialog
			onOpenChange={(open) => {
				if (!open) {
					onClose();
				}
			}}
			open={Boolean(collectTarget)}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						Collect Udhar — {collectTarget?.customer?.shopName}
					</DialogTitle>
					<DialogDescription>
						Pending balance:{" "}
						{formatPaiseToINR(collectTarget?.balancePaise ?? 0)}
					</DialogDescription>
				</DialogHeader>
				<form className="space-y-4" onSubmit={onSubmit}>
					<div className="space-y-1.5">
						<Label htmlFor="col-amt">Amount (₹)</Label>
						<Input
							id="col-amt"
							min="0.01"
							onChange={(e) => onAmountChange(e.target.value)}
							placeholder={
								collectTarget
									? (collectTarget.balancePaise / 100).toFixed(2)
									: "0.00"
							}
							step="0.01"
							type="number"
							value={amountRupees}
						/>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="col-mode">Mode</Label>
						<Select
							onValueChange={(value) => {
								if (value) {
									onModeChange(value as CollectionPaymentMode);
								}
							}}
							value={mode}
						>
							<SelectTrigger className="w-full" id="col-mode">
								<SelectValue placeholder="Mode">
									{MODE_LABELS[mode]}
								</SelectValue>
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="CASH">Cash (Add to my due)</SelectItem>
								<SelectItem value="WORKER_UPI">
									Personal UPI (Add to my due)
								</SelectItem>
								<SelectItem value="WAREHOUSE_UPI">
									Warehouse UPI (Direct)
								</SelectItem>
							</SelectContent>
						</Select>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="col-note">Note (optional)</Label>
						<Input
							id="col-note"
							onChange={(e) => onNoteChange(e.target.value)}
							placeholder="Reference..."
							value={note}
						/>
					</div>
					<DialogFooter>
						<Button onClick={onClose} type="button" variant="outline">
							Cancel
						</Button>
						<Button disabled={isPending} type="submit">
							{isPending ? "Saving..." : "Record Collection"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function EmployeeUdharSection({
	collectedTodayPaise,
	isStandalone,
	onCollect,
	todayCollections,
	udharRows,
}: {
	collectedTodayPaise: number;
	isStandalone: boolean;
	onCollect: (row: UdharEntry) => void;
	todayCollections: TodayCollectionRow[];
	udharRows: UdharEntry[];
}) {
	return (
		<>
			{isStandalone ? (
				<UdharSummaryCards
					collectedTodayPaise={collectedTodayPaise}
					rows={udharRows}
				/>
			) : null}
			<TodayCollectionsCard rows={todayCollections} />
			<MarketUdharCard
				onCollect={onCollect}
				rows={udharRows}
				showSearch={isStandalone}
			/>
		</>
	);
}

function EmployeeBillsSection({
	bills,
	isStandalone,
}: {
	bills: RecentBillRow[];
	isStandalone: boolean;
}) {
	return (
		<>
			{isStandalone ? <BillsSummaryCards bills={bills} /> : null}
			<RecentBillsCard bills={bills} showSearch={isStandalone} />
		</>
	);
}

export default function EmployeeDashboardView({
	section = "overview",
}: EmployeeDashboardViewProps) {
	const todayKey = getTodayDateKey();
	const [statDate, setStatDate] = useState(todayKey);
	const [isAddShopOpen, setIsAddShopOpen] = useState(false);
	const { data: accessData } = useAccess();
	const assignedWarehouses = accessData?.data.assignedWarehouses ?? [];
	const isOwnerOrAdmin = accessData?.data.isOwnerOrAdmin ?? false;
	const { data, isError, isPending, error } = useEmployeeDashboard({
		statDate,
	});
	const collectMutation = useCreateCollection();
	const [collectTarget, setCollectTarget] = useState<UdharEntry | null>(null);
	const [saleBucket, setSaleBucket] = useState<EmployeeBucketRecord | null>(
		null
	);
	const [amountRupees, setAmountRupees] = useState("");
	const [mode, setMode] = useState<CollectionPaymentMode>("CASH");
	const [note, setNote] = useState("");

	const dashboard = data?.data;
	const { data: openBucketListData } = useBuckets(
		{
			employeeId: dashboard?.employee._id,
			status: "OPEN",
			limit: 1,
		},
		Boolean(dashboard?.employee._id)
	);
	const fullOpenBucket = openBucketListData?.data[0] ?? null;

	const handleSaleCreated = (sale: SaleRecord) => {
		toast.success(`Bill ${sale.billNo} created — share on WhatsApp below`);
	};

	const handleCollect = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!(collectTarget && dashboard)) {
			return;
		}
		const rupees = amountRupees
			? Number(amountRupees)
			: collectTarget.balancePaise / 100;
		try {
			await collectMutation.mutateAsync({
				warehouseId: collectTarget.warehouseId,
				customerId: collectTarget.customerId,
				employeeId: dashboard.employee._id,
				amountPaise: rupeesToPaise(rupees),
				paymentMode: mode,
				note: note.trim() || undefined,
				clientRequestId: crypto.randomUUID(),
			});
			toast.success("Udhar collection recorded");
			setCollectTarget(null);
			setAmountRupees("");
			setNote("");
		} catch (err) {
			toast.error(
				err instanceof ApiClientError ? err.message : "Collection failed"
			);
		}
	};

	if (isPending) {
		return (
			<div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
				<Skeleton className="h-32 w-full" />
				<Skeleton className="h-64 w-full" />
			</div>
		);
	}

	if (isError || !dashboard) {
		return (
			<EmployeeUnavailableState error={error} isOwnerOrAdmin={isOwnerOrAdmin} />
		);
	}

	const showOverview = section === "overview";
	const showUdhar = section === "overview" || section === "udhar";
	const showBills = section === "overview" || section === "bills";
	const pendingSettlements = dashboard.pendingSettlements ?? [];
	const todayCollections = dashboard.todayCollections ?? [];
	const pendingPreOrdersCount = dashboard.pendingPreOrdersCount ?? 0;
	const preOrdersBadge =
		pendingPreOrdersCount > 0 ? ` (${pendingPreOrdersCount})` : "";
	const bucketWarehouseLabel = getBucketWarehouseLabel(
		assignedWarehouses,
		dashboard.openBucket?.warehouseId
	);

	return (
		<div className="w-full space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">
						Namaste, {dashboard.employee.name}
					</h1>
					<p className="text-muted-foreground text-sm">
						Today&apos;s bucket, collections, and market udhar (
						{dashboard.statDate}).
					</p>
					<AssignedWarehouseBadges assignedWarehouses={assignedWarehouses} />
				</div>
				{showOverview ? (
					<EmployeeHeaderActions
						onAddShop={() => setIsAddShopOpen(true)}
						onStatDateChange={setStatDate}
						preOrdersBadge={preOrdersBadge}
						statDate={statDate}
						todayKey={todayKey}
					/>
				) : null}
			</div>

			{showOverview ? (
				<EmployeeOverviewSection
					bucketWarehouseLabel={bucketWarehouseLabel}
					dashboard={dashboard}
					fullOpenBucket={fullOpenBucket}
					onNewSale={setSaleBucket}
					pendingSettlements={pendingSettlements}
				/>
			) : null}

			{showUdhar ? (
				<EmployeeUdharSection
					collectedTodayPaise={dashboard.today.creditCollectedPaise}
					isStandalone={section === "udhar"}
					onCollect={setCollectTarget}
					todayCollections={todayCollections}
					udharRows={dashboard.marketUdhar}
				/>
			) : null}

			{showBills ? (
				<EmployeeBillsSection
					bills={dashboard.recentBills}
					isStandalone={section === "bills"}
				/>
			) : null}

			<CollectUdharDialog
				amountRupees={amountRupees}
				collectTarget={collectTarget}
				isPending={collectMutation.isPending}
				mode={mode}
				note={note}
				onAmountChange={setAmountRupees}
				onClose={() => setCollectTarget(null)}
				onModeChange={setMode}
				onNoteChange={setNote}
				onSubmit={handleCollect}
			/>

			<CreateSaleDialog
				bucket={saleBucket}
				onClose={() => setSaleBucket(null)}
				onSaleCreated={handleSaleCreated}
			/>

			<EmployeeShopDialog
				defaultEmployeeId={dashboard.employee._id}
				defaultWarehouseId={assignedWarehouses[0]?.warehouseId}
				key={isAddShopOpen ? "emp-add-shop" : "emp-shop-closed"}
				onOpenChange={setIsAddShopOpen}
				open={isAddShopOpen}
			/>
		</div>
	);
}
