"use client";

import { Badge } from "@godamse/ui/components/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@godamse/ui/components/card";
import { Separator } from "@godamse/ui/components/separator";
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@godamse/ui/components/tabs";
import {
	Building2Icon,
	CheckCircle2Icon,
	ShieldCheckIcon,
	TruckIcon,
	WarehouseIcon,
} from "lucide-react";

type RoleItem = {
	badge: string;
	description: string;
	highlights: Array<{ label: string; value: string }>;
	key: string;
	label: string;
	note: string;
	points: string[];
	title: string;
};

const ROLE_DATA: RoleItem[] = [
	{
		key: "owner",
		label: "Owner / Admin",
		badge: "Org-Level Command",
		title: "One view across every warehouse, rupee, and pending due",
		description:
			"Monitor ex-GST revenue, GST totals, Gross & Net Profit, FIFO stock valuation, market udhar, and inter-warehouse dues without waiting for nightly spreadsheets.",
		points: [
			"Compare warehouse sales, expenses, and net profit side by side",
			"Track FIFO stock value in real purchase rates across all godams",
			"Monitor pending inter-warehouse internal payment dues (zero P&L noise)",
			"Manage master catalog, suppliers, staff transfers, and org invites",
		],
		highlights: [
			{ label: "Visibility", value: "All Warehouses" },
			{ label: "Profit View", value: "Gross & Net (ex-GST)" },
			{ label: "Transfers", value: "FIFO Cost + Dues" },
		],
		note: "Protected by Better Auth organization roles and activeOrganizationId isolation.",
	},
	{
		key: "warehouse",
		label: "Warehouse Manager",
		badge: "Godam Operations",
		title: "Run morning dispatch, stock, and night settlements cleanly",
		description:
			"Scoped strictly to assigned warehouses so managers handle FIFO stock, Active vs Past/Transferred staff, shift returns, damages, and hand-to-hand settlements.",
		points: [
			"Aggregated stock shown in cases and display bottles (e.g. 10 cases / 240 bottles)",
			"Active staff tab for dispatch; Past / Transferred tab keeps full history",
			"Verify returned stock back to original FIFO batch on shift close",
			"Settle Cash, Worker UPI, udhar collections, and shortage recoveries",
		],
		highlights: [
			{ label: "Stock Unit", value: "Cases + Sub-units" },
			{ label: "Staff Tabs", value: "Active & Transferred" },
			{ label: "Settlement", value: "Stock + Cash + UPI" },
		],
		note: "Money and stock stay warehouse-locked — no mixed company-wide UPI.",
	},
	{
		key: "worker",
		label: "Field Worker",
		badge: "Mobile-Ready Route",
		title: "Fast spot billing, shop udhar collection, and WhatsApp bills",
		description:
			"Built for salesmen on the road. See only your active bucket, record final bills with editable shop rates, add new shops on the fly, and share PDF invoices instantly.",
		points: [
			"Live remaining crates in today's open bucket — sell strictly from stock",
			"Auto-calculated Udhar balance for split Cash, UPI, and Credit bills",
			"Mera Market Udhar list for partial or full old balance collections",
			"Instant printable /i/token invoice and WhatsApp share link per bill",
		],
		highlights: [
			{ label: "Billing", value: "GST-Inclusive Spot" },
			{ label: "Cost / Profit", value: "Hidden by Default" },
			{ label: "Sharing", value: "WhatsApp + PDF" },
		],
		note: "Purchase cost and profit margins are stripped from worker API responses.",
	},
];

const renderRoleIcon = (key: string) => {
	if (key === "owner") {
		return <Building2Icon className="size-4" />;
	}
	if (key === "warehouse") {
		return <WarehouseIcon className="size-4" />;
	}
	return <TruckIcon className="size-4" />;
};

export function RoleShowcase() {
	return (
		<Tabs className="w-full gap-6" defaultValue="owner">
			<div className="flex justify-center">
				<TabsList className="h-auto flex-wrap gap-1 p-1">
					{ROLE_DATA.map((role) => (
						<TabsTrigger
							className="px-4 py-2 text-sm"
							key={role.key}
							value={role.key}
						>
							{renderRoleIcon(role.key)}
							{role.label}
						</TabsTrigger>
					))}
				</TabsList>
			</div>

			{ROLE_DATA.map((role) => (
				<TabsContent key={role.key} value={role.key}>
					<Card className="bg-card overflow-hidden border">
						<div className="grid lg:grid-cols-[1.25fr_0.9fr]">
							<CardHeader className="space-y-4 p-6 sm:p-8">
								<Badge variant="secondary">{role.badge}</Badge>
								<CardTitle className="text-2xl leading-tight tracking-tight sm:text-3xl">
									{role.title}
								</CardTitle>
								<CardDescription className="text-base leading-relaxed">
									{role.description}
								</CardDescription>
								<ul className="space-y-3 pt-2">
									{role.points.map((point) => (
										<li
											className="text-foreground/90 flex items-start gap-2.5 text-sm"
											key={point}
										>
											<CheckCircle2Icon className="text-primary mt-0.5 size-4 shrink-0" />
											<span>{point}</span>
										</li>
									))}
								</ul>
							</CardHeader>

							<CardContent className="bg-muted/40 flex flex-col justify-between gap-6 border-t p-6 sm:p-8 lg:border-t-0 lg:border-l">
								<div className="space-y-4">
									<p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
										Role Access Snapshot
									</p>
									<div className="space-y-3">
										{role.highlights.map((item) => (
											<div
												className="bg-background flex items-center justify-between gap-4 rounded-xl border px-4 py-3"
												key={item.label}
											>
												<span className="text-muted-foreground text-xs">
													{item.label}
												</span>
												<span className="text-sm font-semibold">
													{item.value}
												</span>
											</div>
										))}
									</div>
								</div>

								<div className="space-y-3">
									<Separator />
									<p className="text-muted-foreground flex items-start gap-2 text-xs leading-relaxed">
										<ShieldCheckIcon className="mt-0.5 size-4 shrink-0" />
										<span>{role.note}</span>
									</p>
								</div>
							</CardContent>
						</div>
					</Card>
				</TabsContent>
			))}
		</Tabs>
	);
}
