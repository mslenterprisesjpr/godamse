"use client";

import { Badge } from "@godamse/ui/components/badge";
import { Button } from "@godamse/ui/components/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@godamse/ui/components/card";
import type { OrgThemeColor } from "@godamse/utils";
import { parseOrgThemeColor, toOrgMetadataRecord } from "@godamse/utils";
import { useQueryClient } from "@tanstack/react-query";
import { CheckIcon, PaletteIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { applyOrgThemeToDocument } from "@/components/common/org-theme-sync";
import { accessQueryKeys } from "@/hooks/use-access";
import { authClient } from "@/lib/auth-client";

type ThemePreset = {
	id: OrgThemeColor;
	label: string;
	swatch: string;
};

const THEME_PRESETS: ThemePreset[] = [
	{ id: "neutral", label: "Neutral", swatch: "oklch(0.205 0 0)" },
	{ id: "blue", label: "Blue", swatch: "oklch(0.488 0.243 264.376)" },
	{ id: "green", label: "Green", swatch: "oklch(0.527 0.154 150.069)" },
	{ id: "orange", label: "Orange", swatch: "oklch(0.553 0.195 38.402)" },
	{ id: "red", label: "Red", swatch: "oklch(0.577 0.245 27.325)" },
	{ id: "rose", label: "Rose", swatch: "oklch(0.586 0.253 17.585)" },
	{ id: "violet", label: "Violet", swatch: "oklch(0.541 0.281 293.009)" },
	{ id: "yellow", label: "Yellow", swatch: "oklch(0.795 0.184 86.047)" },
];

type OrgThemeCardProps = {
	canEdit: boolean;
	metadata: unknown;
	onRefresh: () => Promise<unknown>;
	organizationId: string;
	organizationName: string;
};

export function OrgThemeCard({
	canEdit,
	metadata,
	onRefresh,
	organizationId,
	organizationName,
}: OrgThemeCardProps) {
	const queryClient = useQueryClient();
	const currentTheme = parseOrgThemeColor(metadata);
	const [savingTheme, setSavingTheme] = useState<OrgThemeColor | null>(null);

	const handleSelectTheme = async (themeColor: OrgThemeColor) => {
		if (!canEdit || themeColor === currentTheme || savingTheme) {
			return;
		}

		const previousTheme = currentTheme;
		applyOrgThemeToDocument(themeColor);
		setSavingTheme(themeColor);

		const existingMeta = toOrgMetadataRecord(metadata);
		const { error } = await authClient.organization.update({
			organizationId,
			data: {
				metadata: {
					...existingMeta,
					themeColor,
				},
			},
		});
		setSavingTheme(null);

		if (error) {
			applyOrgThemeToDocument(previousTheme);
			toast.error(error.message ?? "Could not update organization theme");
			return;
		}

		await Promise.all([
			onRefresh(),
			queryClient.invalidateQueries({ queryKey: accessQueryKeys.all }),
		]);
		toast.success(`${organizationName} theme updated to ${themeColor}`);
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<PaletteIcon className="size-5" />
					Organization Theme Color
				</CardTitle>
				<CardDescription>
					Choose a shadcn/ui accent color for {organizationName}. This theme
					applies automatically to every owner, manager, warehouse, and field
					staff member in this organization (light &amp; dark mode).
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
					{THEME_PRESETS.map((preset) => {
						const isActive = currentTheme === preset.id;
						const isSaving = savingTheme === preset.id;

						return (
							<button
								className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
									isActive
										? "border-primary bg-accent font-medium"
										: "border-border hover:bg-muted/60"
								} disabled:cursor-not-allowed disabled:opacity-60`}
								disabled={!canEdit || savingTheme !== null}
								key={preset.id}
								onClick={() => handleSelectTheme(preset.id)}
								type="button"
							>
								<span
									className="flex size-5 shrink-0 items-center justify-center rounded-full border border-black/10"
									style={{ backgroundColor: preset.swatch }}
								>
									{isActive ? (
										<CheckIcon
											className={`size-3 ${
												preset.id === "yellow" ? "text-zinc-900" : "text-white"
											}`}
										/>
									) : null}
								</span>
								<span className="truncate">
									{isSaving ? "Saving..." : preset.label}
								</span>
							</button>
						);
					})}
				</div>

				<div className="bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
					<span className="text-muted-foreground text-xs">Live preview</span>
					<div className="flex flex-wrap items-center gap-2">
						<Button size="sm" type="button">
							Primary Action
						</Button>
						<Badge>Active Badge</Badge>
						<Button size="sm" type="button" variant="outline">
							Outline
						</Button>
					</div>
				</div>

				{canEdit ? null : (
					<p className="text-muted-foreground text-xs">
						Only organization owners and admins can change the theme color.
					</p>
				)}
			</CardContent>
		</Card>
	);
}
