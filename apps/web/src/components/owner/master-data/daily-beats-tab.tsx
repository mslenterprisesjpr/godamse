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
import { formatPaiseToINR, getTodayDateKey } from "@godamse/utils";
import { NavigationIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useDeleteShopVisit, useShopVisits } from "@/hooks/use-visits";
import { ApiClientError } from "@/lib/api";
import type { ShopVisitStatus } from "@/services/visit.service";
import type { WarehouseRecord } from "@/services/warehouse.service";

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

type DailyBeatsTabProps = {
	lockedWarehouseId?: string;
	warehouses: WarehouseRecord[];
};

const getWarehouseFilterLabel = (
	warehouseFilter: string,
	warehouses: WarehouseRecord[]
): string => {
	if (warehouseFilter === "__all__") {
		return "All Warehouses";
	}
	const found = warehouses.find((wh) => wh._id === warehouseFilter);
	return found ? `${found.name} (${found.code})` : "All Warehouses";
};

export function DailyBeatsTab({
	lockedWarehouseId,
	warehouses,
}: DailyBeatsTabProps) {
	const [visitDate, setVisitDate] = useState(getTodayDateKey());
	const [warehouseFilter, setWarehouseFilter] = useState(
		lockedWarehouseId ?? "__all__"
	);
	const [statusFilter, setStatusFilter] = useState("__all__");

	const effectiveWarehouseId =
		lockedWarehouseId ??
		(warehouseFilter === "__all__" ? undefined : warehouseFilter);

	const { data, isPending } = useShopVisits({
		warehouseId: effectiveWarehouseId,
		visitDate,
		status:
			statusFilter === "__all__"
				? undefined
				: (statusFilter as ShopVisitStatus),
		limit: 100,
	});
	const deleteMutation = useDeleteShopVisit();

	const payload = data?.data;
	const visits = payload?.items ?? [];
	const summary = payload?.summary ?? {
		PENDING: 0,
		ORDER_TAKEN: 0,
		NO_ORDER: 0,
		CLOSED: 0,
	};

	const warehouseLabel = getWarehouseFilterLabel(warehouseFilter, warehouses);
	const statusLabel =
		statusFilter === "__all__"
			? "All Statuses"
			: VISIT_STATUS_LABELS[statusFilter as ShopVisitStatus];

	const handleDelete = async (id: string) => {
		try {
			await deleteMutation.mutateAsync(id);
			toast.success("Visit removed from beat");
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not remove visit"
			);
		}
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base">Daily Beats &amp; Visits</CardTitle>
				<CardDescription>
					Track assigned shop visits per day. Each shop can only be locked to
					one worker per day (zero overlap).
				</CardDescription>
				<div className="flex flex-wrap items-center gap-2 pt-2">
					<Input
						className="w-40"
						onChange={(e) => setVisitDate(e.target.value)}
						type="date"
						value={visitDate}
					/>
					{lockedWarehouseId ? null : (
						<Select
							onValueChange={(value) => setWarehouseFilter(value ?? "__all__")}
							value={warehouseFilter}
						>
							<SelectTrigger className="w-56">
								<SelectValue placeholder="All Warehouses">
									{warehouseLabel}
								</SelectValue>
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="__all__">All Warehouses</SelectItem>
								{warehouses.map((wh) => (
									<SelectItem key={wh._id} value={wh._id}>
										{wh.name} ({wh.code})
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
					<Select
						onValueChange={(value) => setStatusFilter(value ?? "__all__")}
						value={statusFilter}
					>
						<SelectTrigger className="w-40">
							<SelectValue placeholder="All Statuses">
								{statusLabel}
							</SelectValue>
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="__all__">All Statuses</SelectItem>
							<SelectItem value="PENDING">Pending</SelectItem>
							<SelectItem value="ORDER_TAKEN">Order Taken</SelectItem>
							<SelectItem value="NO_ORDER">No Order</SelectItem>
							<SelectItem value="CLOSED">Closed</SelectItem>
						</SelectContent>
					</Select>
				</div>
				<div className="flex flex-wrap gap-2 pt-2">
					<Badge variant="secondary">Pending: {summary.PENDING}</Badge>
					<Badge variant="default">Order Taken: {summary.ORDER_TAKEN}</Badge>
					<Badge variant="outline">No Order: {summary.NO_ORDER}</Badge>
					<Badge variant="outline">Closed: {summary.CLOSED}</Badge>
				</div>
			</CardHeader>
			<CardContent>
				{isPending ? (
					<Skeleton className="h-40 w-full" />
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Shop</TableHead>
								<TableHead>Worker</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Note</TableHead>
								<TableHead className="text-right">Udhar Due</TableHead>
								<TableHead className="text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{visits.length > 0 ? (
								visits.map((visit) => (
									<TableRow key={visit._id}>
										<TableCell>
											<div className="font-medium">
												{visit.customer?.shopName ?? visit.customerId}
											</div>
											<div className="text-muted-foreground text-xs">
												{visit.customer?.phone || "—"}
												{visit.customer?.address
													? ` · ${visit.customer.address}`
													: ""}
											</div>
										</TableCell>
										<TableCell>{visit.employeeName}</TableCell>
										<TableCell>
											<Badge variant={VISIT_STATUS_VARIANTS[visit.status]}>
												{VISIT_STATUS_LABELS[visit.status]}
											</Badge>
										</TableCell>
										<TableCell className="text-muted-foreground text-xs">
											{visit.note || "—"}
										</TableCell>
										<TableCell className="text-right font-medium">
											{formatPaiseToINR(visit.balancePaise)}
										</TableCell>
										<TableCell className="space-x-1 text-right">
											{visit.customer?.directionsUrl ? (
												<a
													href={visit.customer.directionsUrl}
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
												onClick={() => handleDelete(visit._id)}
												size="icon-sm"
												title="Remove from beat"
												type="button"
												variant="ghost"
											>
												<Trash2Icon className="size-4" />
											</Button>
										</TableCell>
									</TableRow>
								))
							) : (
								<TableRow>
									<TableCell
										className="text-muted-foreground py-8 text-center"
										colSpan={6}
									>
										No beat visits assigned for {visitDate}. Select shops from
										the Nearby Shops tab to assign a worker&apos;s daily beat.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				)}
			</CardContent>
		</Card>
	);
}
