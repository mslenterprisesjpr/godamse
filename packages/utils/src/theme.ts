export const ORG_THEME_COLORS = [
	"neutral",
	"blue",
	"green",
	"orange",
	"red",
	"rose",
	"violet",
	"yellow",
] as const;

export type OrgThemeColor = (typeof ORG_THEME_COLORS)[number];

const ORG_THEME_COLOR_SET = new Set<string>(ORG_THEME_COLORS);

export const isOrgThemeColor = (value: unknown): value is OrgThemeColor =>
	typeof value === "string" && ORG_THEME_COLOR_SET.has(value);

export const toOrgMetadataRecord = (
	metadata: unknown
): Record<string, unknown> => {
	if (!metadata) {
		return {};
	}
	if (typeof metadata === "string") {
		try {
			const parsed: unknown = JSON.parse(metadata);
			if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
				return parsed as Record<string, unknown>;
			}
			return {};
		} catch {
			return {};
		}
	}
	if (typeof metadata === "object" && !Array.isArray(metadata)) {
		return { ...(metadata as Record<string, unknown>) };
	}
	return {};
};

export const parseOrgThemeColor = (metadata: unknown): OrgThemeColor => {
	const record = toOrgMetadataRecord(metadata);
	return isOrgThemeColor(record.themeColor) ? record.themeColor : "neutral";
};
