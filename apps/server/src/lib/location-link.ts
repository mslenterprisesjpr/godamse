import type { LatLng } from "@godamse/utils";
import { extractLatLngFromText } from "@godamse/utils";
import { HTTPException } from "hono/http-exception";

const ALLOWED_MAP_HOSTS = new Set([
	"maps.app.goo.gl",
	"goo.gl",
	"www.google.com",
	"google.com",
	"maps.google.com",
	"www.google.co.in",
	"maps.google.co.in",
]);

const MAX_REDIRECT_HOPS = 4;
const REQUEST_TIMEOUT_MS = 5000;

const parseAllowedMapsUrl = (raw: string): URL | null => {
	try {
		const parsed = new URL(raw);
		if (parsed.protocol !== "https:") {
			return null;
		}
		if (!ALLOWED_MAP_HOSTS.has(parsed.hostname.toLowerCase())) {
			return null;
		}
		return parsed;
	} catch {
		return null;
	}
};

const followMapsRedirect = async (
	currentUrl: URL,
	remainingHops: number
): Promise<LatLng | null> => {
	if (remainingHops <= 0) {
		return null;
	}

	let response: Response;
	try {
		response = await fetch(currentUrl.toString(), {
			method: "GET",
			redirect: "manual",
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
			headers: {
				"user-agent": "GodamSe-LocationResolver/1.0",
			},
		});
	} catch (error) {
		throw new HTTPException(400, {
			cause: error,
			message: "Could not reach the Google Maps link. Try pasting coordinates.",
		});
	}

	const locationHeader = response.headers.get("location");
	if (!locationHeader) {
		return null;
	}

	const nextUrl = new URL(locationHeader, currentUrl).toString();
	const extracted = extractLatLngFromText(nextUrl);
	if (extracted) {
		return extracted;
	}

	const allowedNext = parseAllowedMapsUrl(nextUrl);
	if (!allowedNext) {
		return null;
	}

	return await followMapsRedirect(allowedNext, remainingHops - 1);
};

export const resolveLatLngFromInput = async (raw: string): Promise<LatLng> => {
	const direct = extractLatLngFromText(raw);
	if (direct) {
		return direct;
	}

	const initialUrl = parseAllowedMapsUrl(raw.trim());
	if (!initialUrl) {
		throw new HTTPException(400, {
			message:
				"Could not find coordinates. Paste a Google Maps link or 'lat, lng' (e.g. 26.9124, 75.7873).",
		});
	}

	const resolved = await followMapsRedirect(initialUrl, MAX_REDIRECT_HOPS);
	if (resolved) {
		return resolved;
	}

	throw new HTTPException(400, {
		message:
			"No coordinates found in this link. Open it in Google Maps and share the full link or copy 'lat, lng'.",
	});
};
