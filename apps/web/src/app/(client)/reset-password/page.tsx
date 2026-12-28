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
import { Input } from "@godamse/ui/components/input";
import { Label } from "@godamse/ui/components/label";
import { useForm } from "@tanstack/react-form";
import { AlertCircleIcon, CheckCircle2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import z from "zod";
import Loader from "@/components/loader";
import { authClient } from "@/lib/auth-client";

const resetPasswordSchema = z
	.object({
		newPassword: z.string().min(8, "Password must be at least 8 characters"),
		confirmPassword: z.string().min(8, "Confirm your new password"),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "Passwords do not match",
		path: ["confirmPassword"],
	});

function ResetPasswordContent() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const token = searchParams.get("token");
	const email = searchParams.get("email")?.trim() ?? "";
	const urlError = searchParams.get("error");
	const [isSuccess, setIsSuccess] = useState(false);

	const form = useForm({
		defaultValues: {
			newPassword: "",
			confirmPassword: "",
		},
		onSubmit: async ({ value }) => {
			if (!token) {
				toast.error("Reset token is missing");
				return;
			}

			const { error } = await authClient.resetPassword({
				newPassword: value.newPassword,
				token,
			});

			if (error) {
				toast.error(error.message || "Could not reset password");
				return;
			}

			if (email) {
				const { error: signInError } = await authClient.signIn.email({
					email,
					password: value.newPassword,
				});
				if (!signInError) {
					toast.success("Password updated and signed in");
					router.push("/dashboard");
					router.refresh();
					return;
				}
			}

			setIsSuccess(true);
			toast.success("Password updated successfully");
		},
		validators: {
			onSubmit: resetPasswordSchema,
		},
	});

	if (isSuccess) {
		return (
			<div className="mx-auto mt-16 w-full max-w-md p-6">
				<Card>
					<CardHeader className="items-center text-center">
						<span className="bg-muted mb-2 flex size-12 items-center justify-center rounded-2xl">
							<CheckCircle2Icon className="size-6" />
						</span>
						<CardTitle className="text-2xl">Password updated</CardTitle>
						<CardDescription>
							Your password has been reset and existing sessions were signed out
							for security. Sign in with your new password.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Button
							className="w-full"
							nativeButton={false}
							render={<Link href="/login" />}
						>
							Sign In
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (urlError || !token) {
		return (
			<div className="mx-auto mt-16 w-full max-w-md p-6">
				<Card>
					<CardHeader>
						<CardTitle className="text-2xl">Invalid or expired link</CardTitle>
						<CardDescription>
							Request a new password reset link to continue.
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<Alert variant="destructive">
							<AlertCircleIcon />
							<AlertTitle>Cannot reset password</AlertTitle>
							<AlertDescription>
								{urlError === "INVALID_TOKEN"
									? "This reset link is invalid or has already expired."
									: "The password reset token is missing from this URL."}
							</AlertDescription>
						</Alert>
						<Button
							className="w-full"
							nativeButton={false}
							render={<Link href="/forgot-password" />}
						>
							Request New Reset Link
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="mx-auto mt-16 w-full max-w-md p-6">
			<Card>
				<CardHeader>
					<CardTitle className="text-2xl">Set New Password</CardTitle>
					<CardDescription>
						Choose a strong password (at least 8 characters).
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form
						className="space-y-4"
						onSubmit={(e) => {
							e.preventDefault();
							e.stopPropagation();
							form.handleSubmit();
						}}
					>
						<form.Field name="newPassword">
							{(field) => (
								<div className="space-y-2">
									<Label htmlFor={field.name}>New Password</Label>
									<Input
										autoComplete="new-password"
										id={field.name}
										name={field.name}
										onBlur={field.handleBlur}
										onChange={(e) => field.handleChange(e.target.value)}
										type="password"
										value={field.state.value}
									/>
									{field.state.meta.errors.map((error) => (
										<p
											className="text-destructive text-sm"
											key={error?.message}
										>
											{error?.message}
										</p>
									))}
								</div>
							)}
						</form.Field>

						<form.Field name="confirmPassword">
							{(field) => (
								<div className="space-y-2">
									<Label htmlFor={field.name}>Confirm New Password</Label>
									<Input
										autoComplete="new-password"
										id={field.name}
										name={field.name}
										onBlur={field.handleBlur}
										onChange={(e) => field.handleChange(e.target.value)}
										type="password"
										value={field.state.value}
									/>
									{field.state.meta.errors.map((error) => (
										<p
											className="text-destructive text-sm"
											key={error?.message}
										>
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
									{isSubmitting ? "Updating..." : "Update Password"}
								</Button>
							)}
						</form.Subscribe>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}

export default function ResetPasswordPage() {
	return (
		<Suspense fallback={<Loader />}>
			<ResetPasswordContent />
		</Suspense>
	);
}
