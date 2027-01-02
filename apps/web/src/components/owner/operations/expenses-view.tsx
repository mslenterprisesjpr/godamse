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
import { Switch } from "@godamse/ui/components/switch";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@godamse/ui/components/table";
import {
	formatPaiseToINR,
	getTodayDateKey,
	rupeesToPaise,
} from "@godamse/utils";
import { PlusIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AuditMeta } from "@/components/common/audit-meta";
import type { DateRangeValue } from "@/components/common/date-range-bar";
import { DateRangeBar } from "@/components/common/date-range-bar";
import {
	useCreateExpense,
	useDeleteExpense,
	useExpenses,
	useRestoreExpense,
} from "@/hooks/use-operations";
import { useWarehouses } from "@/hooks/use-warehouses";
import { ApiClientError } from "@/lib/api";
import type { ExpenseRecord } from "@/services/operations.service";

const getErrorMessage = (error: unknown): string =>
	error instanceof ApiClientError ? error.message : "Something went wrong";

type ExpenseTableRowProps = {
	expense: ExpenseRecord;
	onDelete: (id: string) => Promise<void>;
	onRestore: (id: string) => Promise<void>;
};

function ExpenseTableRow({
	expense,
	onDelete,
	onRestore,
}: ExpenseTableRowProps) {
	const isDeleted = expense.isActive === false;
	return (
		<TableRow className={isDeleted ? "opacity-60" : undefined}>
			<TableCell>{expense.expenseDate}</TableCell>
			<TableCell>
				<div className="flex flex-wrap items-center gap-1.5 font-medium">
					<span>{expense.category}</span>
					{isDeleted ? (
						<Badge className="text-[10px]" variant="secondary">
							Deleted
						</Badge>
					) : null}
				</div>
				{isDeleted ? (
					<AuditMeta
						actionLabel="Deleted"
						timestamp={expense.deletedAt}
						userName={expense.deletedByName}
					/>
				) : (
					<AuditMeta
						timestamp={expense.updatedAt ?? expense.createdAt}
						userName={expense.updatedByName ?? expense.createdByName}
					/>
				)}
			</TableCell>
			<TableCell>
				<Badge variant="outline">
					{expense.warehouse ? expense.warehouse.code : "Org-wide"}
				</Badge>
			</TableCell>
			<TableCell>{expense.note || "—"}</TableCell>
			<TableCell className="text-right font-medium">
				{formatPaiseToINR(expense.amountPaise)}
			</TableCell>
			<TableCell className="text-right">
				{isDeleted ? (
					<Button
						onClick={() => onRestore(expense._id)}
						size="icon-sm"
						title="Restore expense"
						type="button"
						variant="ghost"
					>
						<RotateCcwIcon className="size-4" />
					</Button>
				) : (
					<Button
						onClick={() => onDelete(expense._id)}
						size="icon-sm"
						title="Delete expense"
						type="button"
						variant="ghost"
					>
						<Trash2Icon className="text-destructive size-4" />
					</Button>
				)}
			</TableCell>
		</TableRow>
	);
}

type ExpensesViewProps = {
	lockedWarehouseId?: string;
};

