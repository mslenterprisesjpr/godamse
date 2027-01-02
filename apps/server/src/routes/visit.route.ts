import {
	assignShopVisitsHandler,
	deleteShopVisitHandler,
	getMyZoneShopsHandler,
	listShopVisitsHandler,
	updateShopVisitStatusHandler,
} from "../controllers/visit.controller";
import { factory } from "../lib/factory";

export const visitRoutes = factory
	.createApp()
	.get("/my-zone", getMyZoneShopsHandler)
	.get("/", listShopVisitsHandler)
	.post("/assign", assignShopVisitsHandler)
	.patch("/:id/status", updateShopVisitStatusHandler)
	.delete("/:id", deleteShopVisitHandler);
