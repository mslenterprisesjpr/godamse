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
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@godamse/ui/components/table";
import {
	CheckCircle2Icon,
	MessageCircleIcon,
	ReceiptIndianRupeeIcon,
	TruckIcon,
	WalletIcon,
} from "lucide-react";

const SAMPLE_KPIS = [
	{
		label: "Warehouse Stock",
		value: "128 cases",
		sub: "3,072 bottles · FIFO tracked",
	},
	{
		label: "Morning Dispatches",
		value: "4 buckets",
		sub: "Active field routes open",
	},
	{
		label: "Today's Final Bills",
		value: "₹48,600",
		sub: "19 bills · GST-inclusive",
	},
	{
		label: "Night Settlement Due",
		value: "₹21,450",
		sub: "Cash + Worker UPI + Recovery",
	},
];

const SAMPLE_ITEMS = [
	{
		id: "cola-200",
		product: "Cola 200ml PET",
		qty: "10 cases (240 bottles)",
		rate: "₹240",
		gst: "28%",
		total: "₹2,400.00",
	},
	{
		id: "lemon-500",
		product: "Lemon 500ml PET",
		qty: "4 cases (96 bottles)",
		rate: "₹280",
		gst: "12%",
		total: "₹1,120.00",
	},
];

const SAMPLE_PAYMENTS = [
	{ mode: "Cash (Worker Due)", amount: "₹1,500.00" },
	{ mode: "Worker UPI (Due)", amount: "₹1,020.00" },
	{ mode: "Credit / Udhar", amount: "₹1,000.00" },
];

export function DistributionPreview() {
	return (
		<div className="relative mx-auto w-full max-w-5xl">
			<div className="bg-muted/40 rounded-3xl border p-2 shadow-sm sm:p-3">
				<div className="bg-card overflow-hidden rounded-2xl border">
					<div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
						<div className="flex items-center gap-2">
							<span className="bg-border size-2.5 rounded-full" />
							<span className="bg-border size-2.5 rounded-full" />
							<span className="bg-border size-2.5 rounded-full" />
							<span className="text-muted-foreground ml-2 text-xs font-medium">
								Main Godam · Daily Control Snapshot
							</span>
						</div>
						<Badge variant="outline">Sample Preview</Badge>
					</div>

					<div className="space-y-5 p-4 sm:p-6">
						<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
							{SAMPLE_KPIS.map((kpi) => (
								<div
									className="bg-background rounded-2xl border p-4"
									key={kpi.label}
								>
									<p className="text-muted-foreground text-xs">{kpi.label}</p>
									<p className="mt-1 text-xl font-bold tracking-tight">
										{kpi.value}
									</p>
									<p className="text-muted-foreground mt-0.5 text-xs">
										{kpi.sub}
									</p>
								</div>
							))}
						</div>

						<div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
							<Card className="bg-background border shadow-none">
								<CardHeader className="pb-3">
									<div className="flex flex-wrap items-center justify-between gap-2">
										<div>
											<CardTitle className="flex items-center gap-2 text-sm">
												<ReceiptIndianRupeeIcon className="text-primary size-4" />
												Bill #INV-2026-0142
											</CardTitle>
											<CardDescription className="text-xs">
												Gupta General Store · Route A · Reverse GST-inclusive
											</CardDescription>
										</div>
										<Badge variant="secondary">
											<MessageCircleIcon />
											WhatsApp Ready
										</Badge>
									</div>
								</CardHeader>
								<CardContent className="space-y-3">
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Product</TableHead>
												<TableHead>Qty</TableHead>
												<TableHead className="text-right">Rate</TableHead>
												<TableHead className="text-right">GST</TableHead>
												<TableHead className="text-right">Total</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{SAMPLE_ITEMS.map((item) => (
												<TableRow key={item.id}>
													<TableCell className="font-medium">
														{item.product}
													</TableCell>
													<TableCell className="text-muted-foreground text-xs">
														{item.qty}
													</TableCell>
													<TableCell className="text-right">
														{item.rate}
													</TableCell>
													<TableCell className="text-muted-foreground text-right text-xs">
														{item.gst}
													</TableCell>
													<TableCell className="text-right font-medium">
														{item.total}
													</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
									<div className="bg-muted/50 text-muted-foreground flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs">
										<span>Taxable: ₹2,875.00</span>
										<span>CGST: ₹322.50</span>
										<span>SGST: ₹322.50</span>
										<span className="text-foreground font-semibold">
											Bill Total: ₹3,520.00
										</span>
									</div>
								</CardContent>
							</Card>

							<Card className="bg-background border shadow-none">
								<CardHeader className="pb-3">
									<CardTitle className="flex items-center gap-2 text-sm">
										<WalletIcon className="text-primary size-4" />
										Split Payment & Shift Check
									</CardTitle>
									<CardDescription className="text-xs">
										Reconciled automatically at night settlement
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="space-y-2">
										{SAMPLE_PAYMENTS.map((pay) => (
											<div
												className="flex items-center justify-between text-xs"
												key={pay.mode}
											>
												<span className="text-muted-foreground">
													{pay.mode}
												</span>
												<span className="font-medium">{pay.amount}</span>
											</div>
										))}
									</div>
									<Separator />
									<div className="flex items-center justify-between text-sm font-semibold">
										<span>Matched Total</span>
										<span>₹3,520.00</span>
									</div>
									<div className="bg-muted/40 space-y-2 rounded-xl border p-3 text-xs">
										<div className="flex items-center gap-2 font-medium">
											<TruckIcon className="text-primary size-3.5" />
											<span>FIFO Batch Return Ready</span>
										</div>
										<p className="text-muted-foreground flex items-start gap-1.5">
											<CheckCircle2Icon className="text-primary mt-0.5 size-3.5 shrink-0" />
											<span>
												Unsold crates restore directly into their exact original
												batch cost and timestamp.
											</span>
										</p>
									</div>
								</CardContent>
							</Card>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
