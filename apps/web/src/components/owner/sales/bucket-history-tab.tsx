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
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@godamse/ui/components/sheet";
import { Skeleton } from "@godamse/ui/components/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@godamse/ui/components/table";
import { formatPackQuantity } from "@godamse/utils";
import { EyeIcon } from "lucide-react";
import { useState } from "react";
import { AuditMeta } from "@/components/common/audit-meta";
import type { DateRangeValue } from "@/components/common/date-range-bar";
import { useBuckets } from "@/hooks/use-sales";
import type {
	BucketStatus,
	EmployeeBucketRecord,
} from "@/services/sales.service";

const BUCKET_STATUS_LABELS: Record<string, string> = {
	__all__: "All Buckets",
	OPEN: "Open",
	CLOSED: "Closed",
};

const formatDateTime = (value?: string | null): string => {
	if (!value) {
		return "—";
	}
	return new Date(value).toLocaleString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
};

const sumBucketTotals = (bucket: EmployeeBucketRecord) =>
	bucket.productSummary.reduce(
		(acc, item) => ({
			dispatched: acc.dispatched + item.qtyDispatched,
			sold: acc.sold + item.qtySold,
			returned: acc.returned + item.qtyReturned,
			loss: acc.loss + item.qtyDamaged + item.qtyShort,
		}),
		{ dispatched: 0, sold: 0, returned: 0, loss: 0 }
	);

type BucketHistoryTabProps = {
	dateRange: DateRangeValue;
	employeeId?: string;
	warehouseId?: string;
};

export function BucketHistoryTab({
	dateRange,
	employeeId,
	warehouseId,
}: BucketHistoryTabProps) {
	const [statusFilter, setStatusFilter] = useState("__all__");
	const [selectedBucket, setSelectedBucket] =
		useState<EmployeeBucketRecord | null>(null);

	const { data, isPending } = useBuckets({
		warehouseId,
		employeeId,
		status:
			statusFilter === "__all__" ? undefined : (statusFilter as BucketStatus),
		fromDate: dateRange.fromDate,
		toDate: dateRange.toDate,
		limit: 50,
	});
	const buckets = data?.data ?? [];

	return (
		<>
			<Card>
				<CardHeader>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<CardTitle className="text-base">Bucket History</CardTitle>
							<CardDescription>
								All dispatched buckets (open and closed) with stock breakdown.
							</CardDescription>
						</div>
						<Select
							onValueChange={(value) => setStatusFilter(value ?? "__all__")}
							value={statusFilter}
						>
							<SelectTrigger className="w-40">
								<SelectValue placeholder="All Buckets">
									{BUCKET_STATUS_LABELS[statusFilter] ?? "All Buckets"}
								</SelectValue>
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="__all__">All Buckets</SelectItem>
								<SelectItem value="OPEN">Open</SelectItem>
								<SelectItem value="CLOSED">Closed</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardHeader>
				<CardContent>
					{isPending ? (
						<Skeleton className="h-40 w-full" />
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Date</TableHead>
									<TableHead>Worker</TableHead>
									<TableHead>Warehouse</TableHead>
									<TableHead className="text-right">D / S / R / L</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Details</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{buckets.length > 0 ? (
									buckets.map((bucket) => {
										const totals = sumBucketTotals(bucket);
										return (
											<TableRow key={bucket._id}>
												<TableCell>
													<div className="font-medium">{bucket.bucketDate}</div>
													<AuditMeta
														timestamp={bucket.closedAt ?? bucket.dispatchedAt}
														userName={
															bucket.updatedByName ?? bucket.createdByName
														}
													/>
												</TableCell>
												<TableCell className="font-medium">
													{bucket.employeeName}
												</TableCell>
												<TableCell>
													{bucket.warehouse?.code ?? bucket.warehouseId}
												</TableCell>
												<TableCell className="text-right text-xs">
													{totals.dispatched} / {totals.sold} /{" "}
													{totals.returned} / {totals.loss}
												</TableCell>
												<TableCell>
													<Badge
														variant={
															bucket.status === "OPEN" ? "default" : "secondary"
														}
													>
														{bucket.status}
													</Badge>
												</TableCell>
												<TableCell className="text-right">
													<Button
														onClick={() => setSelectedBucket(bucket)}
														size="icon-sm"
														title="View bucket details"
														type="button"
														variant="ghost"
													>
														<EyeIcon className="size-4" />
													</Button>
												</TableCell>
											</TableRow>
										);
									})
								) : (
									<TableRow>
										<TableCell
											className="text-muted-foreground py-8 text-center"
											colSpan={6}
										>
											No buckets found for the selected filters.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Sheet
				onOpenChange={(open) => {
					if (!open) {
						setSelectedBucket(null);
					}
				}}
				open={Boolean(selectedBucket)}
			>
				<SheetContent className="overflow-y-auto sm:max-w-lg">
					<SheetHeader>
						<SheetTitle>
							{selectedBucket?.employeeName ?? "Bucket"} —{" "}
							{selectedBucket?.bucketDate}
						</SheetTitle>
						<SheetDescription>
							{selectedBucket?.warehouse?.name ?? selectedBucket?.warehouseId} ·{" "}
							{selectedBucket?.status}
						</SheetDescription>
					</SheetHeader>
					{selectedBucket ? (
						<div className="space-y-4 p-4 text-sm">
							<Card>
								<CardContent className="grid grid-cols-2 gap-3 pt-4 text-xs">
									<div>
										<p className="text-muted-foreground">Dispatched At</p>
										<p className="font-medium">
											{formatDateTime(selectedBucket.dispatchedAt)}
										</p>
										{selectedBucket.createdByName ? (
											<p className="text-muted-foreground">
												by {selectedBucket.createdByName}
											</p>
										) : null}
									</div>
									<div>
										<p className="text-muted-foreground">Closed At</p>
										<p className="font-medium">
											{formatDateTime(selectedBucket.closedAt)}
										</p>
										{selectedBucket.closedAt && selectedBucket.updatedByName ? (
											<p className="text-muted-foreground">
												by {selectedBucket.updatedByName}
											</p>
										) : null}
									</div>
									{selectedBucket.note ? (
										<div className="col-span-2">
											<p className="text-muted-foreground">Note</p>
											<p>{selectedBucket.note}</p>
										</div>
									) : null}
								</CardContent>
							</Card>

							<Card>
								<CardHeader className="pb-2">
									<CardTitle className="text-sm">Product Breakdown</CardTitle>
								</CardHeader>
								<CardContent className="space-y-2">
									{selectedBucket.productSummary.map((item) => (
										<div
											className="space-y-1 border-b pb-2 text-xs last:border-0 last:pb-0"
											key={item.productId}
										>
											<div className="flex items-center justify-between text-sm font-medium">
												<span>{item.productName}</span>
												<span>
													{formatPackQuantity(
														item.qtyDispatched,
														item.packUnit,
														item.subUnit,
														item.unitsPerPack
													)}
												</span>
											</div>
											<div className="text-muted-foreground flex flex-wrap gap-3">
												<span>Sold: {item.qtySold}</span>
												<span>Returned: {item.qtyReturned}</span>
												<span>Damaged: {item.qtyDamaged}</span>
												<span>Short: {item.qtyShort}</span>
												{selectedBucket.status === "OPEN" ? (
													<span>Remaining: {item.qtyRemaining}</span>
												) : null}
											</div>
										</div>
									))}
								</CardContent>
							</Card>
						</div>
					) : null}
				</SheetContent>
			</Sheet>
		</>
	);
}
