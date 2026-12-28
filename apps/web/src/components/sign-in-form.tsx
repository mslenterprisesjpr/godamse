"use client";

import {
	Alert,
	AlertDescription,
	AlertTitle,
} from "@godamse/ui/components/alert";
import { Button } from "@godamse/ui/components/button";
import { Input } from "@godamse/ui/components/input";
import { Label } from "@godamse/ui/components/label";
import { useForm } from "@tanstack/react-form";
import { MailWarningIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";
import Loader from "./loader";

type SignInFormProps = {
	onSwitchToSignUp: () => void;
	redirectTo?: string;
};

const signInSchema = z.object({
	email: z.email("Invalid email address"),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

const getAbsoluteCallbackUrl = (path: string): string =>
	typeof window === "undefined"
		? path
		: new URL(path, window.location.origin).toString();

const isUnverifiedEmailError = (error: {
	code?: string;
	message?: string;
	status?: number;
}): boolean =>
	error.code === "EMAIL_NOT_VERIFIED" ||
	error.status === 403 ||
	Boolean(error.message?.toLowerCase().includes("not verified"));

export default function SignInForm({
	onSwitchToSignUp,
	redirectTo = "/dashboard",
}: SignInFormProps) {
	const router = useRouter();
	const { isPending } = authClient.useSession();
	const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
	const [isResending, setIsResending] = useState(false);

	const handleResend = async () => {
		if (!unverifiedEmail) {
			return;
		}
		setIsResending(true);
		const { error } = await authClient.sendVerificationEmail({
			email: unverifiedEmail,
			callbackURL: getAbsoluteCallbackUrl(redirectTo),
		});
		setIsResending(false);

		if (error) {
			toast.error(error.message || "Could not resend verification email");
			return;
		}
		toast.success("Verification email resent");
	};

	const form = useForm({
		defaultValues: {
			email: "",
			password: "",
		},
		onSubmit: async ({ value }) => {
			setUnverifiedEmail(null);
			await authClient.signIn.email(
				{
					email: value.email,
					password: value.password,
					callbackURL: getAbsoluteCallbackUrl(redirectTo),
				},
				{
					onSuccess: () => {
						router.push(redirectTo as Route);
						router.refresh();
						toast.success("Sign in successful");
					},
					onError: (ctx) => {
						if (isUnverifiedEmailError(ctx.error)) {
							setUnverifiedEmail(value.email);
							toast.error(
								"Please verify your email address. We sent you a verification link."
							);
							return;
						}
						toast.error(ctx.error.message || ctx.error.statusText);
					},
				}
			);
		},
		validators: {
			onSubmit: signInSchema,
		},
	});

	if (isPending) {
		return <Loader />;
	}

	return (
		<div className="mx-auto mt-10 w-full max-w-md p-6">
			<h1 className="mb-6 text-center text-3xl font-bold">Welcome Back</h1>

			{unverifiedEmail ? (
				<Alert className="mb-4">
					<MailWarningIcon />
					<AlertTitle>Email verification required</AlertTitle>
					<AlertDescription className="space-y-2">
						<p>
							A verification link was sent to{" "}
							<span className="font-medium">{unverifiedEmail}</span>. Verify
							your email before signing in.
						</p>
						<Button
							disabled={isResending}
							onClick={handleResend}
							size="sm"
							type="button"
							variant="outline"
						>
							{isResending ? "Sending..." : "Resend Verification Email"}
						</Button>
					</AlertDescription>
				</Alert>
			) : null}

			<form
				className="space-y-4"
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					form.handleSubmit();
				}}
			>
				<form.Field name="email">
					{(field) => (
						<div className="space-y-2">
							<Label htmlFor={field.name}>Email</Label>
							<Input
								autoComplete="email"
								id={field.name}
								name={field.name}
								onBlur={field.handleBlur}
								onChange={(e) => field.handleChange(e.target.value)}
								type="email"
								value={field.state.value}
							/>
							{field.state.meta.errors.map((error) => (
								<p className="text-sm text-red-500" key={error?.message}>
									{error?.message}
								</p>
							))}
						</div>
					)}
				</form.Field>

				<form.Field name="password">
					{(field) => (
						<div className="space-y-2">
							<div className="flex items-center justify-between gap-2">
								<Label htmlFor={field.name}>Password</Label>
								<Link
									className="text-muted-foreground hover:text-foreground text-xs underline-offset-4 hover:underline"
									href="/forgot-password"
								>
									Forgot password?
								</Link>
							</div>
							<Input
								autoComplete="current-password"
								id={field.name}
								name={field.name}
								onBlur={field.handleBlur}
								onChange={(e) => field.handleChange(e.target.value)}
								type="password"
								value={field.state.value}
							/>
							{field.state.meta.errors.map((error) => (
								<p className="text-sm text-red-500" key={error?.message}>
									{error?.message}
								</p>
							))}
						</div>
					)}
				</form.Field>

				<form.Subscribe
					selector={(state) => ({
						canSubmit: state.canSubmit,
						isSubmitting: state.isSubmitting,
					})}
				>
					{({ canSubmit, isSubmitting }) => (
						<Button
							className="w-full"
							disabled={!canSubmit || isSubmitting}
							type="submit"
						>
							{isSubmitting ? "Submitting..." : "Sign In"}
						</Button>
					)}
				</form.Subscribe>
			</form>

			<div className="mt-4 text-center">
				<Button
					className="text-indigo-600 hover:text-indigo-800"
					onClick={onSwitchToSignUp}
					type="button"
					variant="link"
				>
					Need an account? Sign Up
				</Button>
			</div>
		</div>
	);
}
