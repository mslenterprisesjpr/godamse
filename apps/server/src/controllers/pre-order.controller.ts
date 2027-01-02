import { getOrgId, getUserId, requireOrg } from "../lib/auth-middleware";
import { factory } from "../lib/factory";
import { apiCreated, apiSuccess } from "../lib/response";
import { getActorScope } from "../modules/access/access.service";
import {
	assignPreOrderDriver,
	cancelPreOrder,
	createPreOrder,
	getPreOrderDemandSummary,
	listPreOrders,
} from "../modules/pre-orders/pre-order.service";
import { idParamSchema } from "../schemas/master-data.schema";
import {
	assignPreOrderDriverSchema,
	cancelPreOrderSchema,
	createPreOrderSchema,
	listPreOrdersQuerySchema,
	preOrderDemandQuerySchema,
} from "../schemas/pre-order.schema";

export const createPreOrderHandler = factory.defineHandler({
	json: createPreOrderSchema,
})(requireOrg, async (c, { json }) => {
	const orgId = getOrgId(c);
	const userId = getUserId(c);
	const created = await createPreOrder(orgId, userId, json);
	c.status(201);
	return apiCreated(created, "Pre-order booked");
});

export const listPreOrdersHandler = factory.defineHandler({
	query: listPreOrdersQuerySchema,
})(requireOrg, async (c, { query }) => {
	const orgId = getOrgId(c);
	const scope = await getActorScope(orgId, getUserId(c));
	const result = await listPreOrders(orgId, query, scope);
	return apiSuccess(result, "Pre-orders fetched");
});

export const assignPreOrderDriverHandler = factory.defineHandler({
	json: assignPreOrderDriverSchema,
})(requireOrg, async (c, { json }) => {
	const orgId = getOrgId(c);
	const userId = getUserId(c);
	const scope = await getActorScope(orgId, userId);
	const result = await assignPreOrderDriver(orgId, userId, json, scope);
	return apiSuccess(result, "Delivery employee updated");
});

export const cancelPreOrderHandler = factory.defineHandler({
	param: idParamSchema,
	json: cancelPreOrderSchema,
})(requireOrg, async (c, { param, json }) => {
	const orgId = getOrgId(c);
	const userId = getUserId(c);
	const scope = await getActorScope(orgId, userId);
	const result = await cancelPreOrder(orgId, param.id, userId, json, scope);
	return apiSuccess(result, "Pre-order cancelled");
});

export const getPreOrderDemandSummaryHandler = factory.defineHandler({
	query: preOrderDemandQuerySchema,
})(requireOrg, async (c, { query }) => {
	const orgId = getOrgId(c);
	const scope = await getActorScope(orgId, getUserId(c));
	const result = await getPreOrderDemandSummary(orgId, query, scope);
	return apiSuccess(result, "Pre-order demand summary fetched");
});
