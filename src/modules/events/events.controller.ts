import type { Request, Response } from "express";
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  updateEvent,
} from "./events.service";
import type { UpdateEventInput } from "./type.events";

const updateableEventFields = new Set([
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const sendValidationError = (
  res: Response,
  field: string,
  message: string,
) => {
  res.status(400).json({
    success: false,
    message: "Validation Error",
    errors: [{ field, message }],
  });
};

const parseEventId = (req: Request, res: Response): number | undefined => {
  const idParam = req.params.id;
  const id = typeof idParam === "string" ? Number(idParam) : Number.NaN;
  if (
    typeof idParam !== "string" ||
    !/^\d+$/.test(idParam) ||
    !Number.isSafeInteger(id) ||
    id <= 0
  ) {
    sendValidationError(res, "id", "Must be a valid positive integer");
    return undefined;
  }
  return id;
};

const createEventHandler = async (req: Request, res: Response) => {
  const body = isRecord(req.body) ? req.body : {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const date = typeof body.date === "string" ? body.date.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const totalSeats = body.total_seats;
  const price = body.price;

  if (!title) {
    sendValidationError(res, "title", "Required");
    return;
  }
  if (!description) {
    sendValidationError(res, "description", "Required");
    return;
  }
  if (!category) {
    sendValidationError(res, "category", "Required");
    return;
  }
  if (!date || Number.isNaN(Date.parse(date))) {
    sendValidationError(res, "date", "Must be a valid date");
    return;
  }
  if (!location) {
    sendValidationError(res, "location", "Required");
    return;
  }
  if (
    typeof totalSeats !== "number" ||
    !Number.isInteger(totalSeats) ||
    totalSeats <= 0
  ) {
    sendValidationError(res, "total_seats", "Must be a positive integer");
    return;
  }
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    sendValidationError(res, "price", "Must be a non-negative number");
    return;
  }
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const event = await createEvent({
      title,
      description,
      category,
      date,
      location,
      total_seats: totalSeats,
      price,
      organizer_id: req.user.id,
    });
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getEventsHandler = async (req: Request, res: Response) => {
  const search = req.query.search;
  const searchValue = typeof search === "string" ? search : undefined;
  if (search !== undefined && typeof search !== "string") {
    sendValidationError(res, "search", "Must be a string");
    return;
  }

  try {
    const events = await getEvents(searchValue);
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getEventByIdHandler = async (req: Request, res: Response) => {
  const id = parseEventId(req, res);
  if (id === undefined) return;

  try {
    const event = await getEventById(id);
    if (!event) {
      res.status(404).json({ success: false, message: "Event not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateEventHandler = async (req: Request, res: Response) => {
  const id = parseEventId(req, res);
  if (id === undefined) return;

  const body = isRecord(req.body) ? req.body : {};
  const unknownField = Object.keys(body).find(
    (field) => !updateableEventFields.has(field),
  );
  if (unknownField) {
    sendValidationError(res, unknownField, "Cannot be updated");
    return;
  }
  if (Object.keys(body).length === 0) {
    sendValidationError(res, "body", "At least one field is required");
    return;
  }

  const input: UpdateEventInput = {};
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      sendValidationError(res, "title", "Must be a non-empty string");
      return;
    }
    input.title = body.title.trim();
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string" || !body.description.trim()) {
      sendValidationError(res, "description", "Must be a non-empty string");
      return;
    }
    input.description = body.description.trim();
  }
  if (body.category !== undefined) {
    if (typeof body.category !== "string" || !body.category.trim()) {
      sendValidationError(res, "category", "Must be a non-empty string");
      return;
    }
    input.category = body.category.trim();
  }
  if (body.date !== undefined) {
    if (
      typeof body.date !== "string" ||
      !body.date.trim() ||
      Number.isNaN(Date.parse(body.date))
    ) {
      sendValidationError(res, "date", "Must be a valid date");
      return;
    }
    input.date = body.date.trim();
  }
  if (body.location !== undefined) {
    if (typeof body.location !== "string" || !body.location.trim()) {
      sendValidationError(res, "location", "Must be a non-empty string");
      return;
    }
    input.location = body.location.trim();
  }
  if (body.total_seats !== undefined) {
    if (
      typeof body.total_seats !== "number" ||
      !Number.isInteger(body.total_seats) ||
      body.total_seats <= 0
    ) {
      sendValidationError(res, "total_seats", "Must be a positive integer");
      return;
    }
    input.total_seats = body.total_seats;
  }
  if (body.price !== undefined) {
    if (
      typeof body.price !== "number" ||
      !Number.isFinite(body.price) ||
      body.price < 0
    ) {
      sendValidationError(res, "price", "Must be a non-negative number");
      return;
    }
    input.price = body.price;
  }

  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const result = await updateEvent(id, req.user, input);
    if (result.status === "not_found") {
      res.status(404).json({ success: false, message: "Event not found" });
      return;
    }
    if (result.status === "forbidden") {
      res.status(403).json({ success: false, message: "Forbidden" });
      return;
    }
    if (result.status === "too_many_tickets_sold") {
      res.status(400).json({
        success: false,
        message: "Cannot reduce total_seats below confirmed tickets sold",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result.event,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const deleteEventHandler = async (req: Request, res: Response) => {
  const id = parseEventId(req, res);
  if (id === undefined) return;
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const result = await deleteEvent(id, req.user);
    if (result.status === "not_found") {
      res.status(404).json({ success: false, message: "Event not found" });
      return;
    }
    if (result.status === "forbidden") {
      res.status(403).json({ success: false, message: "Forbidden" });
      return;
    }
    if (result.status === "has_confirmed_bookings") {
      res.status(400).json({
        success: false,
        message: "Cannot delete an event with confirmed bookings",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const eventsController = {
  createEvent: createEventHandler,
  getEvents: getEventsHandler,
  getEventById: getEventByIdHandler,
  updateEvent: updateEventHandler,
  deleteEvent: deleteEventHandler,
};
