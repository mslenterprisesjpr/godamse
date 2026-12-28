"use client";

import {
	Alert,
	AlertDescription,
	AlertTitle,
} from "@godamse/ui/components/alert";
import { Button } from "@godamse/ui/components/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@godamse/ui/components/card";
import { MailWarningIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import Loader from "@/components/loader";
import { authClient } from "@/lib/auth-client";

const getAbsoluteCallbackUrl = (path: string): string =>
	typeof window === "undefined"
		? path
		: new URL(path, window.location.origin).toString();

export default function AcceptInvitationPage() {
	const params = useParams<{ id: string }>();
	const router = useRouter();
	const { data: session, isPending } = authClient.useSession();
	const [isAccepting, setIsAccepting] = useState(false);
	const [isResending, setIsResending] = useState(false);

	const invitationId = params.id;
	const invitePath = `/accept-invitation/${invitationId}`;

	const handleResendVerification = async () => {
		if (!session?.user?.email) {
			return;
		}
		setIsResending(true);
		const { error } = await authClient.sendVerificationEmail({
			email: session.user.email,
			callbackURL: getAbsoluteCallbackUrl(invitePath),
		});
		setIsResending(false);

		if (error) {
			toast.error(error.message ?? "Could not send verification email");
			return;
		}
		toast.success("Verification email sent");
	};

	const handleAccept = async () => {
		setIsAccepting(true);
		const { data, error } = await authClient.organization.acceptInvitation({
			invitationId,
		});
		setIsAccepting(false);

		if (error) {
			toast.error(error.message ?? "Could not accept invitation");
			return;
		}

		if (data?.member?.organizationId) {
			await authClient.organization.setActive({
				organizationId: data.member.organizationId,
			});
		}

		toast.success("Invitation accepted");
		router.push("/dashboard" as Route);
		router.refresh();
	};

	if (isPending) {
		return <Loader />;
	}

	if (!session?.user) {
		return (
			<div className="mx-auto mt-16 max-w-md p-6">
				<Card>
					<CardHeader>
						<CardTitle>Sign in to accept invite</CardTitle>
						<CardDescription>
							Sign in or create an account with the invited email address to
							join the organization.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Button
							className="w-full"
							nativeButton={false}
							render={<Link href={`/login?next=${invitePath}`} />}
						>
							Continue to Sign In
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	const isEmailVerified = Boolean(session.user.emailVerified);

	return (
		<div className="mx-auto mt-16 max-w-md p-6">
			<Card>
				<CardHeader>
					<CardTitle>Organization Invitation</CardTitle>
					<CardDescription>
						You are signed in as {session.user.email}. Click below to join this
						organization.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{isEmailVerified ? null : (
						<Alert>
							<MailWarningIcon />
							<AlertTitle>Verify your email first</AlertTitle>
							<AlertDescription className="space-y-2">
								<p>
									Please verify {session.user.email} before accepting this
									invitation.
								</p>
								<Button
									disabled={isResending}
									onClick={handleResendVerification}
									size="sm"
									type="button"
									variant="outline"
								>
									{isResending ? "Sending..." : "Send Verification Email"}
								</Button>
							</AlertDescription>
						</Alert>
					)}
					<Button
						className="w-full"
						disabled={isAccepting || !isEmailVerified}
						onClick={handleAccept}
						type="button"
					>
						{isAccepting ? "Joining..." : "Accept Invitation"}
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
