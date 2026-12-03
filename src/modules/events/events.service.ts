import { pool } from "../../db";
import type {
  CreateEventInput,
  CreatedEvent,
  EventWithOrganizerRow,
} from "./type.events";

export const createEvent = async (input: CreateEventInput) => {
  const result = await pool.query<CreatedEvent>(
    `INSERT INTO events (
      title, description, category, date, location,
      total_seats, available_seats, price, organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id, created_at, updated_at`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      input.organizer_id,
    ],
  );
  const event = result.rows[0];

  if (!event) throw new Error("Event creation returned no row");
  return event;
};

export const getEvents = async (search?: string) => {
  const result = await pool.query<CreatedEvent>(
    `SELECT id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id, created_at, updated_at
    FROM events
    WHERE $1::text IS NULL
      OR title ILIKE '%' || $1 || '%'
      OR description ILIKE '%' || $1 || '%'
    ORDER BY created_at DESC`,
    [search ?? null],
  );

  return result.rows;
};

export const getEventById = async (id: number) => {
  const result = await pool.query<EventWithOrganizerRow>(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
      e.total_seats, e.available_seats, e.price, e.organizer_id,
      e.created_at, e.updated_at,
      u.name AS organizer_name, u.email AS organizer_email
    FROM events e
    JOIN users u ON u.id = e.organizer_id
    WHERE e.id = $1`,
    [id],
  );
  const row = result.rows[0];

  if (!row) return null;

  const {
    organizer_name: name,
    organizer_email: email,
    ...event
  } = row;

  return {
    ...event,
    organizer: { id: event.organizer_id, name, email },
  };
};
