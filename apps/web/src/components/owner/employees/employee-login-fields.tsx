"use client";

import { Button } from "@godamse/ui/components/button";
import { Input } from "@godamse/ui/components/input";
import { Label } from "@godamse/ui/components/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@godamse/ui/components/select";
import { Switch } from "@godamse/ui/components/switch";
import { EyeIcon, EyeOffIcon, KeyRoundIcon } from "lucide-react";
import { useState } from "react";
import type { AssignableOrgRole } from "@/services/employee.service";

export type LoginMode = "none" | "create" | "existing";

export type MemberOption = {
	email: string;
	name: string;
	phone: string;
	role: string;
	userId: string;
};

const LOGIN_MODE_LABELS: Record<LoginMode, string> = {
	none: "No login (Field only)",
	create: "Create login now (Email + Password)",
	existing: "Link existing org member",
};

const ORG_ROLE_LABELS: Record<AssignableOrgRole, string> = {
	member: "Member (Staff / Manager)",
	admin: "Admin (Full org access)",
};

const PASSWORD_ALPHABET =
	"ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";

const generateTempPassword = (length = 10): string => {
	const bytes = new Uint8Array(length);
	crypto.getRandomValues(bytes);
	let result = "";
	for (const byte of bytes) {
		result += PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length] ?? "A";
	}
	return result;
};

type EmployeeLoginFieldsProps = {
	isEditing: boolean;
	isOwner: boolean;
	loginEmail: string;
	loginMode: LoginMode;
	loginPassword: string;
	memberOptions: MemberOption[];
	onLoginEmailChange: (value: string) => void;
	onLoginModeChange: (mode: LoginMode) => void;
	onLoginPasswordChange: (value: string) => void;
	onOrgRoleChange: (role: AssignableOrgRole) => void;
	onSelectMember: (value: string | null) => void;
	onSendCredentialsEmailChange: (value: boolean) => void;
	orgRole: AssignableOrgRole;
	selectedMemberLabel: string;
	sendCredentialsEmail: boolean;
	userId: string;
};

export function EmployeeLoginFields({
	isEditing,
	isOwner,
	loginEmail,
	loginMode,
	loginPassword,
	memberOptions,
	onLoginEmailChange,
	onLoginModeChange,
	onLoginPasswordChange,
	onOrgRoleChange,
	onSelectMember,
	onSendCredentialsEmailChange,
	orgRole,
	selectedMemberLabel,
	sendCredentialsEmail,
	userId,
}: EmployeeLoginFieldsProps) {
	const [showPassword, setShowPassword] = useState(false);

	if (isEditing || loginMode === "existing") {
		return (
			<div className="space-y-3">
				{isEditing ? null : (
					<div className="space-y-2">
						<Label htmlFor="emp-login-mode">App Login Access</Label>
						<Select
							onValueChange={(value) => {
								if (
									value === "none" ||
									value === "create" ||
									value === "existing"
								) {
									onLoginModeChange(value);
								}
							}}
							value={loginMode}
						>
							<SelectTrigger className="w-full" id="emp-login-mode">
								<SelectValue placeholder="Choose login mode">
									{LOGIN_MODE_LABELS[loginMode]}
								</SelectValue>
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="create">
									Create login now (Email + Password)
								</SelectItem>
								<SelectItem value="none">No login (Field only)</SelectItem>
								<SelectItem value="existing">
									Link existing org member
								</SelectItem>
							</SelectContent>
						</Select>
					</div>
				)}
				<div className="space-y-2">
					<Label htmlFor="emp-userid">Link Org Member</Label>
					<Select onValueChange={onSelectMember} value={userId || "__none__"}>
						<SelectTrigger className="w-full" id="emp-userid">
							<SelectValue placeholder="No login (Field worker only)">
								{selectedMemberLabel}
							</SelectValue>
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="__none__">
								No login (Field worker only)
							</SelectItem>
							{memberOptions.map((member) => (
								<SelectItem key={member.userId} value={member.userId}>
									{member.name} ({member.email}) — {member.role}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-3">
			<div className="space-y-2">
				<Label htmlFor="emp-login-mode">App Login Access</Label>
				<Select
					onValueChange={(value) => {
						if (
							value === "none" ||
							value === "create" ||
							value === "existing"
						) {
							onLoginModeChange(value);
						}
					}}
					value={loginMode}
				>
					<SelectTrigger className="w-full" id="emp-login-mode">
						<SelectValue placeholder="Choose login mode">
							{LOGIN_MODE_LABELS[loginMode]}
						</SelectValue>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="create">
							Create login now (Email + Password)
						</SelectItem>
						<SelectItem value="none">No login (Field only)</SelectItem>
						<SelectItem value="existing">Link existing org member</SelectItem>
					</SelectContent>
				</Select>
			</div>

			{loginMode === "create" ? (
				<div className="bg-muted/40 space-y-3 rounded-xl border p-3">
					<div className="space-y-2">
						<Label htmlFor="emp-login-email">Login Email</Label>
						<Input
							id="emp-login-email"
							onChange={(e) => onLoginEmailChange(e.target.value)}
							placeholder="worker@yourstore.com"
							required
							type="email"
							value={loginEmail}
						/>
					</div>

					<div className="space-y-2">
						<div className="flex items-center justify-between gap-2">
							<Label htmlFor="emp-login-pass">Password</Label>
							<Button
								onClick={() => {
									onLoginPasswordChange(generateTempPassword());
									setShowPassword(true);
								}}
								size="xs"
								type="button"
								variant="outline"
							>
								<KeyRoundIcon />
								Generate
							</Button>
						</div>
						<div className="flex items-center gap-2">
							<Input
								id="emp-login-pass"
								minLength={8}
								onChange={(e) => onLoginPasswordChange(e.target.value)}
								placeholder="Minimum 8 characters"
								required
								type={showPassword ? "text" : "password"}
								value={loginPassword}
							/>
							<Button
								aria-label={showPassword ? "Hide password" : "Show password"}
								onClick={() => setShowPassword((prev) => !prev)}
								size="icon"
								type="button"
								variant="outline"
							>
								{showPassword ? <EyeOffIcon /> : <EyeIcon />}
							</Button>
						</div>
					</div>

					{isOwner ? (
						<div className="space-y-2">
							<Label htmlFor="emp-org-role">Organization Access</Label>
							<Select
								onValueChange={(value) => {
									onOrgRoleChange(value === "admin" ? "admin" : "member");
								}}
								value={orgRole}
							>
								<SelectTrigger className="w-full" id="emp-org-role">
									<SelectValue placeholder="Member">
										{ORG_ROLE_LABELS[orgRole]}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="member">
										Member (Staff / Manager)
									</SelectItem>
									<SelectItem value="admin">Admin (Full org access)</SelectItem>
								</SelectContent>
							</Select>
						</div>
					) : null}

					<div className="flex items-center justify-between gap-3 pt-1">
						<div className="space-y-0.5">
							<Label htmlFor="emp-send-email">Send credentials via email</Label>
							<p className="text-muted-foreground text-xs">
								Account is ready to log in immediately (no verify link needed).
							</p>
						</div>
						<Switch
							checked={sendCredentialsEmail}
							id="emp-send-email"
							onCheckedChange={onSendCredentialsEmailChange}
						/>
					</div>
				</div>
			) : null}
		</div>
	);
}
