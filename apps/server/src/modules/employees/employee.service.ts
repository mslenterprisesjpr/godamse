import type { ClientSession } from "@godamse/db";
import { mongoose } from "@godamse/db";
import { Employee } from "@godamse/db/models/employee.model";
import { EmployeeWarehouse } from "@godamse/db/models/employee-warehouse.model";
import { Warehouse } from "@godamse/db/models/warehouse.model";
import { generateId, toGeoPoint } from "@godamse/utils";
import { hashPassword } from "better-auth/crypto";
import { HTTPException } from "hono/http-exception";
import { ENV } from "../../env.server";
import { attachAuditUserNames } from "../../lib/audit-users";
import { sendEmployeeCredentialsEmail } from "../../lib/email";
import { escapeRegex } from "../../lib/regex";
import type {
	AssignEmployeeWarehouseInput,
	CreateEmployeeInput,
	ListEmployeesQuery,
	ListWarehouseStaffQuery,
	TransferEmployeeInput,
	UpdateEmployeeInput,
} from "../../schemas/employee.schema";
import { getMemberOrgRole } from "../access/access.service";

const NON_DIGITS_REGEX = /\D/gu;

const WAREHOUSE_ROLE_LABELS: Record<string, string> = {
	MANAGER: "Manager",
	SALESPERSON: "Sales Person",
	DRIVER: "Driver",
	WORKER: "Worker",
};

const normalizeWhatsappPhone = (phone?: string | null): string => {
	if (!phone) {
		return "";
	}
	const digits = phone.replace(NON_DIGITS_REGEX, "");
	if (digits.length === 10) {
		return `91${digits}`;
	}
	return digits;
};

const buildCredentialsSharePayload = (params: {
	email: string;
	employeeName: string;
	organizationName: string;
	password: string;
	phone?: string | null;
	roleLabel: string;
	warehouseName?: string | null;
}) => {
	const loginUrl = `${ENV.CORS_ORIGIN}/login`;
	const lines = [
		`*${params.organizationName} — Login Details*`,
		`Hi ${params.employeeName},`,
		`Role: ${params.roleLabel}`,
		params.warehouseName ? `Warehouse: ${params.warehouseName}` : null,
		"",
		`Login URL: ${loginUrl}`,
		`Email: ${params.email}`,
		`Password: ${params.password}`,
		"",
		"Please keep these details private. You can reset your password anytime from 'Forgot password?'.",
	].filter((line): line is string => line !== null);

	const shareText = lines.join("\n");
	const phoneDigits = normalizeWhatsappPhone(params.phone);
	const whatsappUrl = phoneDigits
		? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(shareText)}`
		: `https://wa.me/?text=${encodeURIComponent(shareText)}`;
	const mailSubject = `Your ${params.organizationName} login details — GodamSe`;
	const mailtoUrl = `mailto:${encodeURIComponent(params.email)}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(shareText.replaceAll("*", ""))}`;

	return {
		loginUrl,
		email: params.email,
		password: params.password,
		shareText,
		whatsappUrl,
		mailtoUrl,
	};
};

const provisionStaffLoginInTx = async (
	params: {
		email: string;
		name: string;
		orgId: string;
		orgRole: "admin" | "member";
		passwordHash: string;
	},
	session: ClientSession
): Promise<{ organizationName: string; userId: string }> => {
	const { db } = mongoose.connection;
	if (!db) {
		throw new HTTPException(500, {
			message: "Database connection unavailable",
		});
	}

	const existingUser = await db
		.collection("user")
		.findOne({ email: params.email }, { session, projection: { _id: 1 } });
	if (existingUser) {
		throw new HTTPException(409, {
			message:
				"An account with this email already exists. Invite them from Organizations & Invites or link an existing member.",
		});
	}

	const orgDoc = await db
		.collection("organization")
		.findOne({ _id: params.orgId } as Record<string, unknown>, {
			session,
			projection: { name: 1 },
		});
	const organizationName =
		orgDoc && typeof orgDoc.name === "string" ? orgDoc.name : "GodamSe";

	const userId = generateId();
	const now = new Date();

	await db.collection("user").insertOne(
		{
			_id: userId,
			name: params.name,
			email: params.email,
			emailVerified: true,
			createdAt: now,
			updatedAt: now,
		} as Record<string, unknown>,
		{ session }
	);

	await db.collection("account").insertOne(
		{
			_id: generateId(),
			accountId: userId,
			providerId: "credential",
			userId,
			password: params.passwordHash,
			createdAt: now,
			updatedAt: now,
		} as Record<string, unknown>,
		{ session }
	);

	await db.collection("member").insertOne(
		{
			_id: generateId(),
			organizationId: params.orgId,
			userId,
			role: params.orgRole,
			createdAt: now,
		} as Record<string, unknown>,
		{ session }
	);

	return { userId, organizationName };
};

