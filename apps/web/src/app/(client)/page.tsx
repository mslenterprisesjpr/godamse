import { Badge } from "@godamse/ui/components/badge";
import { Button } from "@godamse/ui/components/button";
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@godamse/ui/components/card";
import { Separator } from "@godamse/ui/components/separator";
import {
	ArrowLeftRightIcon,
	ArrowRightIcon,
	BookOpenCheckIcon,
	BoxesIcon,
	CalculatorIcon,
	ClipboardCheckIcon,
	LayersIcon,
	ReceiptTextIcon,
	TrendingUpIcon,
	TruckIcon,
	UsersIcon,
	WarehouseIcon,
} from "lucide-react";
import Link from "next/link";
import { DistributionPreview } from "@/components/home/distribution-preview";
import { FaqSection } from "@/components/home/faq-section";
import { HeroActions } from "@/components/home/hero-actions";
import { RoleShowcase } from "@/components/home/role-showcase";

const TRUST_POINTS = [
	"Strict FIFO Batches",
	"GST-Inclusive Billing",
	"WhatsApp PDF Invoices",
	"Warehouse-Locked Money",
	"Integer Paise Accuracy",
];

const WORKFLOW_STEPS = [
	{
		step: "01",
		icon: BoxesIcon,
		title: "Receive Purchase Batches",
		description:
			"Log supplier stock at changing purchase rates. Each entry creates a FIFO batch so real cost stays accurate across cases and bottles.",
	},
	{
		step: "02",
		icon: TruckIcon,
		title: "Morning Bucket Dispatch",
		description:
			"Load crates from oldest FIFO batches into each worker's daily open bucket. One active bucket at a time prevents double dispatch.",
	},
	{
		step: "03",
		icon: ReceiptTextIcon,
		title: "Spot Bill & Collect Udhar",
		description:
			"Create final GST-inclusive bills per shop with editable rates, split Cash / UPI / Credit modes, and instant WhatsApp invoice links.",
	},
	{
		step: "04",
		icon: ClipboardCheckIcon,
		title: "Close Shift & Settle",
		description:
			"Return unsold stock right back into its original batch. Reconcile damage/shortage, old udhar collections, cash, and UPI together.",
	},
];

const FEATURES = [
	{
		icon: WarehouseIcon,
		title: "Multi-Org & Multi-Warehouse",
		description:
			"Strict organization isolation with stock and cash tracked at the warehouse level — no mixed company-wide UPI balances.",
	},
	{
		icon: ArrowLeftRightIcon,
		title: "Zero-P&L Stock Transfers",
		description:
			"Move stock between godams while preserving original FIFO unit cost and purchase date. Track internal dues without distorting profit.",
	},
	{
		icon: UsersIcon,
		title: "Staff Transfers With History",
		description:
			"Move employees between warehouses once open buckets and hand settlements clear. Past / Transferred tabs keep complete audit trails.",
	},
	{
		icon: CalculatorIcon,
		title: "Reverse GST-Inclusive Math",
		description:
			"Selling rates are GST-inclusive and editable per shop. Automatic taxable, CGST, and SGST splits stored safely in integer paise.",
	},
	{
		icon: BookOpenCheckIcon,
		title: "Per-Warehouse Udhar Ledger",
		description:
			"Assign shops to worker routes, track partial collections without double-counting revenue, and share WhatsApp statements in one tap.",
	},
	{
		icon: TrendingUpIcon,
		title: "Expenses & True Net Profit",
		description:
			"Record freight (gaadi ka bhada) separately from batch cost so Gross Profit and Net Profit reflect actual accrual margins.",
	},
];

