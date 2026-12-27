import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../index.css";
import Providers from "@/components/providers";
import PwaRegistration from "@/components/pwa-registration";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "GodamSe — Warehouse, FIFO Stock & Field Sales",
	description:
		"Multi-warehouse inventory, strict FIFO batch tracking, daily bucket dispatch, GST-inclusive billing, udhar ledgers, and night settlements for beverage case distributors.",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body
				className={`${geistSans.variable} ${geistMono.variable} antialiased`}
			>
				<PwaRegistration />
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
