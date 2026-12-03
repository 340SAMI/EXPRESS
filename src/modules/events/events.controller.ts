import type { Request, Response } from "express";
import { createEvent, getEventById, getEvents } from "./events.service";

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

export const eventsController = {
  createEvent: createEventHandler,
  getEvents: getEventsHandler,
  getEventById: getEventByIdHandler,
};