const assertOrgMember = async (
	orgId: string,
	userId: string,
	session?: ClientSession
): Promise<void> => {
	const { db } = mongoose.connection;
	if (!db) {
		return;
	}

	const member = await db
		.collection("member")
		.findOne(
			{ organizationId: orgId, userId },
			{ session, projection: { _id: 1 } }
		);

	if (!member) {
		throw new HTTPException(400, {
			message:
				"Selected user is not a member of this organization. Invite them first.",
		});
	}
};

const checkTransferBlockers = async (
	orgId: string,
	employeeId: string,
	fromWarehouseId: string,
	session: ClientSession
): Promise<void> => {
	const { db } = mongoose.connection;
	if (!db) {
		return;
	}

	const openBucket = await db
		.collection("employeeBuckets")
		.findOne(
			{ orgId, warehouseId: fromWarehouseId, employeeId, status: "OPEN" },
			{ session, projection: { _id: 1 } }
		);

	if (openBucket) {
		throw new HTTPException(409, {
			message:
				"Cannot transfer employee: an open bucket with unsold stock exists in the source warehouse",
		});
	}

	const pendingSettlement = await db.collection("employeeSettlements").findOne(
		{
			orgId,
			warehouseId: fromWarehouseId,
			employeeId,
			status: { $in: ["PENDING", "PARTIAL"] },
		},
		{ session, projection: { _id: 1 } }
	);

	if (pendingSettlement) {
		throw new HTTPException(409, {
			message:
				"Cannot transfer employee: pending cash or personal UPI settlement exists in the source warehouse",
		});
	}
};

export const listEmployees = async (
	orgId: string,
	query: ListEmployeesQuery
) => {
	const filter: Record<string, unknown> = { orgId };

	if (!query.includeInactive) {
		filter.isActive = true;
	}

	if (query.search) {
		const pattern = new RegExp(escapeRegex(query.search), "iu");
		filter.$or = [{ name: pattern }, { phone: pattern }];
	}

	const skip = (query.page - 1) * query.limit;
	const [employees, total] = await Promise.all([
		Employee.find(filter)
			.sort({ isActive: -1, name: 1 })
			.skip(skip)
			.limit(query.limit)
			.lean(),
		Employee.countDocuments(filter),
	]);

	const employeeIds = employees.map((emp) => emp._id);
	const activeMappings = await EmployeeWarehouse.find({
		orgId,
		employeeId: { $in: employeeIds },
		isActive: true,
	}).lean();

	const warehouseIds = activeMappings.map((row) => row.warehouseId);
	const warehouses = await Warehouse.find({
		orgId,
		_id: { $in: warehouseIds },
	}).lean();
	const warehouseMap = new Map(warehouses.map((wh) => [wh._id, wh]));

	const mappingsByEmployee = new Map<
		string,
		Array<{
			_id: string;
			assignedAt: Date;
			role: "MANAGER" | "SALESPERSON" | "DRIVER" | "WORKER";
			warehouseCode: string;
			warehouseId: string;
			warehouseName: string;
		}>
	>();

	for (const row of activeMappings) {
		const warehouse = warehouseMap.get(row.warehouseId);
		const existing = mappingsByEmployee.get(row.employeeId) ?? [];
		existing.push({
			_id: row._id,
			warehouseId: row.warehouseId,
			warehouseName: warehouse?.name ?? row.warehouseId,
			warehouseCode: warehouse?.code ?? "",
			role: row.role,
			assignedAt: row.assignedAt,
		});
		mappingsByEmployee.set(row.employeeId, existing);
	}

	const enrichedEmployees = await attachAuditUserNames(employees);
	const items = enrichedEmployees.map((emp) => ({
		...emp,
		activeWarehouses: mappingsByEmployee.get(emp._id) ?? [],
	}));

	return { items, total, page: query.page, limit: query.limit };
};

