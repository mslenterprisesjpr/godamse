"use client";

import { Button } from "@godamse/ui/components/button";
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
import { getTodayDateKey, rupeesToPaise } from "@godamse/utils";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useCustomers } from "@/hooks/use-customers";
import { useWarehouseStaff } from "@/hooks/use-employees";
import { useCreatePreOrder } from "@/hooks/use-pre-orders";
import { useProducts } from "@/hooks/use-products";
import { ApiClientError } from "@/lib/api";
import type { WarehouseRecord } from "@/services/warehouse.service";

type PreOrderLineDraft = {
	id: string;
	priceRupees: string;
	productId: string;
	qty: string;
};

const makeId = (): string => crypto.randomUUID();

type PreOrderDialogProps = {
	defaultCustomerId?: string;
	defaultWarehouseId?: string;
	lockedWarehouseId?: string;
	onOpenChange: (open: boolean) => void;
	open: boolean;
	showDriverSelect?: boolean;
	warehouses: WarehouseRecord[];
};

const parsePreOrderLines = (lines: PreOrderLineDraft[]) => {
	const items: Array<{
		expectedPricePaise?: number;
		productId: string;
		qtyOrdered: number;
	}> = [];
	for (const line of lines) {
		const qty = Number(line.qty);
		if (!(line.productId && Number.isInteger(qty) && qty > 0)) {
			return null;
		}
		const trimmedPrice = line.priceRupees.trim();
		const parsedPrice = Number(trimmedPrice);
		const expectedPricePaise =
			trimmedPrice !== "" && Number.isFinite(parsedPrice) && parsedPrice >= 0
				? rupeesToPaise(parsedPrice)
				: undefined;
		items.push({
			productId: line.productId,
			qtyOrdered: qty,
			expectedPricePaise,
		});
	}
	return items;
};

