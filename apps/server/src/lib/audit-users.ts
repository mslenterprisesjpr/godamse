import { mongoose } from "@godamse/db";

type AuditRow = {
	createdBy?: string | null;
	deletedBy?: string | null;
	updatedBy?: string | null;
};

type WithAuditNames<T extends AuditRow> = T & {
	createdByName: string | null;
	deletedByName: string | null;
	updatedByName: string | null;
};

const resolveUserLabel = (user: Record<string, unknown>): string => {
	if (typeof user.name === "string" && user.name.trim()) {
		return user.name.trim();
	}
	if (typeof user.email === "string" && user.email.trim()) {
		return user.email.trim();
	}
	return "";
};

export const attachAuditUserNames = async <T extends AuditRow>(
	rows: T[]
): Promise<WithAuditNames<T>[]> => {
	const userIds = new Set<string>();
	for (const row of rows) {
		if (row.createdBy) {
			userIds.add(row.createdBy);
		}
		if (row.updatedBy) {
			userIds.add(row.updatedBy);
		}
		if (row.deletedBy) {
			userIds.add(row.deletedBy);
		}
	}

	const userMap = new Map<string, string>();
	const { db } = mongoose.connection;
	if (db && userIds.size > 0) {
		const users = await db
			.collection("user")
			.find({ _id: { $in: [...userIds] } } as Record<string, unknown>, {
				projection: { name: 1, email: 1 },
			})
			.toArray();
		for (const user of users) {
			const label = resolveUserLabel(user);
			if (label) {
				userMap.set(String(user._id), label);
			}
		}
	}

	return rows.map((row) => ({
		...row,
		createdByName: row.createdBy ? (userMap.get(row.createdBy) ?? null) : null,
		updatedByName: row.updatedBy ? (userMap.get(row.updatedBy) ?? null) : null,
		deletedByName: row.deletedBy ? (userMap.get(row.deletedBy) ?? null) : null,
	}));
};
