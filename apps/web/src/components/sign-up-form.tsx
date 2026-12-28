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
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";
import Loader from "./loader";

type SignUpFormProps = {
	onSwitchToSignIn: () => void;
	redirectTo?: string;
};

const signUpSchema = z.object({
	name: z.string().min(2, "Name must be at least 2 characters"),
	email: z.email("Invalid email address"),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

const getAbsoluteCallbackUrl = (path: string): string =>
	typeof window === "undefined"
		? path
		: new URL(path, window.location.origin).toString();

export default function SignUpForm({
	onSwitchToSignIn,
	redirectTo = "/dashboard",
}: SignUpFormProps) {
	const router = useRouter();
	const { isPending } = authClient.useSession();
	const [pendingEmail, setPendingEmail] = useState<string | null>(null);
	const [isResending, setIsResending] = useState(false);

	const handleResend = async () => {
		if (!pendingEmail) {
			return;
		}
		setIsResending(true);
		const { error } = await authClient.sendVerificationEmail({
			email: pendingEmail,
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
			name: "",
		},
		onSubmit: async ({ value }) => {
			await authClient.signUp.email(
				{
					email: value.email,
					password: value.password,
					name: value.name,
					callbackURL: getAbsoluteCallbackUrl(redirectTo),
				},
				{
					onSuccess: ({ data }) => {
						const needsVerification = data?.user && !data.user.emailVerified;
						if (needsVerification) {
							setPendingEmail(value.email);
							toast.success(
								"Account created. Please verify your email to continue."
							);
							return;
						}
						router.push(redirectTo as Route);
						router.refresh();
						toast.success("Sign up successful");
					},
					onError: (error) => {
						toast.error(error.error.message || error.error.statusText);
					},
				}
			);
		},
		validators: {
			onSubmit: signUpSchema,
		},
	});

	if (isPending) {
		return <Loader />;
	}

	if (pendingEmail) {
		return (
			<div className="mx-auto mt-10 w-full max-w-md p-6">
				<Card>
					<CardHeader className="items-center text-center">
						<span className="bg-muted mb-2 flex size-12 items-center justify-center rounded-2xl">
							<MailCheckIcon className="size-6" />
						</span>
						<CardTitle className="text-2xl">Verify your email</CardTitle>
						<CardDescription>
							We sent a verification link to{" "}
							<span className="text-foreground font-medium">
								{pendingEmail}
							</span>
							. Open the link to activate your account and sign in.
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							className="w-full"
							disabled={isResending}
							onClick={handleResend}
							type="button"
							variant="outline"
						>
							{isResending ? "Sending..." : "Resend Verification Email"}
						</Button>
						<Button
							className="w-full"
							onClick={onSwitchToSignIn}
							type="button"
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
		<div className="mx-auto mt-10 w-full max-w-md p-6">
			<h1 className="mb-6 text-center text-3xl font-bold">Create Account</h1>

			<form
				className="space-y-4"
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					form.handleSubmit();
				}}
			>
				<form.Field name="name">
					{(field) => (
						<div className="space-y-2">
							<Label htmlFor={field.name}>Name</Label>
							<Input
								autoComplete="name"
								id={field.name}
								name={field.name}
								onBlur={field.handleBlur}
								onChange={(e) => field.handleChange(e.target.value)}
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
							<Label htmlFor={field.name}>Password</Label>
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
							{isSubmitting ? "Submitting..." : "Sign Up"}
						</Button>
					)}
				</form.Subscribe>
			</form>

			<div className="mt-4 text-center">
				<Button
					className="text-indigo-600 hover:text-indigo-800"
					onClick={onSwitchToSignIn}
					type="button"
					variant="link"
				>
					Already have an account? Sign In
				</Button>
			</div>
		</div>
	);
}