export function PreOrderDialog({
	defaultCustomerId,
	defaultWarehouseId,
	lockedWarehouseId,
	onOpenChange,
	open,
	showDriverSelect = true,
	warehouses,
}: PreOrderDialogProps) {
	const [warehouseId, setWarehouseId] = useState(
		lockedWarehouseId ?? defaultWarehouseId ?? warehouses[0]?._id ?? ""
	);
	const [customerId, setCustomerId] = useState(defaultCustomerId ?? "");
	const [deliveryDate, setDeliveryDate] = useState(getTodayDateKey());
	const [driverId, setDriverId] = useState("__unassigned__");
	const [note, setNote] = useState("");
	const [lines, setLines] = useState<PreOrderLineDraft[]>([
		{ id: makeId(), productId: "", qty: "1", priceRupees: "" },
	]);

	const resolvedWarehouseId =
		lockedWarehouseId || warehouseId || warehouses[0]?._id || "";

	const { data: customersData } = useCustomers({ limit: 100 }, open);
	const { data: productsData } = useProducts({ limit: 100 }, open);
	const { data: staffData } = useWarehouseStaff(
		resolvedWarehouseId,
		"active",
		open && showDriverSelect && Boolean(resolvedWarehouseId)
	);
	const createMutation = useCreatePreOrder();

	const customers = customersData?.data ?? [];
	const products = productsData?.data ?? [];
	const activeStaff = staffData?.data ?? [];

	const warehouseMap = new Map(
		warehouses.map((wh) => [wh._id, `${wh.name} (${wh.code})`])
	);
	const customerMap = new Map(
		customers.map((cust) => [cust._id, `${cust.shopName} (${cust.name})`])
	);
	const productMap = new Map(
		products.map((prod) => [prod._id, `${prod.name} (${prod.packUnit})`])
	);
	const staffMap = new Map(
		activeStaff.map((staff) => [
			staff.employeeId,
			staff.employee?.name ?? staff.employeeId,
		])
	);

	const resetAndClose = () => {
		setCustomerId("");
		setDeliveryDate(getTodayDateKey());
		setDriverId("__unassigned__");
		setNote("");
		setLines([{ id: makeId(), productId: "", qty: "1", priceRupees: "" }]);
		onOpenChange(false);
	};

	const handleProductChange = (lineId: string, productId: string) => {
		const product = products.find((prod) => prod._id === productId);
		const defaultPrice =
			product?.defaultSellingPricePaise !== undefined &&
			product?.defaultSellingPricePaise !== null
				? String(product.defaultSellingPricePaise / 100)
				: "";
		setLines((prev) =>
			prev.map((line) =>
				line.id === lineId
					? { ...line, productId, priceRupees: defaultPrice }
					: line
			)
		);
	};

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!(resolvedWarehouseId && customerId)) {
			toast.error("Select both warehouse and shop");
			return;
		}
		const items = parsePreOrderLines(lines);
		if (!items) {
			toast.error("Select a product and valid whole qty > 0 for every line");
			return;
		}

		try {
			const res = await createMutation.mutateAsync({
				warehouseId: resolvedWarehouseId,
				customerId,
				expectedDeliveryDate: deliveryDate,
				assignedDeliveryEmployeeId:
					showDriverSelect && driverId !== "__unassigned__" ? driverId : null,
				items,
				note: note.trim() || undefined,
				clientRequestId: makeId(),
			});
			toast.success(`Pre-order ${res.data.orderNo} booked`);
			resetAndClose();
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not book pre-order"
			);
		}
	};

	return (
		<Dialog
			onOpenChange={(nextOpen) => {
				if (!nextOpen) {
					resetAndClose();
					return;
				}
				onOpenChange(true);
			}}
			open={open}
		>
			<DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Book Pre-Order</DialogTitle>
					<DialogDescription>
						No stock deduction or GST bill yet. Delivery driver can be assigned
						later and converted to final bill at delivery.
					</DialogDescription>
				</DialogHeader>
				<form className="space-y-4" onSubmit={handleSubmit}>
					<div className="grid gap-4 sm:grid-cols-2">
						{lockedWarehouseId ? null : (
							<div className="space-y-1.5">
								<Label htmlFor="po-wh">Warehouse</Label>
								<Select
									onValueChange={(value) => {
										setWarehouseId(value ?? "");
										setDriverId("__unassigned__");
									}}
									value={resolvedWarehouseId}
								>
									<SelectTrigger className="w-full" id="po-wh">
										<SelectValue placeholder="Select warehouse">
											{warehouseMap.get(resolvedWarehouseId) ??
												"Select warehouse"}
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
							</div>
						)}
						<div className="space-y-1.5">
							<Label htmlFor="po-date">Expected Delivery Date</Label>
							<Input
								id="po-date"
								onChange={(e) => setDeliveryDate(e.target.value)}
								required
								type="date"
								value={deliveryDate}
							/>
						</div>
					</div>

					<div className="grid gap-4 sm:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="po-cust">Customer / Shop</Label>
							<Select
								onValueChange={(value) => setCustomerId(value ?? "")}
								value={customerId}
							>
								<SelectTrigger className="w-full" id="po-cust">
									<SelectValue placeholder="Select shop">
										{customerId
											? (customerMap.get(customerId) ?? "Select shop")
											: "Select shop"}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									{customers.map((cust) => (
										<SelectItem key={cust._id} value={cust._id}>
											{cust.shopName} ({cust.name})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						{showDriverSelect ? (
							<div className="space-y-1.5">
								<Label htmlFor="po-driver">Delivery Worker (optional)</Label>
								<Select
									onValueChange={(value) =>
										setDriverId(value ?? "__unassigned__")
									}
									value={driverId}
								>
									<SelectTrigger className="w-full" id="po-driver">
										<SelectValue placeholder="Assign later">
											{driverId === "__unassigned__"
												? "Assign later"
												: (staffMap.get(driverId) ?? "Assign later")}
										</SelectValue>
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="__unassigned__">Assign later</SelectItem>
										{activeStaff.map((staff) => (
											<SelectItem
												key={staff.employeeId}
												value={staff.employeeId}
											>
												{staff.employee?.name ?? staff.employeeId}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						) : null}
					</div>

					<div className="space-y-2">
						<div className="flex items-center justify-between">
							<p className="text-sm font-medium">Products</p>
							<Button
								onClick={() =>
									setLines((prev) => [
										...prev,
										{ id: makeId(), productId: "", qty: "1", priceRupees: "" },
									])
								}
								size="sm"
								type="button"
								variant="outline"
							>
								<PlusIcon className="mr-1 size-3.5" />
								Add Product
							</Button>
						</div>
						{lines.map((line) => (
							<div
								className="grid gap-2 rounded-lg border p-2.5 sm:grid-cols-[1fr_90px_120px_auto]"
								key={line.id}
							>
								<Select
									onValueChange={(value) =>
										handleProductChange(line.id, value ?? "")
									}
									value={line.productId}
								>
									<SelectTrigger className="w-full">
										<SelectValue placeholder="Select product">
											{line.productId
												? (productMap.get(line.productId) ?? "Select product")
												: "Select product"}
										</SelectValue>
									</SelectTrigger>
									<SelectContent>
										{products.map((prod) => (
											<SelectItem key={prod._id} value={prod._id}>
												{prod.name} ({prod.packUnit})
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<Input
									min="1"
									onChange={(e) =>
										setLines((prev) =>
											prev.map((row) =>
												row.id === line.id
													? { ...row, qty: e.target.value }
													: row
											)
										)
									}
									placeholder="Qty"
									type="number"
									value={line.qty}
								/>
								<Input
									min="0"
									onChange={(e) =>
										setLines((prev) =>
											prev.map((row) =>
												row.id === line.id
													? { ...row, priceRupees: e.target.value }
													: row
											)
										)
									}
									placeholder="Rate ₹ (opt)"
									step="0.01"
									type="number"
									value={line.priceRupees}
								/>
								<Button
									disabled={lines.length === 1}
									onClick={() =>
										setLines((prev) => prev.filter((row) => row.id !== line.id))
									}
									size="icon-sm"
									type="button"
									variant="ghost"
								>
									<Trash2Icon className="size-4" />
								</Button>
							</div>
						))}
					</div>

					<div className="space-y-1.5">
						<Label htmlFor="po-note">Note (optional)</Label>
						<Input
							id="po-note"
							onChange={(e) => setNote(e.target.value)}
							placeholder="Morning slot, call before arrival..."
							value={note}
						/>
					</div>

					<DialogFooter>
						<Button onClick={resetAndClose} type="button" variant="outline">
							Cancel
						</Button>
						<Button disabled={createMutation.isPending} type="submit">
							{createMutation.isPending ? "Booking..." : "Book Pre-Order"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