export const getEmployeeById = async (orgId: string, id: string) => {
	const employee = await Employee.findOne({ _id: id, orgId }).lean();
	if (!employee) {
		throw new HTTPException(404, { message: "Employee not found" });
	}

	const mappings = await EmployeeWarehouse.find({ orgId, employeeId: id })
		.sort({ isActive: -1, assignedAt: -1 })
		.lean();
	const warehouseIds = mappings.map((row) => row.warehouseId);
	const warehouses = await Warehouse.find({
		orgId,
		_id: { $in: warehouseIds },
	}).lean();
	const warehouseMap = new Map(warehouses.map((wh) => [wh._id, wh]));

	return {
		...employee,
		warehouses: mappings.map((row) => ({
			...row,
			warehouse: warehouseMap.get(row.warehouseId) ?? null,
		})),
	};
};

export const createEmployee = async (
	orgId: string,
	input: CreateEmployeeInput,
	actorUserId?: string
) => {
	const { loginAccount } = input;
	if (loginAccount?.orgRole === "admin") {
		const actorRole = actorUserId
			? await getMemberOrgRole(orgId, actorUserId)
			: null;
		if (actorRole !== "owner") {
			throw new HTTPException(403, {
				message: "Only an organization owner can grant Admin access",
			});
		}
	}

	const passwordHash = loginAccount
		? await hashPassword(loginAccount.password)
		: "";

	const session = await mongoose.startSession();
	try {
		let createdId = "";
		let organizationName = "GodamSe";
		let warehouseName: string | null = null;

		const isCreatingOrgAdmin = loginAccount?.orgRole === "admin";
		const initialWarehouseId = isCreatingOrgAdmin
			? undefined
			: input.warehouseId;

		await session.withTransaction(async () => {
			let linkedUserId = input.userId ?? null;

			if (loginAccount) {
				const provisioned = await provisionStaffLoginInTx(
					{
						orgId,
						name: input.name,
						email: loginAccount.email,
						orgRole: loginAccount.orgRole,
						passwordHash,
					},
					session
				);
				({ userId: linkedUserId, organizationName } = provisioned);
			} else if (linkedUserId) {
				await assertOrgMember(orgId, linkedUserId, session);
			}

			if (initialWarehouseId) {
				const warehouse = await Warehouse.findOne({
					_id: initialWarehouseId,
					orgId,
					isActive: true,
				})
					.session(session)
					.lean();

				if (!warehouse) {
					throw new HTTPException(404, {
						message: "Active warehouse not found",
					});
				}
				warehouseName = `${warehouse.name} (${warehouse.code})`;
			}

			const [employee] = await Employee.create(
				[
					{
						orgId,
						name: input.name,
						phone: input.phone,
						userId: linkedUserId,
						createdBy: actorUserId ?? null,
						updatedBy: actorUserId ?? null,
					},
				],
				{ session }
			);

			if (!employee) {
				throw new HTTPException(500, {
					message: "Failed to create employee",
				});
			}

			createdId = employee._id;

			if (initialWarehouseId) {
				await EmployeeWarehouse.create(
					[
						{
							orgId,
							employeeId: employee._id,
							warehouseId: initialWarehouseId,
							role: input.role,
							isActive: true,
							assignedAt: new Date(),
							unassignedAt: null,
							createdBy: actorUserId ?? null,
							updatedBy: actorUserId ?? null,
						},
					],
					{ session }
				);
			}
		});

		const created = await getEmployeeById(orgId, createdId);

		if (!loginAccount) {
			return created;
		}

		let roleLabel = "Member";
		if (isCreatingOrgAdmin) {
			roleLabel = "Admin";
			warehouseName = "All Warehouses";
		} else if (initialWarehouseId) {
			roleLabel = WAREHOUSE_ROLE_LABELS[input.role] ?? input.role;
		}
		const shareBase = buildCredentialsSharePayload({
			organizationName,
			employeeName: input.name,
			email: loginAccount.email,
			password: loginAccount.password,
			phone: input.phone,
			roleLabel,
			warehouseName,
		});

		let emailSent = false;
		let emailError: string | null = null;
		if (loginAccount.sendCredentialsEmail) {
			try {
				emailSent = await sendEmployeeCredentialsEmail({
					organizationName,
					employeeName: input.name,
					email: loginAccount.email,
					password: loginAccount.password,
					loginUrl: shareBase.loginUrl,
					roleLabel,
					warehouseName,
				});
			} catch (error) {
				emailError =
					error instanceof Error ? error.message : "Failed to send email";
			}
		}

		return {
			...created,
			credentialsShare: {
				...shareBase,
				emailSent,
				emailError,
			},
		};
	} finally {
		await session.endSession();
	}
};

