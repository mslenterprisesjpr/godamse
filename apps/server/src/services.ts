import { createAuth } from "@godamse/auth";
import { createDb } from "@godamse/db";
import { ENV } from "./env.server";
import {
	sendOrganizationInvitationEmail,
	sendPasswordResetEmail,
	sendVerificationEmail,
} from "./lib/email";

export const db = await createDb(ENV);
export const auth = createAuth(ENV, db, {
	onSendInvitationEmail: sendOrganizationInvitationEmail,
	onSendResetPasswordEmail: sendPasswordResetEmail,
	onSendVerificationEmail: sendVerificationEmail,
});
