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
	fromGeoPoint,
	isValidIndianPhone,
	normalizeIndianPhone,
} from "@godamse/utils";
import { useState } from "react";
import { toast } from "sonner";
import { LocationCaptureField } from "@/components/common/location-capture-field";
import { useCreateCustomer, useUpdateCustomer } from "@/hooks/use-customers";
import { ApiClientError } from "@/lib/api";
import type { CustomerRecord } from "@/services/customer.service";
import type { LocationInputPayload } from "@/services/warehouse.service";

type EmployeeShopDialogProps = {
	defaultEmployeeId?: string;
	defaultWarehouseId?: string;
	editing?: CustomerRecord | null;
	onCreated?: (customer: CustomerRecord) => void;
	onOpenChange: (open: boolean) => void;
	open: boolean;
};

const toInitialLocation = (
	editing?: CustomerRecord | null
): LocationInputPayload | null => {
	const coords = fromGeoPoint(editing?.location);
	if (!coords) {
		return null;
	}
	return {
		lat: coords.lat,
		lng: coords.lng,
		accuracyMeters: editing?.locationAccuracyMeters ?? undefined,
		source: editing?.locationSource ?? "MAP_PIN",
	};
};

export function EmployeeShopDialog({
	defaultEmployeeId,
	defaultWarehouseId,
	editing,
	onCreated,
	onOpenChange,
	open,
}: EmployeeShopDialogProps) {
	const [shopName, setShopName] = useState(editing?.shopName ?? "");
	const [name, setName] = useState(editing?.name ?? "");
	const [phone, setPhone] = useState(editing?.phone ?? "");
	const [address, setAddress] = useState(editing?.address ?? "");
	const [gstin, setGstin] = useState(editing?.gstin ?? "");
	const [location, setLocation] = useState<LocationInputPayload | null>(
		toInitialLocation(editing)
	);

	const createMutation = useCreateCustomer();
	const updateMutation = useUpdateCustomer();
	const isSaving = createMutation.isPending || updateMutation.isPending;
	let submitLabel = "Add Shop";
	if (isSaving) {
		submitLabel = "Saving...";
	} else if (editing) {
		submitLabel = "Save Changes";
	}

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const normalizedPhone = normalizeIndianPhone(phone);
		if (!isValidIndianPhone(normalizedPhone)) {
			toast.error("Enter a valid 10-digit Indian mobile number");
			return;
		}
		if (!(shopName.trim() && name.trim())) {
			toast.error("Shop name and contact name are required");
			return;
		}

		try {
			if (editing) {
				await updateMutation.mutateAsync({
					id: editing._id,
					payload: {
						shopName: shopName.trim(),
						name: name.trim(),
						phone: normalizedPhone,
						address: address.trim() || undefined,
						gstin: gstin.trim().toUpperCase() || undefined,
						location: location ?? null,
					},
				});
				toast.success("Shop details & GPS updated");
				onOpenChange(false);
				return;
			}

			const response = await createMutation.mutateAsync({
				shopName: shopName.trim(),
				name: name.trim(),
				phone: normalizedPhone,
				address: address.trim() || undefined,
				gstin: gstin.trim().toUpperCase() || undefined,
				location: location ?? undefined,
				warehouseId: defaultWarehouseId || undefined,
				assignedEmployeeId: defaultEmployeeId || undefined,
			});
			toast.success("New shop added");
			onCreated?.(response.data);
			onOpenChange(false);
		} catch (error) {
			toast.error(
				error instanceof ApiClientError ? error.message : "Could not save shop"
			);
		}
	};

	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>
						{editing ? "Update Shop & GPS" : "Add New Shop"}
					</DialogTitle>
					<DialogDescription>
						{editing
							? "Update contact info or capture exact shop GPS location."
							: "Register a shop from the field with unique mobile number and GPS pin."}
					</DialogDescription>
				</DialogHeader>
				<form className="space-y-3" onSubmit={handleSubmit}>
					<div className="grid gap-3 sm:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="emp-shop-name">Shop Name</Label>
							<Input
								id="emp-shop-name"
								onChange={(e) => setShopName(e.target.value)}
								placeholder="Sharma Cold Drinks"
								required
								value={shopName}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="emp-shop-owner">Owner / Contact Name</Label>
							<Input
								id="emp-shop-owner"
								onChange={(e) => setName(e.target.value)}
								placeholder="Mohan Sharma"
								required
								value={name}
							/>
						</div>
					</div>
					<div className="grid gap-3 sm:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="emp-shop-phone">Mobile Number</Label>
							<Input
								id="emp-shop-phone"
								inputMode="tel"
								onChange={(e) => setPhone(e.target.value)}
								placeholder="9876543210"
								required
								value={phone}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="emp-shop-gstin">GSTIN (optional)</Label>
							<Input
								id="emp-shop-gstin"
								onChange={(e) => setGstin(e.target.value.toUpperCase())}
								placeholder="08ABCDE1234F1Z5"
								value={gstin}
							/>
						</div>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="emp-shop-address">Address (optional)</Label>
						<Input
							id="emp-shop-address"
							onChange={(e) => setAddress(e.target.value)}
							placeholder="Station Road, Jaipur"
							value={address}
						/>
					</div>
					<LocationCaptureField
						idPrefix="emp-shop-loc"
						label="Shop GPS Location (optional)"
						onChange={setLocation}
						value={location}
					/>
					<DialogFooter>
						<Button
							onClick={() => onOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</Button>
						<Button disabled={isSaving} type="submit">
							{submitLabel}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
