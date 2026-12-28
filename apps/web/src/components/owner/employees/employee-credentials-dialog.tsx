"use client";

import { Badge } from "@godamse/ui/components/badge";
import { Button } from "@godamse/ui/components/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@godamse/ui/components/dialog";
import {
	CopyIcon,
	MailIcon,
	MessageCircleIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { EmployeeCredentialsShare } from "@/services/employee.service";

type EmployeeCredentialsDialogProps = {
	credentials: EmployeeCredentialsShare | null;
	employeeName: string;
	onClose: () => void;
};

export function EmployeeCredentialsDialog({
	credentials,
	employeeName,
	onClose,
}: EmployeeCredentialsDialogProps) {
	const handleCopy = async () => {
		if (!credentials) {
			return;
		}
		try {
			await navigator.clipboard.writeText(credentials.shareText);
			toast.success("Login credentials copied");
		} catch {
			toast.error("Could not copy automatically — copy manually below");
		}
	};

	return (
		<Dialog
			onOpenChange={(open) => {
				if (!open) {
					onClose();
				}
			}}
			open={Boolean(credentials)}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<ShieldCheckIcon className="text-primary size-5" />
						Login Created — {employeeName}
					</DialogTitle>
					<DialogDescription>
						Share these details now. For security, the password is not shown
						again after closing this popup.
					</DialogDescription>
				</DialogHeader>

				{credentials ? (
					<div className="space-y-4">
						<div className="flex items-center gap-2">
							{credentials.emailSent ? (
								<Badge variant="default">
									Credentials emailed automatically
								</Badge>
							) : (
								<Badge variant="secondary">
									{credentials.emailError
										? "Email failed — share manually"
										: "Ready to share"}
								</Badge>
							)}
						</div>

						<div className="bg-muted/50 space-y-2 rounded-xl border p-3 text-sm">
							<div>
								<p className="text-muted-foreground text-xs">Login URL</p>
								<p className="font-medium break-all">{credentials.loginUrl}</p>
							</div>
							<div>
								<p className="text-muted-foreground text-xs">Email</p>
								<p className="font-medium">{credentials.email}</p>
							</div>
							<div>
								<p className="text-muted-foreground text-xs">Password</p>
								<p className="font-mono font-semibold">
									{credentials.password}
								</p>
							</div>
						</div>

						<div className="grid gap-2 sm:grid-cols-3">
							<Button onClick={handleCopy} type="button" variant="outline">
								<CopyIcon />
								Copy
							</Button>
							<Button
								nativeButton={false}
								render={
									<a
										href={credentials.whatsappUrl}
										rel="noopener noreferrer"
										target="_blank"
									/>
								}
							>
								<MessageCircleIcon />
								WhatsApp
							</Button>
							<Button
								nativeButton={false}
								render={<a href={credentials.mailtoUrl} />}
								variant="outline"
							>
								<MailIcon />
								Email App
							</Button>
						</div>
					</div>
				) : null}

				<DialogFooter>
					<Button onClick={onClose} type="button" variant="secondary">
						Done
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
