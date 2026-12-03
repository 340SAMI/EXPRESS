import { pool } from "../../db";
import type { CreateEventInput, CreatedEvent } from "./type.events";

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
