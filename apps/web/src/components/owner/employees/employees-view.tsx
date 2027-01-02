"use client";

import { Badge } from "@godamse/ui/components/badge";
import { Button } from "@godamse/ui/components/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@godamse/ui/components/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@godamse/ui/components/dialog";
import { Input } from "@godamse/ui/components/input";
import { Label } from "@godamse/ui/components/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@godamse/ui/components/select";
import { Skeleton } from "@godamse/ui/components/skeleton";
import { Switch } from "@godamse/ui/components/switch";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@godamse/ui/components/table";
import {
	ArrowRightLeftIcon,
	MapPinIcon,
	PencilIcon,
	PlusIcon,
	UserPlusIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AuditMeta } from "@/components/common/audit-meta";
import { EmployeeCredentialsDialog } from "@/components/owner/employees/employee-credentials-dialog";
import type {
	LoginMode,
	MemberOption,
} from "@/components/owner/employees/employee-login-fields";
import { EmployeeLoginFields } from "@/components/owner/employees/employee-login-fields";
import { EmployeeZoneDialog } from "@/components/owner/employees/employee-zone-dialog";
import { ToggleActiveButton } from "@/components/owner/toggle-active-button";
import { useAccess } from "@/hooks/use-access";
import {
	useAssignEmployee,
	useCreateEmployee,
	useDeactivateEmployee,
	useEmployees,
	useTransferEmployee,
	useUpdateEmployee,
} from "@/hooks/use-employees";
import { useWarehouses } from "@/hooks/use-warehouses";
import { ApiClientError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type {
	AssignableOrgRole,
	EmployeeCredentialsShare,
	EmployeeRecord,
	WarehouseRole,
} from "@/services/employee.service";

type EmployeeForm = {
	name: string;
	phone: string;
	userId: string;
	warehouseId: string;
	role: WarehouseRole;
};

const EMPTY_FORM: EmployeeForm = {
	name: "",
	phone: "",
	userId: "",
	warehouseId: "",
	role: "WORKER",
};

const ROLE_LABELS: Record<WarehouseRole, string> = {
	WORKER: "Worker",
	DRIVER: "Driver",
	SALESPERSON: "Sales Person",
	MANAGER: "Manager",
};

const parseWarehouseRole = (value: string | null): WarehouseRole => {
	if (value === "MANAGER" || value === "SALESPERSON" || value === "DRIVER") {
		return value;
	}
	return "WORKER";
};

const getErrorMessage = (error: unknown): string =>
	error instanceof ApiClientError ? error.message : "Something went wrong";

const getOptionalPhone = (user: unknown): string => {
	if (typeof user !== "object" || user === null) {
		return "";
	}
	if ("phoneNumber" in user && typeof user.phoneNumber === "string") {
		return user.phoneNumber;
	}
	if ("phone" in user && typeof user.phone === "string") {
		return user.phone;
	}
	return "";
};

type EmployeeFormState = {
	name: string;
	phone: string;
	role: WarehouseRole;
	userId: string;
	warehouseId: string;
};

const getMapLabel = (
	map: Map<string, string>,
	key: string
): string | undefined => (key ? map.get(key) : undefined);

const getSelectedMemberLabel = (
	memberMap: Map<string, MemberOption>,
	userId: string
): string => {
	const member = userId ? memberMap.get(userId) : undefined;
	if (!member) {
		return "No login (Field worker only)";
	}
	return `${member.name} (${member.email})`;
};

const applyMemberSelection = (
	prev: EmployeeFormState,
	value: string | null,
	memberMap: Map<string, MemberOption>,
	isEditing: boolean
): EmployeeFormState => {
	const nextUserId = !value || value === "__none__" ? "" : value;
	const selectedMember = nextUserId ? memberMap.get(nextUserId) : undefined;
	if (!selectedMember) {
		return { ...prev, userId: nextUserId };
	}

	const shouldUpdateName = !(isEditing && prev.name.trim());
	const shouldUpdatePhone =
		Boolean(selectedMember.phone) && !(isEditing && prev.phone.trim());

	return {
		...prev,
		userId: nextUserId,
		name: shouldUpdateName ? selectedMember.name : prev.name,
		phone: shouldUpdatePhone ? selectedMember.phone : prev.phone,
	};
};

type EmployeeTableRowProps = {
	employee: EmployeeRecord;
	memberMap: Map<string, MemberOption>;
	onAssign: (employee: EmployeeRecord) => void;
	onEdit: (employee: EmployeeRecord) => void;
	onSetZone: (employee: EmployeeRecord) => void;
	onToggleActive: (employee: EmployeeRecord) => void;
	onTransfer: (employee: EmployeeRecord) => void;
};

function EmployeeTableRow({
	employee,
	memberMap,
	onAssign,
	onEdit,
	onSetZone,
	onToggleActive,
	onTransfer,
}: EmployeeTableRowProps) {
	const activeList = employee.activeWarehouses ?? [];
	const linkedMember = employee.userId
		? memberMap.get(employee.userId)
		: undefined;

	return (
		<TableRow className={employee.isActive ? undefined : "opacity-60"}>
			<TableCell className="font-medium">
				<div>{employee.name}</div>
				{employee.assignedZone ? (
					<Badge className="mt-1 text-[10px]" variant="outline">
						<MapPinIcon className="mr-1 size-2.5" />
						{employee.assignedZone.label || "Zone"} ·{" "}
						{employee.assignedZone.radiusKm} km
					</Badge>
				) : null}
			</TableCell>
			<TableCell>{employee.phone || "—"}</TableCell>
			<TableCell>
				{employee.userId ? (
					<Badge variant="outline">
						{linkedMember ? linkedMember.email : "Linked"}
					</Badge>
				) : (
					<span className="text-muted-foreground text-xs">Field only</span>
				)}
			</TableCell>
			<TableCell>
				<div className="flex flex-wrap gap-1">
					{activeList.length > 0 ? (
						activeList.map((wh) => (
							<Badge key={wh._id} variant="secondary">
								{wh.warehouseCode || wh.warehouseName} ({ROLE_LABELS[wh.role]})
							</Badge>
						))
					) : (
						<span className="text-muted-foreground text-xs">Unassigned</span>
					)}
				</div>
			</TableCell>
			<TableCell>
				<Badge variant={employee.isActive ? "default" : "secondary"}>
					{employee.isActive ? "Active" : "Inactive"}
				</Badge>
				<AuditMeta
					timestamp={employee.updatedAt}
					userName={employee.updatedByName ?? employee.createdByName}
				/>
			</TableCell>
			<TableCell className="space-x-1 text-right">
				{employee.isActive ? (
					<Button
						onClick={() => onSetZone(employee)}
						size="icon-sm"
						title="Set area zone"
						type="button"
						variant="ghost"
					>
						<MapPinIcon className="size-4" />
					</Button>
				) : null}
				{employee.isActive ? (
					<Button
						onClick={() => onAssign(employee)}
						size="icon-sm"
						title="Assign to warehouse"
						type="button"
						variant="ghost"
					>
						<UserPlusIcon className="size-4" />
					</Button>
				) : null}
				{employee.isActive && activeList.length > 0 ? (
					<Button
						onClick={() => onTransfer(employee)}
						size="icon-sm"
						title="Transfer warehouse"
						type="button"
						variant="ghost"
					>
						<ArrowRightLeftIcon className="size-4" />
					</Button>
				) : null}
				<Button
					onClick={() => onEdit(employee)}
					size="icon-sm"
					type="button"
					variant="ghost"
				>
					<PencilIcon className="size-4" />
				</Button>
				<ToggleActiveButton
					entityName="employee"
					isActive={employee.isActive}
					onToggle={() => onToggleActive(employee)}
				/>
			</TableCell>
		</TableRow>
	);
}

const buildCreateEmployeePayload = ({
	form,
	loginMode,
	loginEmail,
	loginPassword,
	orgRole,
	isOwner,
	sendCredentialsEmail,
}: {
	form: EmployeeForm;
	loginMode: LoginMode;
	loginEmail: string;
	loginPassword: string;
	orgRole: AssignableOrgRole;
	isOwner: boolean;
	sendCredentialsEmail: boolean;
}) => {
	const userIdValue = form.userId.trim() || null;
	const resolvedOrgRole = isOwner ? orgRole : ("member" as const);
	const isCreatingOrgAdmin =
		loginMode === "create" && resolvedOrgRole === "admin";

	return {
		name: form.name.trim(),
		phone: form.phone.trim() || undefined,
		userId: loginMode === "existing" ? userIdValue : null,
		loginAccount:
			loginMode === "create"
				? {
						email: loginEmail.trim().toLowerCase(),
						password: loginPassword,
						orgRole: resolvedOrgRole,
						sendCredentialsEmail,
					}
				: undefined,
		warehouseId: isCreatingOrgAdmin ? undefined : form.warehouseId || undefined,
		role: form.role,
	};
};

type InitialWarehouseFieldsProps = {
	isCreatingOrgAdmin: boolean;
	isEditing: boolean;
	warehouses: { _id: string; name: string; code: string }[];
	warehouseId: string;
	role: WarehouseRole;
	selectedLabel: string | undefined;
	onWarehouseChange: (warehouseId: string) => void;
	onRoleChange: (role: WarehouseRole) => void;
};

function InitialWarehouseFields({
	isCreatingOrgAdmin,
	isEditing,
	warehouses,
	warehouseId,
	role,
	selectedLabel,
	onWarehouseChange,
	onRoleChange,
}: InitialWarehouseFieldsProps) {
	if (isEditing) {
		return null;
	}
	if (isCreatingOrgAdmin) {
		return (
			<div className="bg-muted/40 text-muted-foreground rounded-xl border px-3 py-2.5 text-xs">
				Org Admin automatically gets full access to all warehouses. You can
				assign a specific warehouse later if they need field dispatch.
			</div>
		);
	}
	return (
		<div className="space-y-3 rounded-xl border p-3">
			<p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
				Warehouse Assignment
			</p>
			<div className="grid gap-4 sm:grid-cols-2">
				<div className="space-y-2">
					<Label htmlFor="emp-wh">Initial Warehouse (optional)</Label>
					<Select
						onValueChange={(value) => {
							onWarehouseChange(!value || value === "__none__" ? "" : value);
						}}
						value={warehouseId || "__none__"}
					>
						<SelectTrigger className="w-full" id="emp-wh">
							<SelectValue placeholder="None">
								{selectedLabel ?? "None"}
							</SelectValue>
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="__none__">None</SelectItem>
							{warehouses.map((wh) => (
								<SelectItem key={wh._id} value={wh._id}>
									{wh.name} ({wh.code})
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="space-y-2">
					<Label htmlFor="emp-role">Warehouse Role</Label>
					<Select
						onValueChange={(value) => {
							onRoleChange(parseWarehouseRole(value));
						}}
						value={role}
					>
						<SelectTrigger className="w-full" id="emp-role">
							<SelectValue placeholder="Select role">
								{ROLE_LABELS[role]}
							</SelectValue>
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="WORKER">Worker</SelectItem>
							<SelectItem value="DRIVER">Driver</SelectItem>
							<SelectItem value="SALESPERSON">Sales Person</SelectItem>
							<SelectItem value="MANAGER">Manager</SelectItem>
						</SelectContent>
					</Select>
				</div>
			</div>
		</div>
	);
}

export default function EmployeesView() {
	const [search, setSearch] = useState("");
	const [includeInactive, setIncludeInactive] = useState(true);

	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editing, setEditing] = useState<EmployeeRecord | null>(null);
	const [form, setForm] = useState(EMPTY_FORM);
	const [loginMode, setLoginMode] = useState<LoginMode>("create");
	const [loginEmail, setLoginEmail] = useState("");
	const [loginPassword, setLoginPassword] = useState("");
	const [orgRole, setOrgRole] = useState<AssignableOrgRole>("member");
	const [sendCredentialsEmail, setSendCredentialsEmail] = useState(true);
	const [credentialsDialog, setCredentialsDialog] = useState<{
		credentials: EmployeeCredentialsShare;
		employeeName: string;
	} | null>(null);

	const [assignTarget, setAssignTarget] = useState<EmployeeRecord | null>(null);
	const [zoneTarget, setZoneTarget] = useState<EmployeeRecord | null>(null);
	const [assignWarehouseId, setAssignWarehouseId] = useState("");
	const [assignRole, setAssignRole] = useState<WarehouseRole>("WORKER");

	const [transferTarget, setTransferTarget] = useState<EmployeeRecord | null>(
		null
	);
	const [fromWarehouseId, setFromWarehouseId] = useState("");
	const [toWarehouseId, setToWarehouseId] = useState("");
	const [transferRole, setTransferRole] = useState<WarehouseRole>("WORKER");

	const { data, isPending } = useEmployees({
		search: search.trim() || undefined,
		includeInactive,
		limit: 50,
	});
	const { data: activeOrg, refetch: refetchActiveOrg } =
		authClient.useActiveOrganization();
	const { data: accessRes } = useAccess();
	const isOwner = accessRes?.data.orgRole === "owner";
	const memberOptions: MemberOption[] = (activeOrg?.members ?? []).map(
		(member) => ({
			userId: member.userId,
			name: member.user.name,
			email: member.user.email,
			phone: getOptionalPhone(member.user),
			role: member.role,
		})
	);
	const memberMap = new Map(memberOptions.map((item) => [item.userId, item]));

	const { data: warehousesData } = useWarehouses({ limit: 50 });
	const warehouses = warehousesData?.data ?? [];
	const warehouseMap = new Map(
		warehouses.map((wh) => [wh._id, `${wh.name} (${wh.code})`])
	);
	const transferFromMap = new Map(
		(transferTarget?.activeWarehouses ?? []).map((wh) => [
			wh.warehouseId,
			`${wh.warehouseName} (${wh.warehouseCode})`,
		])
	);

	const createMutation = useCreateEmployee();
	const updateMutation = useUpdateEmployee();
	const deactivateMutation = useDeactivateEmployee();
	const assignMutation = useAssignEmployee();
	const transferMutation = useTransferEmployee();

	const openCreate = () => {
		setEditing(null);
		setForm(EMPTY_FORM);
		setLoginMode("create");
		setLoginEmail("");
		setLoginPassword("");
		setOrgRole("member");
		setSendCredentialsEmail(true);
		setIsFormOpen(true);
	};

	const openEdit = (record: EmployeeRecord) => {
		setEditing(record);
		setLoginMode("existing");
		setForm({
			name: record.name,
			phone: record.phone ?? "",
			userId: record.userId ?? "",
			warehouseId: "",
			role: "WORKER",
		});
		setIsFormOpen(true);
	};

	const openAssign = (record: EmployeeRecord) => {
		setAssignTarget(record);
		setAssignWarehouseId(warehouses[0]?._id ?? "");
		setAssignRole("WORKER");
	};

	const openTransfer = (record: EmployeeRecord) => {
		const activeList = record.activeWarehouses ?? [];
		const defaultFrom = activeList[0]?.warehouseId ?? "";
		const defaultTo =
			warehouses.find((wh) => wh._id !== defaultFrom)?._id ?? "";
		setTransferTarget(record);
		setFromWarehouseId(defaultFrom);
		setToWarehouseId(defaultTo);
		setTransferRole(activeList[0]?.role ?? "WORKER");
	};

	const handleSubmitForm = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const userIdValue = form.userId.trim() || null;

		try {
			if (editing) {
				await updateMutation.mutateAsync({
					id: editing._id,
					payload: {
						name: form.name.trim(),
						phone: form.phone.trim() || undefined,
						userId: userIdValue,
					},
				});
				toast.success("Employee updated");
				setIsFormOpen(false);
				return;
			}

			const response = await createMutation.mutateAsync(
				buildCreateEmployeePayload({
					form,
					loginMode,
					loginEmail,
					loginPassword,
					orgRole,
					isOwner,
					sendCredentialsEmail,
				})
			);

			setIsFormOpen(false);
			if (response.data.credentialsShare) {
				await refetchActiveOrg();
				setCredentialsDialog({
					employeeName: response.data.name,
					credentials: response.data.credentialsShare,
				});
				toast.success("Employee & login account created");
			} else {
				toast.success("Employee created");
			}
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleAssign = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!(assignTarget && assignWarehouseId)) {
			toast.error("Select a warehouse");
			return;
		}

		try {
			await assignMutation.mutateAsync({
				id: assignTarget._id,
				payload: { warehouseId: assignWarehouseId, role: assignRole },
			});
			setAssignTarget(null);
			toast.success("Employee assigned to warehouse");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleTransfer = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!(transferTarget && fromWarehouseId && toWarehouseId)) {
			toast.error("Select both source and target warehouses");
			return;
		}

		try {
			await transferMutation.mutateAsync({
				id: transferTarget._id,
				payload: {
					fromWarehouseId,
					toWarehouseId,
					role: transferRole,
				},
			});
			setTransferTarget(null);
			toast.success("Employee transferred successfully");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleToggleActive = async (record: EmployeeRecord) => {
		try {
			if (record.isActive) {
				await deactivateMutation.mutateAsync(record._id);
				toast.success("Employee deactivated");
			} else {
				await updateMutation.mutateAsync({
					id: record._id,
					payload: { isActive: true },
				});
				toast.success("Employee restored");
			}
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleSelectMember = (value: string | null) => {
		setForm((prev) =>
			applyMemberSelection(prev, value, memberMap, Boolean(editing))
		);
	};

	const employees = data?.data ?? [];
	const isSaving = createMutation.isPending || updateMutation.isPending;
	const isCreatingOrgAdmin =
		!editing && loginMode === "create" && isOwner && orgRole === "admin";

	const selectedMemberLabel = getSelectedMemberLabel(memberMap, form.userId);
	const selectedInitialWarehouseLabel = getMapLabel(
		warehouseMap,
		form.warehouseId
	);
	const selectedAssignWarehouseLabel = getMapLabel(
		warehouseMap,
		assignWarehouseId
	);
	const selectedTransferFromLabel = getMapLabel(
		transferFromMap,
		fromWarehouseId
	);
	const selectedTransferToLabel = getMapLabel(warehouseMap, toWarehouseId);

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">Employees</h1>
					<p className="text-muted-foreground text-sm">
						Single-account staff directory, optional app login linking, and
						warehouse transfers.
					</p>
				</div>
				<Button onClick={openCreate} type="button">
					<PlusIcon className="mr-1.5 size-4" />
					Add Employee
				</Button>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Organization Staff</CardTitle>
					<CardDescription>
						{data?.pagination.total ?? 0} total employee(s)
					</CardDescription>
					<div className="flex flex-wrap items-center gap-4 pt-2">
						<Input
							className="max-w-xs"
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Search employee name or phone..."
							value={search}
						/>
						<div className="flex items-center gap-2">
							<Switch
								checked={includeInactive}
								id="emp-inactive"
								onCheckedChange={setIncludeInactive}
							/>
							<Label htmlFor="emp-inactive">Show inactive</Label>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{isPending ? (
						<Skeleton className="h-40 w-full" />
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Name</TableHead>
									<TableHead>Phone</TableHead>
									<TableHead>App Login</TableHead>
									<TableHead>Active Warehouses</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{employees.length > 0 ? (
									employees.map((employee) => (
										<EmployeeTableRow
											employee={employee}
											key={employee._id}
											memberMap={memberMap}
											onAssign={openAssign}
											onEdit={openEdit}
											onSetZone={setZoneTarget}
											onToggleActive={handleToggleActive}
											onTransfer={openTransfer}
										/>
									))
								) : (
									<TableRow>
										<TableCell
											className="text-muted-foreground py-8 text-center"
											colSpan={6}
										>
											No employees yet. Add your first worker or manager.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog onOpenChange={setIsFormOpen} open={isFormOpen}>
				<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
					<DialogHeader>
						<DialogTitle>
							{editing ? "Edit Employee" : "Add Employee"}
						</DialogTitle>
						<DialogDescription>
							{editing
								? "Update employee details or link an existing organization member."
								: "Create employee profile, login account, org membership, and warehouse assignment in one step."}
						</DialogDescription>
					</DialogHeader>
					<form className="space-y-4" onSubmit={handleSubmitForm}>
						<div className="space-y-3 rounded-xl border p-3">
							<p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
								Employee &amp; Login
							</p>
							<EmployeeLoginFields
								isEditing={Boolean(editing)}
								isOwner={isOwner}
								loginEmail={loginEmail}
								loginMode={loginMode}
								loginPassword={loginPassword}
								memberOptions={memberOptions}
								nameFields={
									<div className="grid gap-4 sm:grid-cols-2">
										<div className="space-y-2">
											<Label htmlFor="emp-name">Full Name</Label>
											<Input
												id="emp-name"
												onChange={(e) =>
													setForm({ ...form, name: e.target.value })
												}
												placeholder="Ramesh Kumar"
												required
												value={form.name}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="emp-phone">Phone</Label>
											<Input
												id="emp-phone"
												onChange={(e) =>
													setForm({ ...form, phone: e.target.value })
												}
												placeholder="+91 98765 43210"
												value={form.phone}
											/>
										</div>
									</div>
								}
								onLoginEmailChange={setLoginEmail}
								onLoginModeChange={setLoginMode}
								onLoginPasswordChange={setLoginPassword}
								onOrgRoleChange={setOrgRole}
								onSelectMember={handleSelectMember}
								onSendCredentialsEmailChange={setSendCredentialsEmail}
								orgRole={orgRole}
								selectedMemberLabel={selectedMemberLabel}
								sendCredentialsEmail={sendCredentialsEmail}
								userId={form.userId}
							/>
						</div>
						<InitialWarehouseFields
							isCreatingOrgAdmin={isCreatingOrgAdmin}
							isEditing={Boolean(editing)}
							onRoleChange={(role) => setForm({ ...form, role })}
							onWarehouseChange={(warehouseId) =>
								setForm({ ...form, warehouseId })
							}
							role={form.role}
							selectedLabel={selectedInitialWarehouseLabel}
							warehouseId={form.warehouseId}
							warehouses={warehouses}
						/>
						<DialogFooter>
							<Button
								onClick={() => setIsFormOpen(false)}
								type="button"
								variant="outline"
							>
								Cancel
							</Button>
							<Button disabled={isSaving} type="submit">
								{isSaving ? "Saving..." : "Save Employee"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog
				onOpenChange={(open) => {
					if (!open) {
						setAssignTarget(null);
					}
				}}
				open={Boolean(assignTarget)}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Assign {assignTarget?.name} to Warehouse</DialogTitle>
						<DialogDescription>
							Assign or update this employee&apos;s role in a warehouse.
						</DialogDescription>
					</DialogHeader>
					<form className="space-y-4" onSubmit={handleAssign}>
						<div className="space-y-2">
							<Label htmlFor="assign-wh">Warehouse</Label>
							<Select
								onValueChange={(value) => {
									if (value) {
										setAssignWarehouseId(value);
									}
								}}
								value={assignWarehouseId}
							>
								<SelectTrigger className="w-full" id="assign-wh">
									<SelectValue placeholder="Select warehouse">
										{selectedAssignWarehouseLabel}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									{warehouses.map((wh) => (
										<SelectItem key={wh._id} value={wh._id}>
											{wh.name} ({wh.code})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label htmlFor="assign-role">Role</Label>
							<Select
								onValueChange={(value) => {
									setAssignRole(parseWarehouseRole(value));
								}}
								value={assignRole}
							>
								<SelectTrigger className="w-full" id="assign-role">
									<SelectValue placeholder="Select role">
										{ROLE_LABELS[assignRole]}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="WORKER">Worker</SelectItem>
									<SelectItem value="DRIVER">Driver</SelectItem>
									<SelectItem value="SALESPERSON">Sales Person</SelectItem>
									<SelectItem value="MANAGER">Manager</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<DialogFooter>
							<Button
								onClick={() => setAssignTarget(null)}
								type="button"
								variant="outline"
							>
								Cancel
							</Button>
							<Button disabled={assignMutation.isPending} type="submit">
								{assignMutation.isPending ? "Assigning..." : "Assign"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog
				onOpenChange={(open) => {
					if (!open) {
						setTransferTarget(null);
					}
				}}
				open={Boolean(transferTarget)}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Transfer {transferTarget?.name}</DialogTitle>
						<DialogDescription>
							Marks the source assignment inactive (history kept) and activates
							the destination. Blocked only if an open bucket or pending hand
							settlement exists.
						</DialogDescription>
					</DialogHeader>
					<form className="space-y-4" onSubmit={handleTransfer}>
						<div className="space-y-2">
							<Label htmlFor="tr-from">From Warehouse</Label>
							<Select
								onValueChange={(value) => {
									if (value) {
										setFromWarehouseId(value);
									}
								}}
								value={fromWarehouseId}
							>
								<SelectTrigger className="w-full" id="tr-from">
									<SelectValue placeholder="Source warehouse">
										{selectedTransferFromLabel}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									{(transferTarget?.activeWarehouses ?? []).map((wh) => (
										<SelectItem key={wh._id} value={wh.warehouseId}>
											{wh.warehouseName} ({wh.warehouseCode})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label htmlFor="tr-to">To Warehouse</Label>
							<Select
								onValueChange={(value) => {
									if (value) {
										setToWarehouseId(value);
									}
								}}
								value={toWarehouseId}
							>
								<SelectTrigger className="w-full" id="tr-to">
									<SelectValue placeholder="Target warehouse">
										{selectedTransferToLabel}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									{warehouses
										.filter((wh) => wh._id !== fromWarehouseId)
										.map((wh) => (
											<SelectItem key={wh._id} value={wh._id}>
												{wh.name} ({wh.code})
											</SelectItem>
										))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label htmlFor="tr-role">Role at New Warehouse</Label>
							<Select
								onValueChange={(value) => {
									setTransferRole(parseWarehouseRole(value));
								}}
								value={transferRole}
							>
								<SelectTrigger className="w-full" id="tr-role">
									<SelectValue placeholder="Select role">
										{ROLE_LABELS[transferRole]}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="WORKER">Worker</SelectItem>
									<SelectItem value="DRIVER">Driver</SelectItem>
									<SelectItem value="SALESPERSON">Sales Person</SelectItem>
									<SelectItem value="MANAGER">Manager</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<DialogFooter>
							<Button
								onClick={() => setTransferTarget(null)}
								type="button"
								variant="outline"
							>
								Cancel
							</Button>
							<Button disabled={transferMutation.isPending} type="submit">
								{transferMutation.isPending ? "Transferring..." : "Transfer"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
			<EmployeeCredentialsDialog
				credentials={credentialsDialog?.credentials ?? null}
				employeeName={credentialsDialog?.employeeName ?? ""}
				onClose={() => setCredentialsDialog(null)}
			/>
			<EmployeeZoneDialog
				employee={zoneTarget}
				onClose={() => setZoneTarget(null)}
			/>
		</div>
	);
}