export default function ExpensesView({
	lockedWarehouseId,
}: ExpensesViewProps = {}) {
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const [includeInactive, setIncludeInactive] = useState(false);
	const [dateRange, setDateRange] = useState<DateRangeValue>({});
	const [filterWarehouseId, setFilterWarehouseId] = useState(
		lockedWarehouseId ?? "__all__"
	);
	const [warehouseId, setWarehouseId] = useState(
		lockedWarehouseId ?? "__org__"
	);
	const [category, setCategory] = useState("Transport / Freight");
	const [amountRupees, setAmountRupees] = useState("");
	const [expenseDate, setExpenseDate] = useState(getTodayDateKey());
	const [note, setNote] = useState("");

	const { data: warehousesData } = useWarehouses({ limit: 50 });
	const warehouses = warehousesData?.data ?? [];
	const warehouseMap = new Map(
		warehouses.map((wh) => [wh._id, `${wh.name} (${wh.code})`])
	);

	const effectiveFilterWarehouseId =
		lockedWarehouseId ??
		(filterWarehouseId === "__all__" ? undefined : filterWarehouseId);

	const { data, isPending } = useExpenses({
		warehouseId: effectiveFilterWarehouseId,
		fromDate: dateRange.fromDate,
		toDate: dateRange.toDate,
		includeInactive,
		limit: 50,
	});
	const createMutation = useCreateExpense();
	const deleteMutation = useDeleteExpense();
	const restoreMutation = useRestoreExpense();

	const expenses = data?.data ?? [];
	let activeTotalPaise = 0;
	for (const item of expenses) {
		if (item.isActive !== false) {
			activeTotalPaise += item.amountPaise;
		}
	}
	const filterWarehouseLabel =
		filterWarehouseId === "__all__"
			? "All Warehouses"
			: (warehouseMap.get(filterWarehouseId) ?? "All Warehouses");
	const selectedWarehouseLabel =
		warehouseId === "__org__"
			? "Org-wide Overhead"
			: (warehouseMap.get(warehouseId) ?? "Org-wide Overhead");

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const amount = Number(amountRupees);
		if (!(Number.isFinite(amount) && amount > 0)) {
			toast.error("Enter a valid expense amount");
			return;
		}
		try {
			await createMutation.mutateAsync({
				warehouseId:
					lockedWarehouseId ??
					(warehouseId === "__org__" ? undefined : warehouseId),
				category: category.trim(),
				amountPaise: rupeesToPaise(amount),
				expenseDate,
				note: note.trim() || undefined,
			});
			toast.success("Expense recorded");
			setAmountRupees("");
			setNote("");
			setIsDialogOpen(false);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleDelete = async (id: string) => {
		try {
			await deleteMutation.mutateAsync(id);
			toast.success("Expense deleted");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleRestore = async (id: string) => {
		try {
			await restoreMutation.mutateAsync(id);
			toast.success("Expense restored");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">Expenses</h1>
					<p className="text-muted-foreground text-sm">
						Freight (gaadi ka bhada), rent, fuel, and overhead. Excluded from
						FIFO unit cost and deducted from Net Profit.
					</p>
				</div>
				<Button onClick={() => setIsDialogOpen(true)} type="button">
					<PlusIcon className="mr-1.5 size-4" />
					Add Expense
				</Button>
			</div>

			<DateRangeBar onChange={setDateRange} value={dateRange} />

			<Card>
				<CardHeader>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div>
							<CardTitle className="text-base">Expense Ledger</CardTitle>
							<CardDescription>
								{data?.pagination.total ?? 0} total expense(s)
							</CardDescription>
						</div>
						<Badge className="text-sm" variant="secondary">
							Active Total: {formatPaiseToINR(activeTotalPaise)}
						</Badge>
					</div>
					<div className="flex flex-wrap items-center gap-3 pt-2">
						{lockedWarehouseId ? null : (
							<Select
								onValueChange={(value) =>
									setFilterWarehouseId(value ?? "__all__")
								}
								value={filterWarehouseId}
							>
								<SelectTrigger className="w-56">
									<SelectValue placeholder="All Warehouses">
										{filterWarehouseLabel}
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
						<div className="flex items-center gap-2">
							<Switch
								checked={includeInactive}
								id="exp-inactive"
								onCheckedChange={setIncludeInactive}
							/>
							<Label htmlFor="exp-inactive">Show deleted</Label>
						</div>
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
									<TableHead>Category</TableHead>
									<TableHead>Scope</TableHead>
									<TableHead>Note</TableHead>
									<TableHead className="text-right">Amount</TableHead>
									<TableHead className="text-right">Action</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{expenses.length > 0 ? (
									expenses.map((expense) => (
										<ExpenseTableRow
											expense={expense}
											key={expense._id}
											onDelete={handleDelete}
											onRestore={handleRestore}
										/>
									))
								) : (
									<TableRow>
										<TableCell
											className="text-muted-foreground py-8 text-center"
											colSpan={6}
										>
											No expenses recorded yet.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog onOpenChange={setIsDialogOpen} open={isDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Record Expense</DialogTitle>
						<DialogDescription>
							Track freight or operating costs without altering FIFO stock cost.
						</DialogDescription>
					</DialogHeader>
					<form className="space-y-4" onSubmit={handleSubmit}>
						{lockedWarehouseId ? null : (
							<div className="space-y-1.5">
								<Label htmlFor="exp-scope">Scope / Warehouse</Label>
								<Select
									onValueChange={(value) => setWarehouseId(value ?? "__org__")}
									value={warehouseId}
								>
									<SelectTrigger className="w-full" id="exp-scope">
										<SelectValue placeholder="Org-wide Overhead">
											{selectedWarehouseLabel}
										</SelectValue>
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="__org__">Org-wide Overhead</SelectItem>
										{warehouses.map((wh) => (
											<SelectItem key={wh._id} value={wh._id}>
												{wh.name} ({wh.code})
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						)}
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="space-y-1.5">
								<Label htmlFor="exp-cat">Category</Label>
								<Input
									id="exp-cat"
									onChange={(e) => setCategory(e.target.value)}
									required
									value={category}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="exp-amt">Amount (₹)</Label>
								<Input
									id="exp-amt"
									min="0.01"
									onChange={(e) => setAmountRupees(e.target.value)}
									required
									step="0.01"
									type="number"
									value={amountRupees}
								/>
							</div>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="exp-date">Date</Label>
							<Input
								id="exp-date"
								max={getTodayDateKey()}
								onChange={(e) => setExpenseDate(e.target.value)}
								required
								type="date"
								value={expenseDate}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="exp-note">Note (optional)</Label>
							<Input
								id="exp-note"
								onChange={(e) => setNote(e.target.value)}
								placeholder="Details..."
								value={note}
							/>
						</div>
						<DialogFooter>
							<Button
								onClick={() => setIsDialogOpen(false)}
								type="button"
								variant="outline"
							>
								Cancel
							</Button>
							<Button disabled={createMutation.isPending} type="submit">
								{createMutation.isPending ? "Saving..." : "Save Expense"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
