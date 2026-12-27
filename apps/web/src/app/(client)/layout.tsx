import type { ReactNode } from "react";
import Header from "@/components/header";

type ClientLayoutProps = {
	children: ReactNode;
};

export default function ClientLayout({ children }: ClientLayoutProps) {
	return (
		<div className="flex min-h-svh flex-col">
			<Header />
			<main className="flex-1">{children}</main>
		</div>
	);
}
