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
import { fromGeoPoint } from "@godamse/utils";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LocationCaptureField } from "@/components/common/location-capture-field";
import { useUpdateEmployee } from "@/hooks/use-employees";
import { ApiClientError } from "@/lib/api";
import type { EmployeeRecord } from "@/services/employee.service";
import type { LocationInputPayload } from "@/services/warehouse.service";

const ZONE_RADIUS_OPTIONS = [1, 3, 5, 7, 10, 15, 25, 50, 100] as const;

type EmployeeZoneDialogProps = {
	employee: EmployeeRecord | null;
	onClose: () => void;
};

export function EmployeeZoneDialog({
	employee,
	onClose,
}: EmployeeZoneDialogProps) {
	const [label, setLabel] = useState("");
	const [radiusKm, setRadiusKm] = useState("7");
	const [location, setLocation] = useState<LocationInputPayload | null>(null);
	const updateMutation = useUpdateEmployee();

	useEffect(() => {
		if (!employee) {
			return;
		}
		const coords = fromGeoPoint(employee.assignedZone?.center);
		setLabel(employee.assignedZone?.label ?? "");
		setRadiusKm(String(employee.assignedZone?.radiusKm ?? 7));
		setLocation(coords ? { lat: coords.lat, lng: coords.lng } : null);
	}, [employee]);

	const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!employee) {
			return;
		}
		if (!location) {
			toast.error("Set a center location using GPS, Map Pin, or Maps link.");
			return;
		}
		try {
			await updateMutation.mutateAsync({
				id: employee._id,
				payload: {
					assignedZone: {
						label: label.trim() || undefined,
						lat: location.lat,
						lng: location.lng,
						radiusKm: Number(radiusKm),
					},
				},
			});
			toast.success(`Area zone updated for ${employee.name} (${radiusKm} km)`);
			onClose();
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not save area zone"
			);
		}
	};

	const handleClear = async () => {
		if (!employee) {
			return;
		}
		try {
			await updateMutation.mutateAsync({
				id: employee._id,
				payload: { assignedZone: null },
			});
			toast.success(`Area zone cleared for ${employee.name}`);
			onClose();
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not clear area zone"
			);
		}
	};

	return (
		<Dialog
			onOpenChange={(open) => {
				if (!open) {
					onClose();
				}
			}}
			open={Boolean(employee)}
		>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Set Area Zone — {employee?.name}</DialogTitle>
					<DialogDescription>
						Give this worker a center point and radius. They automatically see
						all shops inside this area — change it anytime on the next day.
					</DialogDescription>
				</DialogHeader>
				<form className="space-y-4" onSubmit={handleSave}>
					<div className="grid gap-4 sm:grid-cols-2">
						<div className="space-y-2">
							<Label htmlFor="zone-label">Area Name (optional)</Label>
							<Input
								id="zone-label"
								onChange={(e) => setLabel(e.target.value)}
								placeholder="e.g. Malviya Nagar"
								value={label}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="zone-radius">Radius (km)</Label>
							<Select
								onValueChange={(value) => {
									if (value) {
										setRadiusKm(value);
									}
								}}
								value={radiusKm}
							>
								<SelectTrigger className="w-full" id="zone-radius">
									<SelectValue placeholder="Radius">{radiusKm} km</SelectValue>
								</SelectTrigger>
								<SelectContent>
									{ZONE_RADIUS_OPTIONS.map((km) => (
										<SelectItem key={km} value={String(km)}>
											{km} km
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<LocationCaptureField
						idPrefix="emp-zone"
						label="Center Point Location"
						onChange={setLocation}
						value={location}
					/>

					<DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
						{employee?.assignedZone ? (
							<Button
								disabled={updateMutation.isPending}
								onClick={handleClear}
								type="button"
								variant="ghost"
							>
								Clear Zone
							</Button>
						) : (
							<span />
						)}
						<div className="flex gap-2">
							<Button onClick={onClose} type="button" variant="outline">
								Cancel
							</Button>
							<Button disabled={updateMutation.isPending} type="submit">
								{updateMutation.isPending ? "Saving..." : "Save Area Zone"}
							</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
