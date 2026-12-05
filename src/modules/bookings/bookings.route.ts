import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { bookingsController } from "./bookings.controller";

const router = Router();

router.post("/", authenticate, bookingsController.createBooking);
router.get("/", authenticate, bookingsController.getBookings);
router.patch("/:id/cancel", authenticate, bookingsController.cancelBooking);

export const bookingsRoute = router;
