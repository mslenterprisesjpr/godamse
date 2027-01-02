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
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@godamse/ui/components/table";
import { formatPaiseToINR } from "@godamse/utils";
import { ArrowLeftIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import type { DateRangeValue } from "@/components/common/date-range-bar";
import { DateRangeBar } from "@/components/common/date-range-bar";
import { useAccess } from "@/hooks/use-access";
import { useWarehouseDashboard } from "@/hooks/use-operations";

type WarehouseDashboardViewProps = {
	warehouseId: string;
};

export default function WarehouseDashboardView({
	warehouseId,
}: WarehouseDashboardViewProps) {
	const [range, setRange] = useState<DateRangeValue>({});
	const { data: accessData } = useAccess();
	const isOwnerOrAdmin = accessData?.data.isOwnerOrAdmin ?? false;
	const { data, isPending } = useWarehouseDashboard(warehouseId, range);
	const dashboard = data?.data;

	if (isPending || !dashboard) {
		return <Skeleton className="h-64 w-full" />;
	}

	const {
		kpis,
		lowStockItems = [],
		openBuckets = [],
		openBucketsCount,
		pendingSettlements,
		warehouse,
	} = dashboard;
	const preOrderBills = kpis.preOrderBillCount ?? 0;
	const directBills = kpis.directBillCount ?? 0;
	const pendingPreOrders = kpis.pendingPreOrdersCount ?? 0;
	const assignedPreOrders = kpis.assignedPreOrdersCount ?? 0;
	const lowStockCount = kpis.lowStockCount ?? 0;
	const outOfStockCount = kpis.outOfStockCount ?? 0;

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					{isOwnerOrAdmin ? (
						<Link href={"/owner/warehouses" as Route}>
							<Button size="icon-sm" type="button" variant="outline">
								<ArrowLeftIcon className="size-4" />
							</Button>
						</Link>
					) : null}
					<div>
						<h1 className="text-2xl font-bold">
							{warehouse.name} <Badge variant="outline">{warehouse.code}</Badge>
						</h1>
						<p className="text-muted-foreground text-sm">
							Sales, accrual P&amp;L, active buckets, pre-orders, and pending
							settlements.
						</p>
					</div>
				</div>
				<div className="flex flex-wrap gap-2">
					<Link href={`/warehouse/${warehouseId}/sales` as Route}>
						<Button size="sm" type="button">
							Dispatch &amp; Sales
						</Button>
					</Link>
					<Link href={`/warehouse/${warehouseId}/pre-orders` as Route}>
						<Button size="sm" type="button" variant="outline">
							Pre-Orders
						</Button>
					</Link>
					<Link href={`/warehouse/${warehouseId}/beats` as Route}>
						<Button size="sm" type="button" variant="outline">
							Shops &amp; Beats
						</Button>
					</Link>
					<Link href={`/warehouse/${warehouseId}/settlements` as Route}>
						<Button size="sm" type="button" variant="outline">
							Settlements
						</Button>
					</Link>
				</div>
			</div>

			<DateRangeBar onChange={setRange} value={range} />

			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Sales (ex-GST)</CardDescription>
						<CardTitle className="text-2xl">
							{formatPaiseToINR(kpis.taxableRevenuePaise)}
						</CardTitle>
						<CardDescription>
							GST:{" "}
							{formatPaiseToINR(
								kpis.totalGstPaise ??
									kpis.cgstPaise + kpis.sgstPaise + (kpis.igstPaise ?? 0)
							)}{" "}
							(C: {formatPaiseToINR(kpis.cgstPaise)} · S:{" "}
							{formatPaiseToINR(kpis.sgstPaise)} · I:{" "}
							{formatPaiseToINR(kpis.igstPaise ?? 0)})
						</CardDescription>
						<CardDescription>
							{kpis.billCount} bill(s) · PO: {preOrderBills} · Direct:{" "}
							{directBills}
						</CardDescription>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Gross / Net Profit</CardDescription>
						<CardTitle className="text-xl">
							{formatPaiseToINR(kpis.grossProfitPaise)} /{" "}
							{formatPaiseToINR(kpis.netProfitPaise)}
						</CardTitle>
						<CardDescription>
							Exp: {formatPaiseToINR(kpis.expensesPaise)} · Loss:{" "}
							{formatPaiseToINR(kpis.companyLossPaise)}
						</CardDescription>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Available Stock Value</CardDescription>
						<CardTitle className="text-2xl">
							{formatPaiseToINR(kpis.stockValuePaise)}
						</CardTitle>
						<CardDescription>
							{kpis.stockQtyRemaining} packs · {openBucketsCount} open bucket(s)
						</CardDescription>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Market Udhar &amp; Pre-Orders</CardDescription>
						<CardTitle className="text-2xl">
							{formatPaiseToINR(kpis.marketUdharPaise)}
						</CardTitle>
						<CardDescription>
							PO Pending: {pendingPreOrders} · Assigned: {assignedPreOrders}
						</CardDescription>
					</CardHeader>
				</Card>
			</div>

			<div className="grid gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between gap-2">
						<div>
							<CardTitle className="text-base">
								Active Open Buckets ({openBucketsCount})
							</CardTitle>
							<CardDescription>
								Workers currently out on route with unclosed stock.
							</CardDescription>
						</div>
						<Link href={`/warehouse/${warehouseId}/sales` as Route}>
							<Button size="sm" type="button" variant="outline">
								Manage
							</Button>
						</Link>
					</CardHeader>
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Worker</TableHead>
									<TableHead>Date</TableHead>
									<TableHead className="text-right">Dispatched</TableHead>
									<TableHead className="text-right">Sold</TableHead>
									<TableHead className="text-right">Left</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{openBuckets.length > 0 ? (
									openBuckets.map((bucket) => (
										<TableRow key={bucket._id}>
											<TableCell className="font-medium">
												{bucket.employeeName}
											</TableCell>
											<TableCell>{bucket.bucketDate}</TableCell>
											<TableCell className="text-right">
												{bucket.totalDispatched}
											</TableCell>
											<TableCell className="text-right">
												{bucket.totalSold}
											</TableCell>
											<TableCell className="text-right font-medium">
												{bucket.totalRemaining}
											</TableCell>
										</TableRow>
									))
								) : (
									<TableRow>
										<TableCell
											className="text-muted-foreground py-8 text-center"
											colSpan={5}
										>
											No open buckets right now.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between gap-2">
						<div>
							<CardTitle className="text-base">
								Pending Settlements ({pendingSettlements.length})
							</CardTitle>
							<CardDescription>
								Workers with unpaid Cash / Personal UPI / recovery dues.
							</CardDescription>
						</div>
						<Link href={`/warehouse/${warehouseId}/settlements` as Route}>
							<Button size="sm" type="button" variant="outline">
								Collect
							</Button>
						</Link>
					</CardHeader>
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Date</TableHead>
									<TableHead>Employee</TableHead>
									<TableHead className="text-right">Due</TableHead>
									<TableHead>Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{pendingSettlements.length > 0 ? (
									pendingSettlements.map((row) => (
										<TableRow key={row._id}>
											<TableCell>{row.settlementDate}</TableCell>
											<TableCell className="font-medium">
												{row.employeeName}
											</TableCell>
											<TableCell className="text-right font-medium">
												{formatPaiseToINR(row.shortageAmountPaise)}
											</TableCell>
											<TableCell>
												<Badge variant="secondary">{row.status}</Badge>
											</TableCell>
										</TableRow>
									))
								) : (
									<TableRow>
										<TableCell
											className="text-muted-foreground py-8 text-center"
											colSpan={4}
										>
											All settlements cleared for this warehouse.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			</div>

			{lowStockItems.length > 0 ? (
				<Card>
					<CardHeader className="flex flex-row items-center justify-between gap-2">
						<div>
							<CardTitle className="text-base">
								Low / Out-of-Stock Alert ({lowStockCount + outOfStockCount})
							</CardTitle>
							<CardDescription>
								{outOfStockCount} out of stock · {lowStockCount} low (≤ 10
								packs)
							</CardDescription>
						</div>
						<Link href={`/warehouse/${warehouseId}/stock` as Route}>
							<Button size="sm" type="button" variant="outline">
								View Stock
							</Button>
						</Link>
					</CardHeader>
					<CardContent>
						<div className="flex flex-wrap gap-2">
							{lowStockItems.map((item) => (
								<Badge
									key={item.productId}
									variant={item.qtyRemaining === 0 ? "destructive" : "outline"}
								>
									{item.productName}:{" "}
									{item.qtyRemaining === 0
										? "Out of stock"
										: `${item.qtyRemaining} ${item.packUnit} left`}
								</Badge>
							))}
						</div>
					</CardContent>
				</Card>
			) : null}
		</div>
	);
}
