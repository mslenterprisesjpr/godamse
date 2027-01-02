"use client";

import { formatApproxDistance, formatPaiseToINR } from "@godamse/utils";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { NearbyCustomerRecord } from "@/services/customer.service";

const escapeHtml = (value: string): string =>
	value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");

type NearbyShopsMapProps = {
	centerLat: number;
	centerLng: number;
	radiusKm: number;
	shops: NearbyCustomerRecord[];
};

export function NearbyShopsMap({
	centerLat,
	centerLng,
	radiusKm,
	shops,
}: NearbyShopsMapProps) {
	const containerRef = useRef<HTMLDivElement | null>(null);
	const mapRef = useRef<L.Map | null>(null);
	const layerGroupRef = useRef<L.LayerGroup | null>(null);
	const initialCenterRef = useRef<[number, number]>([centerLat, centerLng]);

	useEffect(() => {
		const container = containerRef.current;
		if (!container || mapRef.current) {
			return;
		}
		const map = L.map(container, {
			center: initialCenterRef.current,
			zoom: 12,
		});
		L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
			attribution: "&copy; OpenStreetMap contributors",
			maxZoom: 19,
		}).addTo(map);
		layerGroupRef.current = L.layerGroup().addTo(map);
		mapRef.current = map;

		return () => {
			map.remove();
			mapRef.current = null;
			layerGroupRef.current = null;
		};
	}, []);

	useEffect(() => {
		const map = mapRef.current;
		const group = layerGroupRef.current;
		if (!(map && group)) {
			return;
		}

		group.clearLayers();

		const circle = L.circle([centerLat, centerLng], {
			radius: radiusKm * 1000,
			color: "#2563eb",
			weight: 2,
			dashArray: "6 6",
			fillColor: "#2563eb",
			fillOpacity: 0.08,
		}).addTo(group);

		L.circleMarker([centerLat, centerLng], {
			radius: 7,
			color: "#ffffff",
			weight: 2,
			fillColor: "#dc2626",
			fillOpacity: 1,
		})
			.bindPopup("<strong>Search Center</strong>")
			.addTo(group);

		for (const shop of shops) {
			if (typeof shop.lat !== "number" || typeof shop.lng !== "number") {
				continue;
			}
			const isAssigned = Boolean(shop.assignedEmployeeId);
			const markerColor = isAssigned ? "#2563eb" : "#f97316";
			const safeShopName = escapeHtml(shop.shopName);
			const safeOwnerName = escapeHtml(shop.name);
			const safeDistance = escapeHtml(formatApproxDistance(shop.distanceKm));
			const safeUdhar = escapeHtml(formatPaiseToINR(shop.balancePaise));
			const safeDirections = shop.directionsUrl
				? `<br/><a href="${escapeHtml(shop.directionsUrl)}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline;">Open Directions</a>`
				: "";

			L.circleMarker([shop.lat, shop.lng], {
				radius: 8,
				color: "#ffffff",
				weight: 2,
				fillColor: markerColor,
				fillOpacity: 0.95,
			})
				.bindPopup(
					`<div style="font-size:12px;line-height:1.4;"><strong>${safeShopName}</strong><br/>${safeOwnerName}<br/>${safeDistance} · Due: ${safeUdhar}${safeDirections}</div>`
				)
				.addTo(group);
		}

		map.fitBounds(circle.getBounds(), { padding: [20, 20] });
	}, [centerLat, centerLng, radiusKm, shops]);

	return (
		<div className="space-y-2">
			<div
				className="z-0 h-80 w-full overflow-hidden rounded-lg border"
				ref={containerRef}
			/>
			<div className="text-muted-foreground flex flex-wrap items-center gap-4 text-xs">
				<span className="inline-flex items-center gap-1.5">
					<span className="size-2.5 rounded-full bg-red-600" />
					Center ({radiusKm} km circle)
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span className="size-2.5 rounded-full bg-blue-600" />
					Assigned Shop
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span className="size-2.5 rounded-full bg-orange-500" />
					Unassigned Shop
				</span>
			</div>
		</div>
	);
}
