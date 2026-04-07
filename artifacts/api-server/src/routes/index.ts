import { Router, type IRouter } from "express";
import healthRouter from "./health";
import contactsRouter from "./contacts";
import interactionsRouter from "./interactions";
import labelsRouter from "./labels";
import remindersRouter from "./reminders";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(contactsRouter);
router.use(interactionsRouter);
router.use(labelsRouter);
router.use(remindersRouter);
router.use(dashboardRouter);

export default router;
