import { getOrgId, getUserId, requireOrg } from "../lib/auth-middleware";
import { factory } from "../lib/factory";
import { apiCreated, apiSuccess } from "../lib/response";
import { getActorScope } from "../modules/access/access.service";
import {
	assignShopVisits,
	deleteShopVisit,
	getEmployeeZoneShops,
	listShopVisits,
	updateShopVisitStatus,
} from "../modules/visits/visit.service";
import { idParamSchema } from "../schemas/master-data.schema";
import {
	assignShopVisitsSchema,
	listShopVisitsQuerySchema,
	myZoneQuerySchema,
	updateShopVisitStatusSchema,
} from "../schemas/visit.schema";

export const assignShopVisitsHandler = factory.defineHandler({
	json: assignShopVisitsSchema,
})(requireOrg, async (c, { json }) => {
	const orgId = getOrgId(c);
	const userId = getUserId(c);
	const scope = await getActorScope(orgId, userId);
	const result = await assignShopVisits(orgId, json, scope, userId);
	c.status(201);
	return apiCreated(result, "Daily beat visits updated");
});

export const listShopVisitsHandler = factory.defineHandler({
	query: listShopVisitsQuerySchema,
})(requireOrg, async (c, { query }) => {
	const orgId = getOrgId(c);
	const scope = await getActorScope(orgId, getUserId(c));
	const result = await listShopVisits(orgId, query, scope);
	return apiSuccess(result, "Shop visits fetched");
});

export const updateShopVisitStatusHandler = factory.defineHandler({
	param: idParamSchema,
	json: updateShopVisitStatusSchema,
})(requireOrg, async (c, { param, json }) => {
	const orgId = getOrgId(c);
	const userId = getUserId(c);
	const scope = await getActorScope(orgId, userId);
	const updated = await updateShopVisitStatus(
		orgId,
		param.id,
		json,
		scope,
		userId
	);
	return apiSuccess(updated, "Visit status updated");
});

export const deleteShopVisitHandler = factory.defineHandler({
	param: idParamSchema,
})(requireOrg, async (c, { param }) => {
	const orgId = getOrgId(c);
	const scope = await getActorScope(orgId, getUserId(c));
	const result = await deleteShopVisit(orgId, param.id, scope);
	return apiSuccess(result, "Visit assignment removed");
});

export const getMyZoneShopsHandler = factory.defineHandler({
	query: myZoneQuerySchema,
})(requireOrg, async (c, { query }) => {
	const orgId = getOrgId(c);
	const scope = await getActorScope(orgId, getUserId(c));
	const result = await getEmployeeZoneShops(orgId, scope, query.employeeId);
	return apiSuccess(result, "Assigned zone shops fetched");
});