export default function Home() {
	const currentYear = new Date().getFullYear();

	return (
		<div className="flex flex-col">
			<section className="from-muted/50 via-background to-background relative overflow-hidden border-b bg-linear-to-b">
				<div className="mx-auto max-w-6xl space-y-12 px-4 py-16 sm:px-6 sm:py-24">
					<div className="mx-auto flex max-w-3xl flex-col items-center space-y-6 text-center">
						<Badge className="px-3 py-1" variant="secondary">
							<LayersIcon />
							Built for Beverage &amp; Case Distributors
						</Badge>

						<h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
							Every crate, route, and rupee — from godam to shop.
						</h1>

						<p className="text-muted-foreground max-w-2xl text-base leading-relaxed sm:text-lg">
							Run multi-warehouse FIFO stock, morning worker buckets,
							GST-inclusive spot billing, WhatsApp invoices, shop udhar ledgers,
							and night settlements in one fast workspace.
						</p>

						<HeroActions />

						<div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2 text-xs">
							{TRUST_POINTS.map((point) => (
								<span className="flex items-center gap-1.5" key={point}>
									<span className="bg-primary/60 size-1.5 rounded-full" />
									{point}
								</span>
							))}
						</div>
					</div>

					<DistributionPreview />
				</div>
			</section>

			<section className="scroll-mt-20 border-b py-16 sm:py-24" id="workflow">
				<div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
					<div className="mx-auto max-w-2xl space-y-3 text-center">
						<Badge variant="outline">Daily Workflow</Badge>
						<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
							Matches how your godam runs morning to night
						</h2>
						<p className="text-muted-foreground">
							Four connected steps keep stock, worker cash, and shop udhar in
							sync without manual tallying.
						</p>
					</div>

					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
						{WORKFLOW_STEPS.map((item) => {
							const StepIcon = item.icon;

							return (
								<Card className="bg-card" key={item.step}>
									<CardHeader className="space-y-3">
										<div className="flex items-center justify-between">
											<span className="bg-muted text-foreground flex size-10 items-center justify-center rounded-2xl">
												<StepIcon className="size-5" />
											</span>
											<span className="text-muted-foreground font-mono text-xs font-semibold">
												{item.step}
											</span>
										</div>
										<CardTitle className="text-base">{item.title}</CardTitle>
										<CardDescription className="leading-relaxed">
											{item.description}
										</CardDescription>
									</CardHeader>
								</Card>
							);
						})}
					</div>
				</div>
			</section>

			<section
				className="bg-muted/30 scroll-mt-20 border-b py-16 sm:py-24"
				id="features"
			>
				<div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
					<div className="mx-auto max-w-2xl space-y-3 text-center">
						<Badge variant="outline">Core Capabilities</Badge>
						<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
							Built for strict accounting, not loose estimates
						</h2>
						<p className="text-muted-foreground">
							Every batch, sale, return, and udhar collection is recorded in
							append-only ledgers inside atomic transactions.
						</p>
					</div>

					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{FEATURES.map((feature) => {
							const FeatureIcon = feature.icon;

							return (
								<Card className="bg-card" key={feature.title}>
									<CardHeader className="space-y-3">
										<span className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-2xl">
											<FeatureIcon className="size-5" />
										</span>
										<CardTitle className="text-base">{feature.title}</CardTitle>
										<CardDescription className="leading-relaxed">
											{feature.description}
										</CardDescription>
									</CardHeader>
								</Card>
							);
						})}
					</div>
				</div>
			</section>

			<section className="scroll-mt-20 border-b py-16 sm:py-24" id="roles">
				<div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
					<div className="mx-auto max-w-2xl space-y-3 text-center">
						<Badge variant="outline">Role-Scoped Dashboards</Badge>
						<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
							The right view for owners, managers, and field staff
						</h2>
						<p className="text-muted-foreground">
							Automatic login routing sends each user straight to their own
							workspace — keeping margins private and daily work fast.
						</p>
					</div>

					<RoleShowcase />
				</div>
			</section>

			<section
				className="bg-muted/30 scroll-mt-20 border-b py-16 sm:py-24"
				id="faq"
			>
				<div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
					<div className="mx-auto max-w-2xl space-y-3 text-center">
						<Badge variant="outline">FAQ</Badge>
						<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
							Common questions from distributors
						</h2>
					</div>

					<FaqSection />
				</div>
			</section>

			<section className="py-16 sm:py-24">
				<div className="mx-auto max-w-4xl px-4 sm:px-6">
					<div className="bg-primary text-primary-foreground rounded-3xl border px-6 py-12 text-center sm:px-12 sm:py-16">
						<h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
							Ready to run your godam without guesswork?
						</h2>
						<p className="text-primary-foreground/80 mx-auto mt-4 max-w-xl text-sm leading-relaxed sm:text-base">
							Create your organization, set up warehouses and products, and
							start dispatching FIFO-tracked routes in minutes.
						</p>
						<div className="mt-8 flex flex-wrap items-center justify-center gap-3">
							<Button
								nativeButton={false}
								render={<Link href="/login" />}
								size="lg"
								variant="secondary"
							>
								Start Using GodamSe
								<ArrowRightIcon />
							</Button>
							<Button
								className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:border-primary-foreground/30 dark:hover:bg-primary-foreground/10 bg-transparent"
								nativeButton={false}
								render={<Link href="/dashboard" />}
								size="lg"
								variant="outline"
							>
								Go to Dashboard
							</Button>
						</div>
					</div>
				</div>
			</section>

			<footer className="bg-muted/20 border-t">
				<div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
					<div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
						<div className="space-y-1.5">
							<Link
								className="flex items-center gap-2 font-semibold tracking-tight"
								href="/"
							>
								<span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-xl">
									<WarehouseIcon className="size-4" />
								</span>
								<span>GodamSe</span>
							</Link>
							<p className="text-muted-foreground text-xs">
								Multi-warehouse FIFO inventory, billing &amp; night settlements.
							</p>
						</div>

						<nav
							aria-label="Footer"
							className="text-muted-foreground flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"
						>
							<a
								className="hover:text-foreground transition-colors"
								href="#workflow"
							>
								Workflow
							</a>
							<a
								className="hover:text-foreground transition-colors"
								href="#features"
							>
								Features
							</a>
							<a
								className="hover:text-foreground transition-colors"
								href="#roles"
							>
								Roles
							</a>
							<a
								className="hover:text-foreground transition-colors"
								href="#faq"
							>
								FAQ
							</a>
							<Link
								className="hover:text-foreground transition-colors"
								href="/dashboard"
							>
								Dashboard
							</Link>
							<Link
								className="hover:text-foreground transition-colors"
								href="/login"
							>
								Sign In
							</Link>
						</nav>
					</div>

					<Separator />

					<p className="text-muted-foreground text-xs">
						&copy; {currentYear} GodamSe. All rights reserved.
					</p>
				</div>
			</footer>
		</div>
	);
}