export const updateEmployee = async (
	orgId: string,
	id: string,
	input: UpdateEmployeeInput,
	actorUserId?: string
) => {
	if (input.userId) {
		await assertOrgMember(orgId, input.userId);
	}

	const { assignedZone, ...rest } = input;
	const update: Record<string, unknown> = {};
	const setFields: Record<string, unknown> = { ...rest };
	if (actorUserId) {
		setFields.updatedBy = actorUserId;
	}

	if (assignedZone) {
		setFields.assignedZone = {
			label: assignedZone.label || undefined,
			center: toGeoPoint(assignedZone.lat, assignedZone.lng),
			radiusKm: assignedZone.radiusKm,
			updatedAt: new Date(),
		};
	} else if (assignedZone === null) {
		update.$unset = { assignedZone: "" };
	}

	if (Object.keys(setFields).length > 0) {
		update.$set = setFields;
	}

	const employee = await Employee.findOneAndUpdate({ _id: id, orgId }, update, {
		new: true,
		runValidators: true,
	}).lean();

	if (!employee) {
		throw new HTTPException(404, { message: "Employee not found" });
	}

	return employee;
};

export const deactivateEmployee = async (
	orgId: string,
	id: string,
	actorUserId?: string
) => await updateEmployee(orgId, id, { isActive: false }, actorUserId);

export const assignEmployeeToWarehouse = async (
	orgId: string,
	employeeId: string,
	input: AssignEmployeeWarehouseInput,
	actorUserId?: string
) => {
	const [employee, warehouse] = await Promise.all([
		Employee.findOne({ _id: employeeId, orgId, isActive: true }).lean(),
		Warehouse.findOne({
			_id: input.warehouseId,
			orgId,
			isActive: true,
		}).lean(),
	]);

	if (!employee) {
		throw new HTTPException(404, { message: "Active employee not found" });
	}

	if (!warehouse) {
		throw new HTTPException(404, { message: "Active warehouse not found" });
	}

	const existing = await EmployeeWarehouse.findOne({
		orgId,
		employeeId,
		warehouseId: input.warehouseId,
		isActive: true,
	}).lean();

	if (existing) {
		return await EmployeeWarehouse.findOneAndUpdate(
			{ _id: existing._id, orgId },
			{ $set: { role: input.role, updatedBy: actorUserId ?? null } },
			{ new: true }
		).lean();
	}

	return await EmployeeWarehouse.create({
		orgId,
		employeeId,
		warehouseId: input.warehouseId,
		role: input.role,
		isActive: true,
		assignedAt: new Date(),
		unassignedAt: null,
		createdBy: actorUserId ?? null,
		updatedBy: actorUserId ?? null,
	});
};

