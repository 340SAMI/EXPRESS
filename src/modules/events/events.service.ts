import { pool } from "../../db";
import type { UserRole } from "../auth/type.auth";
import type {
  CreateEventInput,
  CreatedEvent,
  EventWithOrganizerRow,
  UpdateEventInput,
} from "./type.events";

interface EventOwner {
  organizer_id: number;
}

interface ConfirmedTickets {
  sold: string;
}

type UpdateEventResult =
  | { status: "not_found" }
  | { status: "forbidden" }
  | { status: "too_many_tickets_sold" }
  | { status: "updated"; event: CreatedEvent };

type DeleteEventResult =
  | { status: "not_found" }
  | { status: "forbidden" }
  | { status: "has_confirmed_bookings" }
  | { status: "deleted" };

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

export const updateEvent = async (
  id: number,
  user: { id: number; role: UserRole },
  input: UpdateEventInput,
): Promise<UpdateEventResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const eventResult = await client.query<EventOwner>(
      "SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }
    if (user.role !== "organizer" || event.organizer_id !== user.id) {
      await client.query("ROLLBACK");
      return { status: "forbidden" };
    }

    let availableSeats: number | undefined;
    if (input.total_seats !== undefined) {
      const ticketsResult = await client.query<ConfirmedTickets>(
        `SELECT COALESCE(SUM(tickets_booked), 0)::text AS sold
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'`,
        [id],
      );
      const sold = Number(ticketsResult.rows[0]?.sold ?? "0");
      availableSeats = input.total_seats - sold;

      if (availableSeats < 0) {
        await client.query("ROLLBACK");
        return { status: "too_many_tickets_sold" };
      }
    }

    const allowedFields: Array<keyof UpdateEventInput> = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ];
    const fields: string[] = [];
    const values: (string | number)[] = [];

    for (const key of allowedFields) {
      const value = input[key];
      if (value !== undefined) {
        values.push(value);
        fields.push(`${key} = $${values.length}`);
      }
    }
    if (availableSeats !== undefined) {
      values.push(availableSeats);
      fields.push(`available_seats = $${values.length}`);
    }

    values.push(id);
    const result = await client.query<CreatedEvent>(
      `UPDATE events
      SET ${fields.join(", ")}, updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING id, title, description, category, date, location,
        total_seats, available_seats, price, organizer_id, created_at, updated_at`,
      values,
    );
    const updatedEvent = result.rows[0];
    if (!updatedEvent) throw new Error("Event update returned no row");

    await client.query("COMMIT");
    return { status: "updated", event: updatedEvent };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const deleteEvent = async (
  id: number,
  user: { id: number; role: UserRole },
): Promise<DeleteEventResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const eventResult = await client.query<EventOwner>(
      "SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }
    if (user.role !== "organizer" || event.organizer_id !== user.id) {
      await client.query("ROLLBACK");
      return { status: "forbidden" };
    }

    const bookingResult = await client.query<{ has_confirmed: boolean }>(
      `SELECT EXISTS (
        SELECT 1 FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
      ) AS has_confirmed`,
      [id],
    );
    if (bookingResult.rows[0]?.has_confirmed) {
      await client.query("ROLLBACK");
      return { status: "has_confirmed_bookings" };
    }

    await client.query("DELETE FROM events WHERE id = $1", [id]);
    await client.query("COMMIT");
    return { status: "deleted" };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
