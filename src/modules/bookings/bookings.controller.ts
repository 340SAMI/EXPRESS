import type { Request, Response } from "express";
import { createBooking } from "./bookings.service";
import { isRecord, sendValidationError } from "../../utils/requestValidation";

const createBookingHandler = async (req: Request, res: Response) => {
  const body = isRecord(req.body) ? req.body : {};
  const eventId = body.event_id;
  const ticketsBooked = body.tickets_booked;

  if (
    typeof eventId !== "number" ||
    !Number.isSafeInteger(eventId) ||
    eventId <= 0
  ) {
    sendValidationError(res, "event_id", "Must be a positive integer");
    return;
  }
  if (
    typeof ticketsBooked !== "number" ||
    !Number.isSafeInteger(ticketsBooked) ||
    ticketsBooked <= 0
  ) {
    sendValidationError(res, "tickets_booked", "Must be a positive integer");
    return;
  }
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const result = await createBooking(
      { event_id: eventId, tickets_booked: ticketsBooked },
      req.user.id,
    );

    if (result.status === "event_not_found") {
      res.status(404).json({ success: false, message: "Event not found" });
      return;
    }
    if (result.status === "own_event") {
      res.status(403).json({
        success: false,
        message: "Organizers cannot book their own events",
      });
      return;
    }
    if (result.status === "event_passed") {
      res.status(400).json({
        success: false,
        message: "Cannot book tickets for an event that has already passed",
      });
      return;
    }
    if (result.status === "insufficient_seats") {
      res.status(400).json({
        success: false,
        message: "Insufficient available seats for this event",
      });
      return;
    }

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result.booking,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const bookingsController = { createBooking: createBookingHandler };