export const transferEmployeeWarehouse = async (
	orgId: string,
	employeeId: string,
	input: TransferEmployeeInput,
	actorUserId?: string
) => {
	const session = await mongoose.startSession();
	try {
		let newMappingId = "";
		await session.withTransaction(async () => {
			const employee = await Employee.findOne({
				_id: employeeId,
				orgId,
				isActive: true,
			})
				.session(session)
				.lean();

			if (!employee) {
				throw new HTTPException(404, { message: "Active employee not found" });
			}

			const targetWarehouse = await Warehouse.findOne({
				_id: input.toWarehouseId,
				orgId,
				isActive: true,
			})
				.session(session)
				.lean();

			if (!targetWarehouse) {
				throw new HTTPException(404, {
					message: "Target active warehouse not found",
				});
			}

			const oldMapping = await EmployeeWarehouse.findOne({
				orgId,
				employeeId,
				warehouseId: input.fromWarehouseId,
				isActive: true,
			})
				.session(session)
				.lean();

			if (!oldMapping) {
				throw new HTTPException(404, {
					message: "Employee is not actively assigned to source warehouse",
				});
			}

			await checkTransferBlockers(
				orgId,
				employeeId,
				input.fromWarehouseId,
				session
			);

			const now = new Date();
			await EmployeeWarehouse.updateOne(
				{ _id: oldMapping._id, orgId, isActive: true },
				{
					$set: {
						isActive: false,
						unassignedAt: now,
						updatedBy: actorUserId ?? null,
					},
				},
				{ session }
			);

			const alreadyInTarget = await EmployeeWarehouse.findOne({
				orgId,
				employeeId,
				warehouseId: input.toWarehouseId,
				isActive: true,
			})
				.session(session)
				.lean();

			if (alreadyInTarget) {
				newMappingId = alreadyInTarget._id;
				return;
			}

			const [created] = await EmployeeWarehouse.create(
				[
					{
						orgId,
						employeeId,
						warehouseId: input.toWarehouseId,
						role: input.role,
						isActive: true,
						assignedAt: now,
						unassignedAt: null,
						createdBy: actorUserId ?? null,
						updatedBy: actorUserId ?? null,
					},
				],
				{ session }
			);

			newMappingId = created?._id ?? "";
		});

		return await EmployeeWarehouse.findOne({
			_id: newMappingId,
			orgId,
		}).lean();
	} finally {
		await session.endSession();
	}
};

export const listWarehouseStaff = async (
	orgId: string,
	warehouseId: string,
	query: ListWarehouseStaffQuery
) => {
	const warehouse = await Warehouse.findOne({
		_id: warehouseId,
		orgId,
	}).lean();

	if (!warehouse) {
		throw new HTTPException(404, { message: "Warehouse not found" });
	}

	const filter: Record<string, unknown> = { orgId, warehouseId };
	if (query.tab === "active") {
		filter.isActive = true;
	} else if (query.tab === "past") {
		filter.isActive = false;
	}

	const mappings = await EmployeeWarehouse.find(filter)
		.sort({ isActive: -1, assignedAt: -1 })
		.lean();

	const employeeIds = mappings.map((row) => row.employeeId);
	const employees = await Employee.find({
		orgId,
		_id: { $in: employeeIds },
	}).lean();
	const employeeMap = new Map(employees.map((emp) => [emp._id, emp]));

	return mappings.map((row) => {
		const employee = employeeMap.get(row.employeeId);
		const name = employee?.name ?? row.employeeId;
		return {
			...row,
			employee: employee ?? null,
			filterLabel: row.isActive ? name : `${name} (Transferred)`,
		};
	});
};

export const getEmployeeWarehouseHistory = async (
	orgId: string,
	employeeId: string,
	warehouseId: string
) => {
	const [employee, mappings] = await Promise.all([
		Employee.findOne({ _id: employeeId, orgId }).lean(),
		EmployeeWarehouse.find({ orgId, employeeId, warehouseId })
			.sort({ assignedAt: -1 })
			.lean(),
	]);

	if (!employee) {
		throw new HTTPException(404, { message: "Employee not found" });
	}

	const { db } = mongoose.connection;
	const [buckets, sales, collections, settlements] = db
		? await Promise.all([
				db
					.collection("employeeBuckets")
					.find({ orgId, warehouseId, employeeId })
					.sort({ bucketDate: -1 })
					.limit(50)
					.toArray(),
				db
					.collection("sales")
					.find({ orgId, warehouseId, employeeId })
					.sort({ soldAt: -1 })
					.limit(50)
					.toArray(),
				db
					.collection("customerLedgers")
					.find({ orgId, warehouseId, employeeId, type: "CREDIT_COLLECTION" })
					.sort({ createdAt: -1 })
					.limit(50)
					.toArray(),
				db
					.collection("employeeSettlements")
					.find({ orgId, warehouseId, employeeId })
					.sort({ settlementDate: -1 })
					.limit(50)
					.toArray(),
			])
		: [[], [], [], []];

	return {
		employee,
		assignments: mappings,
		buckets,
		sales,
		collections,
		settlements,
	};
};
