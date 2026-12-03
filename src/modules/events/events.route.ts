import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { eventsController } from "./events.controller";

const router = Router();

router.get("/", eventsController.getEvents);
router.get("/:id", eventsController.getEventById);
router.post(
  "/",
  authenticate,
  requireRole("organizer"),
  eventsController.createEvent,
);
router.patch("/:id", authenticate, eventsController.updateEvent);
router.delete("/:id", authenticate, eventsController.deleteEvent);

export const eventsRoute = router;
