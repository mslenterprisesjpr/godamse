"use client";

import type { OrgThemeColor } from "@godamse/utils";
import { useEffect } from "react";
import { useAccess } from "@/hooks/use-access";

export const applyOrgThemeToDocument = (themeColor: OrgThemeColor): void => {
	if (typeof document === "undefined") {
		return;
	}
	if (themeColor === "neutral") {
		delete document.documentElement.dataset.orgTheme;
		return;
	}
	document.documentElement.dataset.orgTheme = themeColor;
};

export function OrgThemeSync() {
	const { data } = useAccess();
	const themeColor = data?.data.orgThemeColor ?? "neutral";

	useEffect(() => {
		applyOrgThemeToDocument(themeColor);
		return () => {
			delete document.documentElement.dataset.orgTheme;
		};
	}, [themeColor]);

	return null;
}
