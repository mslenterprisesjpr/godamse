"use client";

const AUDIT_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
	day: "numeric",
	month: "short",
	year: "numeric",
	hour: "numeric",
	minute: "2-digit",
});

const formatAuditDate = (value?: string | null): string => {
	if (!value) {
		return "";
	}
	const parsed = new Date(value);
	if (Number.isNaN(parsed.getTime())) {
		return "";
	}
	return AUDIT_DATE_FORMATTER.format(parsed);
};

type AuditMetaProps = {
	actionLabel?: string;
	timestamp?: string | null;
	userName?: string | null;
};

export function AuditMeta({
	actionLabel,
	timestamp,
	userName,
}: AuditMetaProps) {
	const dateText = formatAuditDate(timestamp);
	if (!(userName || dateText)) {
		return null;
	}

	const parts: string[] = [];
	if (actionLabel && userName) {
		parts.push(`${actionLabel} by ${userName}`);
	} else if (userName) {
		parts.push(userName);
	}
	if (dateText) {
		parts.push(dateText);
	}

	return (
		<p className="text-muted-foreground text-[11px]">{parts.join(" · ")}</p>
	);
}
