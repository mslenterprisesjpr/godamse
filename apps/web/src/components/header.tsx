"use client";

import { Button } from "@godamse/ui/components/button";
import { LayoutDashboardIcon, WarehouseIcon } from "lucide-react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { ModeToggle } from "./mode-toggle";
import UserMenu from "./user-menu";

const SECTION_LINKS = [
	{ hash: "workflow", label: "Workflow" },
	{ hash: "features", label: "Features" },
	{ hash: "roles", label: "Roles" },
	{ hash: "faq", label: "FAQ" },
] as const;

export default function Header() {
	const { data: session } = authClient.useSession();

	return (
		<header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur-md">
			<div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
				<div className="flex items-center gap-6">
					<Link
						className="flex items-center gap-2 font-semibold tracking-tight"
						href="/"
					>
						<span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-xl">
							<WarehouseIcon className="size-4" />
						</span>
						<span className="text-base">GodamSe</span>
					</Link>

					<nav
						aria-label="Primary"
						className="text-muted-foreground hidden items-center gap-5 text-sm md:flex"
					>
						{SECTION_LINKS.map((item) => (
							<Link
								className="hover:text-foreground transition-colors"
								href={{ pathname: "/", hash: item.hash }}
								key={item.hash}
							>
								{item.label}
							</Link>
						))}
					</nav>
				</div>

				<div className="flex items-center gap-2">
					{session?.user ? (
						<Button
							className="hidden sm:inline-flex"
							nativeButton={false}
							render={<Link href="/dashboard" />}
							size="sm"
							variant="ghost"
						>
							<LayoutDashboardIcon />
							Dashboard
						</Button>
					) : null}
					<ModeToggle />
					<UserMenu />
				</div>
			</div>
		</header>
	);
}
