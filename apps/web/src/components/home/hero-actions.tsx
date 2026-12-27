"use client";

import { Button } from "@godamse/ui/components/button";
import { ArrowRightIcon, LayoutDashboardIcon } from "lucide-react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export function HeroActions() {
	const { data: session, isPending } = authClient.useSession();

	if (!isPending && session?.user) {
		return (
			<div className="flex flex-wrap items-center justify-center gap-3">
				<Button
					nativeButton={false}
					render={<Link href="/dashboard" />}
					size="lg"
				>
					<LayoutDashboardIcon />
					Open Dashboard
					<ArrowRightIcon />
				</Button>
				<Button
					nativeButton={false}
					render={<a href="#workflow" />}
					size="lg"
					variant="outline"
				>
					See Daily Workflow
				</Button>
			</div>
		);
	}

	return (
		<div className="flex flex-wrap items-center justify-center gap-3">
			<Button nativeButton={false} render={<Link href="/login" />} size="lg">
				Get Started
				<ArrowRightIcon />
			</Button>
			<Button
				nativeButton={false}
				render={<a href="#workflow" />}
				size="lg"
				variant="outline"
			>
				See Daily Workflow
			</Button>
		</div>
	);
}
