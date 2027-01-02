import {
	assignPreOrderDriverHandler,
	cancelPreOrderHandler,
	createPreOrderHandler,
	getPreOrderDemandSummaryHandler,
	listPreOrdersHandler,
} from "../controllers/pre-order.controller";
import { factory } from "../lib/factory";

export const preOrderRoutes = factory
	.createApp()
	.get("/demand", getPreOrderDemandSummaryHandler)
	.get("/", listPreOrdersHandler)
	.post("/", createPreOrderHandler)
	.patch("/assign-driver", assignPreOrderDriverHandler)
	.patch("/:id/cancel", cancelPreOrderHandler);
