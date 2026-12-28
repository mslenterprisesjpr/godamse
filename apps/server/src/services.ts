import { createAuth } from "@godamse/auth";
import { createDb } from "@godamse/db";
import { ENV } from "./env.server";
import {
	sendOrganizationInvitationEmail,
	sendVerificationEmail,
} from "./lib/email";

export const db = await createDb(ENV);
export const auth = createAuth(ENV, db, {
	onSendInvitationEmail: sendOrganizationInvitationEmail,
	onSendVerificationEmail: sendVerificationEmail,
});
