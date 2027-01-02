"use client";

import { Badge } from "@godamse/ui/components/badge";
import { Button } from "@godamse/ui/components/button";
import { Input } from "@godamse/ui/components/input";
import { Label } from "@godamse/ui/components/label";
import {
	buildGoogleMapsDirectionsUrl,
	extractLatLngFromText,
} from "@godamse/utils";
import {
	CrosshairIcon,
	ExternalLinkIcon,
	LinkIcon,
	MapIcon,
	MapPinIcon,
	Trash2Icon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { toast } from "sonner";
import { useParseLocationLink } from "@/hooks/use-customers";
import { ApiClientError } from "@/lib/api";
import type { LocationInputPayload } from "@/services/warehouse.service";

const LocationMapPicker = dynamic(
	() =>
		import("@/components/common/location-map-picker").then(
			(mod) => mod.LocationMapPicker
		),
	{
		ssr: false,
		loading: () => (
			<div className="text-muted-foreground flex h-56 items-center justify-center rounded-md border text-xs">
				Loading map...
			</div>
		),
	}
);

const GOOD_GPS_ACCURACY_METERS = 30;

type LocationCaptureFieldProps = {
	compact?: boolean;
	idPrefix: string;
	label?: string;
	onChange: (next: LocationInputPayload | null) => void;
	value: LocationInputPayload | null;
};

const getGeolocationErrorMessage = (
	error: GeolocationPositionError
): string => {
	if (error.code === error.PERMISSION_DENIED) {
		return "Location permission denied. Allow location access or paste a Google Maps link.";
	}
	if (error.code === error.POSITION_UNAVAILABLE) {
		return "GPS location unavailable. Try moving outdoors or paste a Maps link.";
	}
	return "Location request timed out. Try again or paste a Maps link.";
};

export function LocationCaptureField({
	compact = false,
	idPrefix,
	label = "Shop Location (optional)",
	onChange,
	value,
}: LocationCaptureFieldProps) {
	const [isCapturing, setIsCapturing] = useState(false);
	const [showMap, setShowMap] = useState(false);
	const [mapsLink, setMapsLink] = useState("");
	const parseMutation = useParseLocationLink();

	const handleCaptureGps = () => {
		if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
			toast.error("GPS is not supported on this browser.");
			return;
		}
		setIsCapturing(true);
		navigator.geolocation.getCurrentPosition(
			(position) => {
				const accuracy = Math.round(position.coords.accuracy);
				onChange({
					lat: Number(position.coords.latitude.toFixed(6)),
					lng: Number(position.coords.longitude.toFixed(6)),
					accuracyMeters: accuracy,
					source: "GPS",
				});
				setIsCapturing(false);
				if (accuracy > GOOD_GPS_ACCURACY_METERS) {
					toast.warning(
						`Location captured (±${accuracy}m). Move near the shop entrance for tighter accuracy.`
					);
				} else {
					toast.success(`GPS location captured (±${accuracy}m)`);
				}
			},
			(error) => {
				setIsCapturing(false);
				toast.error(getGeolocationErrorMessage(error));
			},
			{
				enableHighAccuracy: true,
				timeout: 12_000,
				maximumAge: 0,
			}
		);
	};

	const handleParseLink = async () => {
		const trimmed = mapsLink.trim();
		if (!trimmed) {
			toast.error("Paste a Google Maps link or 'lat, lng'");
			return;
		}

		const localCoords = extractLatLngFromText(trimmed);
		if (localCoords) {
			onChange({
				lat: Number(localCoords.lat.toFixed(6)),
				lng: Number(localCoords.lng.toFixed(6)),
				source: "MAPS_LINK",
			});
			setMapsLink("");
			toast.success("Coordinates extracted");
			return;
		}

		try {
			const response = await parseMutation.mutateAsync(trimmed);
			onChange({
				lat: Number(response.data.lat.toFixed(6)),
				lng: Number(response.data.lng.toFixed(6)),
				source: "MAPS_LINK",
			});
			setMapsLink("");
			toast.success("Location extracted from link");
		} catch (error) {
			toast.error(
				error instanceof ApiClientError
					? error.message
					: "Could not read Google Maps link"
			);
		}
	};

	const isLowAccuracy =
		typeof value?.accuracyMeters === "number" &&
		value.accuracyMeters > GOOD_GPS_ACCURACY_METERS;

	return (
		<div className="space-y-2 rounded-lg border p-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Label
					className="flex items-center gap-1.5"
					htmlFor={`${idPrefix}-link`}
				>
					<MapPinIcon className="text-muted-foreground size-3.5" />
					{label}
				</Label>
				<div className="flex items-center gap-1.5">
					<Button
						disabled={isCapturing}
						onClick={handleCaptureGps}
						size="sm"
						type="button"
						variant="outline"
					>
						<CrosshairIcon className="mr-1.5 size-3.5" />
						{isCapturing ? "Locating..." : "Use Current GPS"}
					</Button>
					<Button
						onClick={() => setShowMap((prev) => !prev)}
						size="sm"
						type="button"
						variant={showMap ? "default" : "outline"}
					>
						<MapIcon className="mr-1.5 size-3.5" />
						{showMap ? "Hide Map" : "Pin on Map"}
					</Button>
					{value ? (
						<Button
							aria-label="Clear location"
							onClick={() => onChange(null)}
							size="icon-sm"
							type="button"
							variant="ghost"
						>
							<Trash2Icon className="size-3.5" />
						</Button>
					) : null}
				</div>
			</div>

			<div className="flex gap-2">
				<Input
					id={`${idPrefix}-link`}
					onChange={(e) => setMapsLink(e.target.value)}
					placeholder="Paste Google Maps link or 26.9124, 75.7873"
					value={mapsLink}
				/>
				<Button
					disabled={parseMutation.isPending}
					onClick={handleParseLink}
					size="sm"
					type="button"
					variant="secondary"
				>
					<LinkIcon className="mr-1.5 size-3.5" />
					{parseMutation.isPending ? "..." : "Set"}
				</Button>
			</div>

			{value ? (
				<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
					<div className="flex flex-wrap items-center gap-1.5">
						<Badge variant="outline">
							{value.lat.toFixed(5)}, {value.lng.toFixed(5)}
						</Badge>
						{typeof value.accuracyMeters === "number" ? (
							<Badge variant={isLowAccuracy ? "secondary" : "default"}>
								±{value.accuracyMeters}m
							</Badge>
						) : null}
						{value.source && !compact ? (
							<span className="text-muted-foreground">{value.source}</span>
						) : null}
					</div>
					<a
						className="text-primary inline-flex items-center gap-1 hover:underline"
						href={buildGoogleMapsDirectionsUrl(value.lat, value.lng)}
						rel="noopener noreferrer"
						target="_blank"
					>
						Open Map
						<ExternalLinkIcon className="size-3" />
					</a>
				</div>
			) : (
				<p className="text-muted-foreground text-xs">
					Save GPS, drop a map pin, or paste a WhatsApp Maps link to enable
					radius search and free Directions.
				</p>
			)}

			{showMap ? (
				<div className="space-y-1 pt-1">
					<LocationMapPicker
						heightClassName={compact ? "h-44" : "h-56"}
						lat={value?.lat}
						lng={value?.lng}
						onPick={(lat, lng) =>
							onChange({
								lat,
								lng,
								source: "MAP_PIN",
							})
						}
					/>
					<p className="text-muted-foreground text-[11px]">
						Click anywhere on the map or drag the red pin to set the exact shop
						location.
					</p>
				</div>
			) : null}
		</div>
	);
}
