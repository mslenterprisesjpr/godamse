"use client";

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@godamse/ui/components/alert-dialog";
import { Badge } from "@godamse/ui/components/badge";
import { Button } from "@godamse/ui/components/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@godamse/ui/components/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@godamse/ui/components/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@godamse/ui/components/table";
import { Trash2Icon, UsersIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

export type OrgMemberItem = {
	createdAt: Date | string;
	id: string;
	role: string;
	user: {
		email: string;
		id: string;
		name: string;
	};
	userId: string;
};

type OrgMembersCardProps = {
	currentUserEmail: string;
	currentUserId?: string;
	members: OrgMemberItem[];
	onRefresh: () => Promise<unknown>;
	organizationId: string;
	organizationName: string;
};

const ROLE_LABELS: Record<string, string> = {
	owner: "Owner",
	admin: "Admin",
	member: "Member",
};

const formatDate = (value: Date | string): string => {
	const parsed = new Date(value);
	if (Number.isNaN(parsed.getTime())) {
		return "—";
	}
	return parsed.toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric",
	});
};

type OrgMemberRowProps = {
	canManageMembers: boolean;
	canUpdateRoles: boolean;
	isBusy: boolean;
	isSelf: boolean;
	member: OrgMemberItem;
	onRemove: (member: OrgMemberItem) => void;
	onRoleChange: (member: OrgMemberItem, nextRole: "admin" | "member") => void;
};

function OrgMemberRow({
	canManageMembers,
	canUpdateRoles,
	isBusy,
	isSelf,
	member,
	onRemove,
	onRoleChange,
}: OrgMemberRowProps) {
	const isOwner = member.role === "owner";
	const isEditableRole = canUpdateRoles && !isOwner && !isSelf;
	const isRemovable = canManageMembers && !isOwner && !isSelf;
	const roleLabel = ROLE_LABELS[member.role] ?? member.role;

	return (
		<TableRow>
			<TableCell className="font-medium">
				<span>{member.user.name}</span>
				{isSelf ? (
					<Badge className="ml-2" variant="secondary">
						You
					</Badge>
				) : null}
			</TableCell>
			<TableCell>{member.user.email}</TableCell>
			<TableCell>
				{isEditableRole ? (
					<Select
						disabled={isBusy}
						onValueChange={(value) => {
							onRoleChange(member, value === "admin" ? "admin" : "member");
						}}
						value={member.role === "admin" ? "admin" : "member"}
					>
						<SelectTrigger className="w-28">
							<SelectValue placeholder="Role">{roleLabel}</SelectValue>
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="member">Member</SelectItem>
							<SelectItem value="admin">Admin</SelectItem>
						</SelectContent>
					</Select>
				) : (
					<Badge variant={isOwner ? "default" : "outline"}>{roleLabel}</Badge>
				)}
			</TableCell>
			<TableCell className="text-muted-foreground text-xs">
				{formatDate(member.createdAt)}
			</TableCell>
			<TableCell className="text-right">
				{isRemovable ? (
					<Button
						disabled={isBusy}
						onClick={() => onRemove(member)}
						size="sm"
						type="button"
						variant="ghost"
					>
						<Trash2Icon />
						Remove
					</Button>
				) : (
					<span className="text-muted-foreground text-xs">—</span>
				)}
			</TableCell>
		</TableRow>
	);
}

export function OrgMembersCard({
	currentUserEmail,
	currentUserId,
	members,
	onRefresh,
	organizationId,
	organizationName,
}: OrgMembersCardProps) {
	const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
	const [removeTarget, setRemoveTarget] = useState<OrgMemberItem | null>(null);

	const currentMember = members.find(
		(member) =>
			member.userId === currentUserId || member.user.email === currentUserEmail
	);
	const canManageMembers =
		currentMember?.role === "owner" || currentMember?.role === "admin";
	const canUpdateRoles = currentMember?.role === "owner";

	const handleRoleChange = async (
		member: OrgMemberItem,
		nextRole: "admin" | "member"
	) => {
		if (member.role === nextRole) {
			return;
		}
		setBusyMemberId(member.id);
		const { error } = await authClient.organization.updateMemberRole({
			memberId: member.id,
			role: nextRole,
			organizationId,
		});
		setBusyMemberId(null);

		if (error) {
			toast.error(error.message ?? "Could not update member role");
			return;
		}
		await onRefresh();
		toast.success(
			`Updated ${member.user.name}'s role to ${ROLE_LABELS[nextRole]}`
		);
	};

	const handleConfirmRemove = async () => {
		if (!removeTarget) {
			return;
		}
		setBusyMemberId(removeTarget.id);
		const { error } = await authClient.organization.removeMember({
			memberIdOrEmail: removeTarget.id,
			organizationId,
		});
		setBusyMemberId(null);
		setRemoveTarget(null);

		if (error) {
			toast.error(error.message ?? "Could not remove member");
			return;
		}
		await onRefresh();
		toast.success(`Removed ${removeTarget.user.name} from ${organizationName}`);
	};

	return (
		<>
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<UsersIcon className="size-5" />
						Organization Members ({members.length})
					</CardTitle>
					<CardDescription>
						Active team members who currently belong to {organizationName}.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead>Email</TableHead>
								<TableHead>Role</TableHead>
								<TableHead>Joined</TableHead>
								<TableHead className="text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{members.length > 0 ? (
								members.map((member) => (
									<OrgMemberRow
										canManageMembers={canManageMembers}
										canUpdateRoles={canUpdateRoles}
										isBusy={busyMemberId === member.id}
										isSelf={
											member.userId === currentUserId ||
											member.user.email === currentUserEmail
										}
										key={member.id}
										member={member}
										onRemove={setRemoveTarget}
										onRoleChange={handleRoleChange}
									/>
								))
							) : (
								<TableRow>
									<TableCell
										className="text-muted-foreground py-8 text-center"
										colSpan={5}
									>
										No members found in this organization.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</CardContent>
			</Card>

			<AlertDialog
				onOpenChange={(open) => {
					if (!open) {
						setRemoveTarget(null);
					}
				}}
				open={Boolean(removeTarget)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Remove organization member?</AlertDialogTitle>
						<AlertDialogDescription>
							{removeTarget
								? `${removeTarget.user.name} (${removeTarget.user.email}) will lose access to ${organizationName}.`
								: ""}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleConfirmRemove}
							variant="destructive"
						>
							Remove Member
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
