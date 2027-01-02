import {
	createExpenseHandler,
	deleteExpenseHandler,
	listExpensesHandler,
	restoreExpenseHandler,
} from "../controllers/expense.controller";
import { factory } from "../lib/factory";

export const expenseRoutes = factory
	.createApp()
	.get("/", listExpensesHandler)
	.post("/", createExpenseHandler)
	.patch("/:id/restore", restoreExpenseHandler)
	.delete("/:id", deleteExpenseHandler);
