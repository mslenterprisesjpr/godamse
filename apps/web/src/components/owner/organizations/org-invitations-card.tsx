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
import { Input } from "@godamse/ui/components/input";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@godamse/ui/components/table";
import { Tabs, TabsList, TabsTrigger } from "@godamse/ui/components/tabs";
import {
	HistoryIcon,
	RefreshCwIcon,
	RotateCwIcon,
	XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

export type OrgInvitationItem = {
	createdAt?: Date | string | null;
	email: string;
	expiresAt: Date | string;
	id: string;
	role: string;
	status: "pending" | "accepted" | "rejected" | "canceled";
};

type EffectiveInviteStatus =
	| "pending"
	| "accepted"
	| "rejected"
	| "canceled"
	| "expired";

type FilterTab = "all" | "pending" | "accepted" | "history";

type OrgInvitationsCardProps = {
	invitations: OrgInvitationItem[];
	onRefresh: () => Promise<unknown>;
	organizationId: string;
	organizationName: string;
};

const ROLE_LABELS: Record<string, string> = {
	owner: "Owner",
	admin: "Admin",
	member: "Member",
};

const STATUS_META: Record<
	EffectiveInviteStatus,
	{
		label: string;
		variant: "default" | "secondary" | "outline" | "destructive";
	}
> = {
	pending: { label: "Pending", variant: "outline" },
	accepted: { label: "Accepted", variant: "default" },
	expired: { label: "Expired", variant: "destructive" },
	rejected: { label: "Rejected", variant: "secondary" },
	canceled: { label: "Canceled", variant: "secondary" },
};

const formatDateTime = (value: Date | string | null | undefined): string => {
	if (!value) {
		return "—";
	}
	const parsed = new Date(value);
	if (Number.isNaN(parsed.getTime())) {
		return "—";
	}
	return parsed.toLocaleString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
};

const getEffectiveStatus = (item: OrgInvitationItem): EffectiveInviteStatus => {
	if (item.status !== "pending") {
		return item.status;
	}
	const expiresTime = new Date(item.expiresAt).getTime();
	if (!Number.isNaN(expiresTime) && expiresTime < Date.now()) {
		return "expired";
	}
	return "pending";
};

const getSortTimestamp = (item: OrgInvitationItem): number => {
	const raw = item.createdAt ?? item.expiresAt;
	const ms = new Date(raw).getTime();
	return Number.isNaN(ms) ? 0 : ms;
};

const matchesFilter = (
	status: EffectiveInviteStatus,
	tab: FilterTab,
	query: string,
	email: string
): boolean => {
	if (query && !email.toLowerCase().includes(query)) {
		return false;
	}
	if (tab === "all") {
		return true;
	}
	if (tab === "pending") {
		return status === "pending";
	}
	if (tab === "accepted") {
		return status === "accepted";
	}
	return status === "canceled" || status === "rejected" || status === "expired";
};

export function OrgInvitationsCard({
	invitations,
	onRefresh,
	organizationId,
	organizationName,
}: OrgInvitationsCardProps) {
	const [filterTab, setFilterTab] = useState<FilterTab>("all");
	const [search, setSearch] = useState("");
	const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
	const [isRefreshing, setIsRefreshing] = useState(false);

	const normalizedSearch = search.trim().toLowerCase();
	const sorted = [...invitations].sort(
		(a, b) => getSortTimestamp(b) - getSortTimestamp(a)
	);

	let pendingCount = 0;
	let acceptedCount = 0;
	let otherCount = 0;

	for (const item of sorted) {
		const status = getEffectiveStatus(item);
		if (status === "pending") {
			pendingCount += 1;
		} else if (status === "accepted") {
			acceptedCount += 1;
		} else {
			otherCount += 1;
		}
	}

	const filtered = sorted.filter((item) =>
		matchesFilter(
			getEffectiveStatus(item),
			filterTab,
			normalizedSearch,
			item.email
		)
	);

	const handleRefresh = async () => {
		setIsRefreshing(true);
		await onRefresh();
		setIsRefreshing(false);
	};

	const handleResend = async (item: OrgInvitationItem) => {
		const role = item.role === "admin" ? "admin" : "member";
		setBusyInviteId(item.id);
		const { error } = await authClient.organization.inviteMember({
			email: item.email,
			role,
			organizationId,
			resend: true,
		});
		setBusyInviteId(null);

		if (error) {
			toast.error(error.message ?? "Could not resend invitation");
			return;
		}
		await onRefresh();
		toast.success(`Invitation resent to ${item.email}`);
	};

	const handleCancel = async (item: OrgInvitationItem) => {
		setBusyInviteId(item.id);
		const { error } = await authClient.organization.cancelInvitation({
			invitationId: item.id,
		});
		setBusyInviteId(null);

		if (error) {
			toast.error(error.message ?? "Could not cancel invitation");
			return;
		}
		await onRefresh();
		toast.success(`Invitation for ${item.email} canceled`);
	};

	return (
		<Card>
			<CardHeader>
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div>
						<CardTitle className="flex items-center gap-2">
							<HistoryIcon className="size-5" />
							Invitations &amp; History ({invitations.length})
						</CardTitle>
						<CardDescription>
							Track pending, accepted, expired, and canceled invites for{" "}
							{organizationName}.
						</CardDescription>
					</div>
					<Button
						disabled={isRefreshing}
						onClick={handleRefresh}
						size="sm"
						type="button"
						variant="outline"
					>
						<RefreshCwIcon
							className={isRefreshing ? "animate-spin" : undefined}
						/>
						Refresh
					</Button>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-3 pt-2">
					<Tabs
						onValueChange={(value) => {
							if (
								value === "pending" ||
								value === "accepted" ||
								value === "history"
							) {
								setFilterTab(value);
								return;
							}
							setFilterTab("all");
						}}
						value={filterTab}
					>
						<TabsList className="h-auto flex-wrap">
							<TabsTrigger value="all">All ({sorted.length})</TabsTrigger>
							<TabsTrigger value="pending">
								Pending ({pendingCount})
							</TabsTrigger>
							<TabsTrigger value="accepted">
								Accepted ({acceptedCount})
							</TabsTrigger>
							<TabsTrigger value="history">
								Expired / Other ({otherCount})
							</TabsTrigger>
						</TabsList>
					</Tabs>
					<Input
						className="w-full sm:max-w-xs"
						onChange={(e) => setSearch(e.target.value)}
						placeholder="Filter by email..."
						value={search}
					/>
				</div>
			</CardHeader>

			<CardContent>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Email</TableHead>
							<TableHead>Role</TableHead>
							<TableHead>Status</TableHead>
							<TableHead>Sent On</TableHead>
							<TableHead>Expires</TableHead>
							<TableHead className="text-right">Actions</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{filtered.length > 0 ? (
							filtered.map((item) => {
								const status = getEffectiveStatus(item);
								const statusMeta = STATUS_META[status];
								const isBusy = busyInviteId === item.id;
								const canResend = status === "pending" || status === "expired";
								const canCancel = status === "pending";

								return (
									<TableRow key={item.id}>
										<TableCell className="font-medium">{item.email}</TableCell>
										<TableCell>
											<Badge variant="outline">
												{ROLE_LABELS[item.role] ?? item.role}
											</Badge>
										</TableCell>
										<TableCell>
											<Badge variant={statusMeta.variant}>
												{statusMeta.label}
											</Badge>
										</TableCell>
										<TableCell className="text-muted-foreground text-xs">
											{formatDateTime(item.createdAt)}
										</TableCell>
										<TableCell className="text-muted-foreground text-xs">
											{formatDateTime(item.expiresAt)}
										</TableCell>
										<TableCell className="space-x-1 text-right">
											{canResend ? (
												<Button
													disabled={isBusy}
													onClick={() => handleResend(item)}
													size="sm"
													type="button"
													variant="outline"
												>
													<RotateCwIcon />
													Resend
												</Button>
											) : null}
											{canCancel ? (
												<Button
													disabled={isBusy}
													onClick={() => handleCancel(item)}
													size="sm"
													type="button"
													variant="ghost"
												>
													<XCircleIcon />
													Cancel
												</Button>
											) : null}
											{canResend || canCancel ? null : (
												<span className="text-muted-foreground text-xs">—</span>
											)}
										</TableCell>
									</TableRow>
								);
							})
						) : (
							<TableRow>
								<TableCell
									className="text-muted-foreground py-8 text-center"
									colSpan={6}
								>
									No invitations match this filter.
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}
