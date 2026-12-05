import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { bookingsController } from "./bookings.controller";

const router = Router();

router.post("/", authenticate, bookingsController.createBooking);

export const bookingsRoute = router;
