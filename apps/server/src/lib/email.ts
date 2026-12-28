import type {
	InvitationEmailPayload,
	PasswordResetEmailPayload,
	VerificationEmailPayload,
} from "@godamse/auth";
import { log } from "evlog";
import { Resend } from "resend";
import { ENV } from "../env.server";

const HTML_ESCAPE_MAP: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};
const HTML_ESCAPE_PATTERN = /[&<>"']/gu;

const escapeHtml = (value: string): string =>
	value.replace(HTML_ESCAPE_PATTERN, (char) => HTML_ESCAPE_MAP[char] ?? char);

const getResendClient = (): Resend | null => {
	const apiKey = ENV.RESEND_API_KEY?.trim();
	if (!apiKey) {
		return null;
	}
	return new Resend(apiKey);
};

type SendEmailParams = {
	devFallbackPayload: Record<string, string>;
	event: string;
	html: string;
	subject: string;
	text: string;
	to: string;
};

const sendEmail = async ({
	devFallbackPayload,
	event,
	html,
	subject,
	text,
	to,
}: SendEmailParams): Promise<void> => {
	const resend = getResendClient();
	if (!resend) {
		if (ENV.NODE_ENV === "production") {
			throw new Error(
				"RESEND_API_KEY is required to send emails in production"
			);
		}
		log.warn({
			event: `${event}.skipped_no_api_key`,
			to,
			...devFallbackPayload,
		});
		return;
	}

	const { data, error } = await resend.emails.send({
		from: ENV.RESEND_FROM_EMAIL,
		to,
		subject,
		html,
		text,
	});

	if (error) {
		log.error({
			event: `${event}.failed`,
			to,
			reason: error.message,
		});
		throw new Error(`Failed to send email via Resend: ${error.message}`);
	}

	log.info({
		event: `${event}.sent`,
		to,
		emailId: data?.id ?? null,
	});
};

const renderEmailLayout = (params: {
	actionLabel: string;
	actionUrl: string;
	bodyHtml: string;
	footerNote: string;
	heading: string;
}): string => {
	const safeHeading = escapeHtml(params.heading);
	const safeActionLabel = escapeHtml(params.actionLabel);
	const safeActionUrl = escapeHtml(params.actionUrl);
	const safeFooterNote = escapeHtml(params.footerNote);

	return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px 0;">
        <p style="margin:0 0 16px;font-size:13px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#52525b;">GodamSe</p>
        <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:700;color:#09090b;">${safeHeading}</h1>
        <div style="font-size:15px;line-height:1.6;color:#3f3f46;">${params.bodyHtml}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 32px;">
        <a href="${safeActionUrl}" style="display:inline-block;padding:12px 24px;background-color:#18181b;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;">${safeActionLabel}</a>
      </td>
    </tr>
    <tr>
      <td style="padding:0 32px 28px;border-top:1px solid #f4f4f5;">
        <p style="margin:16px 0 8px;font-size:12px;line-height:1.5;color:#71717a;">Or copy and paste this link into your browser:</p>
        <p style="margin:0 0 12px;font-size:12px;line-height:1.5;word-break:break-all;color:#3f3f46;">${safeActionUrl}</p>
        <p style="margin:0;font-size:12px;line-height:1.5;color:#71717a;">${safeFooterNote}</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

export const sendVerificationEmail = async (
	payload: VerificationEmailPayload
): Promise<void> => {
	const safeName = escapeHtml(payload.name || "there");
	const html = renderEmailLayout({
		heading: "Verify your email address",
		bodyHtml: `<p style="margin:0;">Hi ${safeName}, please confirm your email address to activate your GodamSe account and sign in securely.</p>`,
		actionLabel: "Verify Email",
		actionUrl: payload.url,
		footerNote:
			"If you did not create a GodamSe account, you can safely ignore this email.",
	});
	const text = [
		`Hi ${payload.name || "there"},`,
		"",
		"Please verify your email address to activate your GodamSe account:",
		payload.url,
		"",
		"If you did not create a GodamSe account, you can safely ignore this email.",
	].join("\n");

	await sendEmail({
		event: "auth.verification.email",
		to: payload.email,
		subject: "Verify your GodamSe email address",
		html,
		text,
		devFallbackPayload: { verificationUrl: payload.url },
	});
};

export const sendPasswordResetEmail = async (
	payload: PasswordResetEmailPayload
): Promise<void> => {
	const safeName = escapeHtml(payload.name || "there");
	const html = renderEmailLayout({
		heading: "Reset your password",
		bodyHtml: `<p style="margin:0;">Hi ${safeName}, we received a request to reset your GodamSe password. Click the button below to choose a new password. This link expires in 1 hour.</p>`,
		actionLabel: "Reset Password",
		actionUrl: payload.url,
		footerNote:
			"If you did not request a password reset, you can safely ignore this email. Your current password will remain unchanged.",
	});
	const text = [
		`Hi ${payload.name || "there"},`,
		"",
		"We received a request to reset your GodamSe password. Use the link below (valid for 1 hour):",
		payload.url,
		"",
		"If you did not request a password reset, you can safely ignore this email.",
	].join("\n");

	await sendEmail({
		event: "auth.password_reset.email",
		to: payload.email,
		subject: "Reset your GodamSe password",
		html,
		text,
		devFallbackPayload: { resetUrl: payload.url },
	});
};

export type EmployeeCredentialsEmailPayload = {
	email: string;
	employeeName: string;
	loginUrl: string;
	organizationName: string;
	password: string;
	roleLabel: string;
	warehouseName?: string | null;
};

export const sendEmployeeCredentialsEmail = async (
	payload: EmployeeCredentialsEmailPayload
): Promise<boolean> => {
	const safeName = escapeHtml(payload.employeeName);
	const safeOrg = escapeHtml(payload.organizationName);
	const safeEmail = escapeHtml(payload.email);
	const safePassword = escapeHtml(payload.password);
	const safeRole = escapeHtml(payload.roleLabel);
	const warehouseLineHtml = payload.warehouseName
		? `<p style="margin:6px 0 0;"><strong>Warehouse:</strong> ${escapeHtml(payload.warehouseName)}</p>`
		: "";

	const html = renderEmailLayout({
		heading: `Your ${payload.organizationName} login is ready`,
		bodyHtml: [
			`<p style="margin:0 0 12px;">Hi ${safeName}, your account on <strong>${safeOrg}</strong> has been created. Use the details below to sign in:</p>`,
			`<div style="padding:14px 16px;background:#f4f4f5;border:1px solid #e4e4e7;border-radius:10px;font-size:14px;">`,
			`<p style="margin:0;"><strong>Email:</strong> ${safeEmail}</p>`,
			`<p style="margin:6px 0 0;"><strong>Password:</strong> <code style="font-family:monospace;">${safePassword}</code></p>`,
			`<p style="margin:6px 0 0;"><strong>Role:</strong> ${safeRole}</p>`,
			warehouseLineHtml,
			"</div>",
		].join(""),
		actionLabel: "Sign In to GodamSe",
		actionUrl: payload.loginUrl,
		footerNote:
			"Keep these details private. You can change your password anytime using 'Forgot password?' on the sign-in page.",
	});

	const text = [
		`Hi ${payload.employeeName},`,
		"",
		`Your GodamSe account for ${payload.organizationName} is ready:`,
		`Login URL: ${payload.loginUrl}`,
		`Email: ${payload.email}`,
		`Password: ${payload.password}`,
		`Role: ${payload.roleLabel}`,
		payload.warehouseName ? `Warehouse: ${payload.warehouseName}` : null,
		"",
		"Keep these details private. You can reset your password anytime using 'Forgot password?' on the sign-in page.",
	]
		.filter((line): line is string => line !== null)
		.join("\n");

	const resend = getResendClient();
	if (!resend) {
		if (ENV.NODE_ENV === "production") {
			throw new Error(
				"RESEND_API_KEY is required to send emails in production"
			);
		}
		log.warn({
			event: "employee.credentials.email.skipped_no_api_key",
			to: payload.email,
			organizationName: payload.organizationName,
		});
		return false;
	}

	const { data, error } = await resend.emails.send({
		from: ENV.RESEND_FROM_EMAIL,
		to: payload.email,
		subject: `Your ${payload.organizationName} login details — GodamSe`,
		html,
		text,
	});

	if (error) {
		log.error({
			event: "employee.credentials.email.failed",
			to: payload.email,
			organizationName: payload.organizationName,
			reason: error.message,
		});
		throw new Error(`Failed to send credentials email: ${error.message}`);
	}

	log.info({
		event: "employee.credentials.email.sent",
		to: payload.email,
		organizationName: payload.organizationName,
		emailId: data?.id ?? null,
	});
	return true;
};

export const sendOrganizationInvitationEmail = async (
	payload: InvitationEmailPayload
): Promise<void> => {
	const inviteUrl = `${ENV.CORS_ORIGIN}/accept-invitation/${payload.invitationId}`;
	const safeInviter = escapeHtml(payload.inviterName);
	const safeOrg = escapeHtml(payload.organizationName);
	const safeRole = escapeHtml(payload.role);
	const html = renderEmailLayout({
		heading: `Join ${payload.organizationName} on GodamSe`,
		bodyHtml: `<p style="margin:0;"><strong>${safeInviter}</strong> invited you to join <strong>${safeOrg}</strong> as <strong>${safeRole}</strong>. Accept the invitation below to access your workspace.</p>`,
		actionLabel: "Accept Invitation",
		actionUrl: inviteUrl,
		footerNote:
			"You must sign in or sign up and verify this exact email address to accept the invitation.",
	});
	const text = [
		`${payload.inviterName} invited you to join ${payload.organizationName} on GodamSe as ${payload.role}.`,
		"",
		"Accept your invitation:",
		inviteUrl,
		"",
		"Sign in or sign up and verify this email address to join the organization.",
	].join("\n");

	await sendEmail({
		event: "organization.invitation.email",
		to: payload.email,
		subject: `Invitation to join ${payload.organizationName} on GodamSe`,
		html,
		text,
		devFallbackPayload: {
			organizationName: payload.organizationName,
			role: payload.role,
			inviteUrl,
		},
	});
};
