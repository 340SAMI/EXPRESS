import type { Request, Response } from "express";
import { cancelBooking, createBooking, getBookings } from "./bookings.service";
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

const getBookingsHandler = async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const bookings = await getBookings(req.user.id);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const cancelBookingHandler = async (req: Request, res: Response) => {
  const idParam = req.params.id;
  const id = typeof idParam === "string" ? Number(idParam) : Number.NaN;
  if (
    typeof idParam !== "string" ||
    !/^\d+$/.test(idParam) ||
    !Number.isSafeInteger(id) ||
    id <= 0
  ) {
    sendValidationError(res, "id", "Must be a valid positive integer");
    return;
  }
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const result = await cancelBooking(id, req.user.id);
    if (result.status === "not_found") {
      res.status(404).json({ success: false, message: "Booking not found" });
      return;
    }
    if (result.status === "forbidden") {
      res.status(403).json({
        success: false,
        message: "Booking belongs to another user",
      });
      return;
    }
    if (result.status === "already_cancelled") {
      res.status(409).json({
        success: false,
        message: "Booking is already cancelled",
      });
      return;
    }
    if (result.status === "event_passed") {
      res.status(400).json({
        success: false,
        message: "Cannot cancel a booking after the event has started",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result.booking,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const bookingsController = {
  createBooking: createBookingHandler,
  getBookings: getBookingsHandler,
  cancelBooking: cancelBookingHandler,
};
