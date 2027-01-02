"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

const DEFAULT_CENTER: [number, number] = [26.9124, 75.7873];
const DEFAULT_ZOOM = 15;
const EMPTY_ZOOM = 12;

const PIN_ICON = L.divIcon({
	className: "",
	html: `<div style="width:20px;height:20px;border-radius:9999px;background:#dc2626;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.45);"></div>`,
	iconSize: [20, 20],
	iconAnchor: [10, 10],
});

type LocationMapPickerProps = {
	heightClassName?: string;
	lat?: number;
	lng?: number;
	onPick: (lat: number, lng: number) => void;
};

export function LocationMapPicker({
	heightClassName = "h-56",
	lat,
	lng,
	onPick,
}: LocationMapPickerProps) {
	const containerRef = useRef<HTMLDivElement | null>(null);
	const mapRef = useRef<L.Map | null>(null);
	const markerRef = useRef<L.Marker | null>(null);
	const onPickRef = useRef(onPick);
	onPickRef.current = onPick;
	const initialCoordsRef = useRef<{ lat?: number; lng?: number }>({ lat, lng });

	const hasCoords = typeof lat === "number" && typeof lng === "number";

	useEffect(() => {
		const container = containerRef.current;
		if (!container || mapRef.current) {
			return;
		}

		const init = initialCoordsRef.current;
		const initHasCoords =
			typeof init.lat === "number" && typeof init.lng === "number";
		const initialCenter: [number, number] = initHasCoords
			? [init.lat as number, init.lng as number]
			: DEFAULT_CENTER;
		const map = L.map(container, {
			center: initialCenter,
			zoom: initHasCoords ? DEFAULT_ZOOM : EMPTY_ZOOM,
		});

		L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
			attribution: "&copy; OpenStreetMap contributors",
			maxZoom: 19,
		}).addTo(map);

		const placeMarker = (nextLat: number, nextLng: number) => {
			if (markerRef.current) {
				markerRef.current.setLatLng([nextLat, nextLng]);
				return;
			}
			const marker = L.marker([nextLat, nextLng], {
				draggable: true,
				icon: PIN_ICON,
			}).addTo(map);
			marker.on("dragend", () => {
				const position = marker.getLatLng();
				onPickRef.current(
					Number(position.lat.toFixed(6)),
					Number(position.lng.toFixed(6))
				);
			});
			markerRef.current = marker;
		};

		if (initHasCoords) {
			placeMarker(init.lat as number, init.lng as number);
		}

		map.on("click", (event: L.LeafletMouseEvent) => {
			const nextLat = Number(event.latlng.lat.toFixed(6));
			const nextLng = Number(event.latlng.lng.toFixed(6));
			placeMarker(nextLat, nextLng);
			onPickRef.current(nextLat, nextLng);
		});

		mapRef.current = map;
		const resizeTimer = window.setTimeout(() => {
			map.invalidateSize();
		}, 180);

		return () => {
			window.clearTimeout(resizeTimer);
			map.remove();
			mapRef.current = null;
			markerRef.current = null;
		};
	}, []);

	useEffect(() => {
		const map = mapRef.current;
		if (!(map && hasCoords)) {
			return;
		}
		if (markerRef.current) {
			markerRef.current.setLatLng([lat, lng]);
		} else {
			const marker = L.marker([lat, lng], {
				draggable: true,
				icon: PIN_ICON,
			}).addTo(map);
			marker.on("dragend", () => {
				const position = marker.getLatLng();
				onPickRef.current(
					Number(position.lat.toFixed(6)),
					Number(position.lng.toFixed(6))
				);
			});
			markerRef.current = marker;
		}
		map.setView([lat, lng], Math.max(map.getZoom(), DEFAULT_ZOOM));
	}, [hasCoords, lat, lng]);

	return (
		<div
			className={`${heightClassName} z-0 w-full overflow-hidden rounded-md border`}
			ref={containerRef}
		/>
	);
}
