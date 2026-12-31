"use client";

import { Button } from "@godamse/ui/components/button";
import { Calendar } from "@godamse/ui/components/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@godamse/ui/components/popover";
import { getTodayDateKey } from "@godamse/utils";
import { CalendarIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

export type DateRangeValue = {
	fromDate?: string;
	toDate?: string;
};

type SelectedDateRange = {
	from: Date | undefined;
	to?: Date | undefined;
};

type DateRangeBarProps = {
	onChange: (next: DateRangeValue) => void;
	value: DateRangeValue;
};

const DISPLAY_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
	day: "2-digit",
	month: "short",
	year: "numeric",
});

const parseDateKey = (value?: string): Date | undefined => {
	if (!value) {
		return undefined;
	}
	const parts = value.split("-").map(Number);
	const [year, month, day] = parts;
	if (!(year && month && day)) {
		return undefined;
	}
	const parsed = new Date(year, month - 1, day);
	if (Number.isNaN(parsed.getTime())) {
		return undefined;
	}
	return parsed;
};

const formatDateKey = (date: Date): string => {
	const year = String(date.getFullYear());
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
};

const getOffsetDateKey = (todayDate: Date, daysAgo: number): string => {
	const next = new Date(
		todayDate.getFullYear(),
		todayDate.getMonth(),
		todayDate.getDate() - daysAgo
	);
	return formatDateKey(next);
};

const toSelectedRange = (value: DateRangeValue): SelectedDateRange => ({
	from: parseDateKey(value.fromDate),
	to: parseDateKey(value.toDate),
});

const formatRangeLabel = (
	from: Date | undefined,
	to: Date | undefined,
	fallback: string
): string => {
	if (!from) {
		return fallback;
	}
	const fromText = DISPLAY_DATE_FORMATTER.format(from);
	if (!to) {
		return fromText;
	}
	if (formatDateKey(from) === formatDateKey(to)) {
		return fromText;
	}
	return `${fromText} - ${DISPLAY_DATE_FORMATTER.format(to)}`;
};

const clampDateKey = (dateKey: string, maxDateKey: string): string => {
	if (dateKey > maxDateKey) {
		return maxDateKey;
	}
	return dateKey;
};

const toNormalizedDateRange = (
	fromDate: Date,
	toDate: Date | undefined,
	todayKey: string
): DateRangeValue => {
	const safeFrom = clampDateKey(formatDateKey(fromDate), todayKey);
	const rawTo = toDate ? formatDateKey(toDate) : safeFrom;
	const safeTo = clampDateKey(rawTo, todayKey);
	if (safeFrom <= safeTo) {
		return { fromDate: safeFrom, toDate: safeTo };
	}
	return { fromDate: safeTo, toDate: safeFrom };
};

const getDefaultMonth = (
	range: SelectedDateRange | undefined,
	todayDate: Date,
	monthsToShow: number
): Date => {
	if (range?.from) {
		return range.from;
	}
	if (monthsToShow > 1) {
		return new Date(todayDate.getFullYear(), todayDate.getMonth() - 1, 1);
	}
	return new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);
};

export function DateRangeBar({ onChange, value }: DateRangeBarProps) {
	const isMobile = useIsMobile();
	const todayKey = getTodayDateKey();
	const todayDate = parseDateKey(todayKey) ?? new Date();
	const last7 = getOffsetDateKey(todayDate, 6);
	const last30 = getOffsetDateKey(todayDate, 29);

	const [open, setOpen] = useState(false);
	const [draftRange, setDraftRange] = useState<SelectedDateRange | undefined>(
		undefined
	);

	const isAll = !(value.fromDate || value.toDate);
	const isToday = value.fromDate === todayKey && value.toDate === todayKey;
	const is7d = value.fromDate === last7 && value.toDate === todayKey;
	const is30d = value.fromDate === last30 && value.toDate === todayKey;
	const isCustomRange = !(isAll || isToday || is7d || is30d);

	const committedFrom = parseDateKey(value.fromDate);
	const committedTo = parseDateKey(value.toDate);
	const monthsToShow = isMobile ? 1 : 2;
	const defaultMonth = getDefaultMonth(draftRange, todayDate, monthsToShow);

	const handleOpenChange = (nextOpen: boolean) => {
		if (nextOpen) {
			const current = toSelectedRange(value);
			setDraftRange(current.from ? current : undefined);
		}
		setOpen(nextOpen);
	};

	const handleCalendarSelect = (next: SelectedDateRange | undefined) => {
		setDraftRange(next);
	};

	const handleApplyRange = () => {
		if (!draftRange?.from) {
			onChange({});
			setOpen(false);
			return;
		}
		onChange(toNormalizedDateRange(draftRange.from, draftRange.to, todayKey));
		setOpen(false);
	};

	const handleClearRange = () => {
		setDraftRange(undefined);
		onChange({});
		setOpen(false);
	};

	const triggerLabel = formatRangeLabel(
		committedFrom,
		committedTo,
		"Pick date range"
	);
	const draftPreview = formatRangeLabel(
		draftRange?.from,
		draftRange?.to,
		"Select start and end dates"
	);

	return (
		<div className="flex flex-wrap items-center gap-2">
			<Button
				onClick={() => onChange({})}
				size="sm"
				type="button"
				variant={isAll ? "default" : "outline"}
			>
				All Time
			</Button>
			<Button
				onClick={() => onChange({ fromDate: todayKey, toDate: todayKey })}
				size="sm"
				type="button"
				variant={isToday ? "default" : "outline"}
			>
				Today
			</Button>
			<Button
				onClick={() => onChange({ fromDate: last7, toDate: todayKey })}
				size="sm"
				type="button"
				variant={is7d ? "default" : "outline"}
			>
				7 Days
			</Button>
			<Button
				onClick={() => onChange({ fromDate: last30, toDate: todayKey })}
				size="sm"
				type="button"
				variant={is30d ? "default" : "outline"}
			>
				30 Days
			</Button>

			<Popover onOpenChange={handleOpenChange} open={open}>
				<PopoverTrigger
					render={
						<Button
							className="justify-start font-normal"
							size="sm"
							type="button"
							variant={isCustomRange ? "default" : "outline"}
						>
							<CalendarIcon className="mr-1.5 size-4" />
							<span>{triggerLabel}</span>
						</Button>
					}
				/>
				<PopoverContent align="start" className="w-auto gap-0 p-0">
					<Calendar
						defaultMonth={defaultMonth}
						disabled={{ after: todayDate }}
						endMonth={todayDate}
						mode="range"
						numberOfMonths={monthsToShow}
						onSelect={handleCalendarSelect}
						selected={draftRange}
					/>
					<div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2.5">
						<span className="text-muted-foreground text-xs">
							{draftPreview}
						</span>
						<div className="flex items-center gap-2">
							<Button
								onClick={handleClearRange}
								size="sm"
								type="button"
								variant="ghost"
							>
								Clear
							</Button>
							<Button onClick={handleApplyRange} size="sm" type="button">
								Apply
							</Button>
						</div>
					</div>
				</PopoverContent>
			</Popover>

			{isAll ? null : (
				<Button
					aria-label="Clear date range"
					onClick={handleClearRange}
					size="icon-sm"
					type="button"
					variant="ghost"
				>
					<XIcon className="size-4" />
				</Button>
			)}
		</div>
	);
}
