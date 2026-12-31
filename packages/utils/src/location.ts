export const LOCATION_SOURCES = ["GPS", "MAP_PIN", "MAPS_LINK"] as const;
export type LocationSource = (typeof LOCATION_SOURCES)[number];

export type LatLng = {
	lat: number;
	lng: number;
};

export type GeoPoint = {
	coordinates: [number, number];
	type: "Point";
};

const QUERY_PARAM_KEYS = ["q", "query", "ll", "center", "destination"] as const;
const NUMBER_TOKEN_REGEX = /^-?\d+(?:\.\d+)?$/u;

export const isValidLatLng = (lat: number, lng: number): boolean =>
	Number.isFinite(lat) &&
	Number.isFinite(lng) &&
	lat >= -90 &&
	lat <= 90 &&
	lng >= -180 &&
	lng <= 180;

const parseLatLngPair = (pair: string): LatLng | null => {
	const parts = pair.split(",");
	if (parts.length < 2) {
		return null;
	}
	const rawLat = parts[0]?.trim() ?? "";
	const rawLng = parts[1]?.trim() ?? "";
	if (!(NUMBER_TOKEN_REGEX.test(rawLat) && NUMBER_TOKEN_REGEX.test(rawLng))) {
		return null;
	}
	const lat = Number(rawLat);
	const lng = Number(rawLng);
	if (!isValidLatLng(lat, lng)) {
		return null;
	}
	return { lat, lng };
};

const extractFromBangData = (text: string): LatLng | null => {
	const latMarkerIndex = text.indexOf("!3d");
	if (latMarkerIndex === -1) {
		return null;
	}
	const lngMarkerIndex = text.indexOf("!4d", latMarkerIndex + 3);
	if (lngMarkerIndex === -1) {
		return null;
	}
	const rawLat = text.slice(latMarkerIndex + 3, lngMarkerIndex);
	const rest = text.slice(lngMarkerIndex + 3);
	const rawLng = rest.split("!")[0]?.split("?")[0] ?? "";
	return parseLatLngPair(`${rawLat},${rawLng}`);
};

const extractFromAtSegment = (text: string): LatLng | null => {
	const atIndex = text.indexOf("@");
	if (atIndex === -1) {
		return null;
	}
	const segment =
		text
			.slice(atIndex + 1)
			.split("/")[0]
			?.split("?")[0] ?? "";
	return parseLatLngPair(segment);
};

const extractFromQueryParams = (text: string): LatLng | null => {
	try {
		const parsed = new URL(text);
		for (const key of QUERY_PARAM_KEYS) {
			const value = parsed.searchParams.get(key);
			if (!value) {
				continue;
			}
			const coords = parseLatLngPair(value);
			if (coords) {
				return coords;
			}
		}
		return null;
	} catch {
		return null;
	}
};

export const toGeoPoint = (lat: number, lng: number): GeoPoint => {
	if (!isValidLatLng(lat, lng)) {
		throw new Error("Invalid latitude or longitude coordinates");
	}
	return {
		type: "Point",
		coordinates: [lng, lat],
	};
};

export const fromGeoPoint = (
	location?: { coordinates?: readonly number[] | null } | null
): LatLng | null => {
	const coords = location?.coordinates;
	if (coords?.length !== 2) {
		return null;
	}
	const [lng, lat] = coords;
	if (typeof lat !== "number" || typeof lng !== "number") {
		return null;
	}
	if (!isValidLatLng(lat, lng)) {
		return null;
	}
	return { lat, lng };
};

export const extractLatLngFromText = (raw: string): LatLng | null => {
	const trimmed = raw.trim();
	if (!trimmed) {
		return null;
	}

	return (
		extractFromBangData(trimmed) ??
		extractFromAtSegment(trimmed) ??
		extractFromQueryParams(trimmed) ??
		parseLatLngPair(trimmed)
	);
};

export const buildGoogleMapsDirectionsUrl = (
	lat: number,
	lng: number
): string => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export const formatApproxDistance = (distanceKm: number): string => {
	if (distanceKm < 1) {
		return `Approx. ${Math.round(distanceKm * 1000)} m away`;
	}
	return `Approx. ${distanceKm.toFixed(1)} km away`;
};
