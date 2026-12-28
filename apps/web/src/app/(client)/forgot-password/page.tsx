"use client";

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
import { MailCheckIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";

const forgotPasswordSchema = z.object({
	email: z.email("Enter a valid email address"),
});

const getResetRedirectUrl = (email: string): string => {
	const path = `/reset-password?email=${encodeURIComponent(email)}`;
	return typeof window === "undefined"
		? path
		: new URL(path, window.location.origin).toString();
};

export default function ForgotPasswordPage() {
	const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

	const form = useForm({
		defaultValues: { email: "" },
		onSubmit: async ({ value }) => {
			const { error } = await authClient.requestPasswordReset({
				email: value.email,
				redirectTo: getResetRedirectUrl(value.email),
			});

			if (error) {
				toast.error(error.message || "Could not send reset email");
				return;
			}

			setSubmittedEmail(value.email);
			toast.success("If an account exists, a reset link has been sent.");
		},
		validators: {
			onSubmit: forgotPasswordSchema,
		},
	});

	if (submittedEmail) {
		return (
			<div className="mx-auto mt-16 w-full max-w-md p-6">
				<Card>
					<CardHeader className="items-center text-center">
						<span className="bg-muted mb-2 flex size-12 items-center justify-center rounded-2xl">
							<MailCheckIcon className="size-6" />
						</span>
						<CardTitle className="text-2xl">Check your email</CardTitle>
						<CardDescription>
							If an account exists for{" "}
							<span className="text-foreground font-medium">
								{submittedEmail}
							</span>
							, we sent a password reset link. The link expires in 1 hour.
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							className="w-full"
							onClick={() => setSubmittedEmail(null)}
							type="button"
							variant="outline"
						>
							Try another email
						</Button>
						<Button
							className="w-full"
							nativeButton={false}
							render={<Link href="/login" />}
							variant="ghost"
						>
							Back to Sign In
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
					<CardTitle className="text-2xl">Forgot Password</CardTitle>
					<CardDescription>
						Enter your account email and we will send you a password reset link.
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
										placeholder="you@example.com"
										type="email"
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
									{isSubmitting ? "Sending..." : "Send Reset Link"}
								</Button>
							)}
						</form.Subscribe>
					</form>

					<div className="mt-4 text-center">
						<Button
							nativeButton={false}
							render={<Link href="/login" />}
							variant="link"
						>
							Back to Sign In
						</Button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
