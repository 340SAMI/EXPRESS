import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { eventsController } from "./events.controller";

const router = Router();

router.post(
  "/",
  authenticate,
  requireRole("organizer"),
  eventsController.createEvent,
);

export const eventsRoute = router;
