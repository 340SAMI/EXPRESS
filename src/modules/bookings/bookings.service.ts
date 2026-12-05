import { pool } from "../../db";
import type { QueryResultRow } from "pg";
import type { CreateBookingInput, CreatedBooking } from "./type.bookings";

interface EventForBooking {
  organizer_id: number;
  date: Date;
  available_seats: number;
  price: string;
}

type CreateBookingResult =
  | { status: "event_not_found" }
  | { status: "own_event" }
  | { status: "event_passed" }
  | { status: "insufficient_seats" }
  | { status: "created"; booking: CreatedBooking };

export const createBooking = async (
  input: CreateBookingInput,
  attendeeId: number,
): Promise<CreateBookingResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const eventResult = await client.query<EventForBooking>(
      `SELECT organizer_id, date, available_seats, price
      FROM events
      WHERE id = $1
      FOR UPDATE`,
      [input.event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      return { status: "event_not_found" };
    }
    if (event.organizer_id === attendeeId) {
      await client.query("ROLLBACK");
      return { status: "own_event" };
    }
    if (event.date.getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return { status: "event_passed" };
    }
    if (event.available_seats < input.tickets_booked) {
      await client.query("ROLLBACK");
      return { status: "insufficient_seats" };
    }

    await client.query(
      `UPDATE events
      SET available_seats = available_seats - $1, updated_at = NOW()
      WHERE id = $2`,
      [input.tickets_booked, input.event_id],
    );
    const bookingResult = await client.query<CreatedBooking>(
      `INSERT INTO bookings (
        event_id, attendee_id, tickets_booked, total_price, status
      )
      VALUES ($1, $2, $3, $4::numeric * $3, 'confirmed')
      RETURNING id, event_id, attendee_id, tickets_booked, total_price,
        status, created_at, updated_at`,
      [input.event_id, attendeeId, input.tickets_booked, event.price],
    );
    const booking = bookingResult.rows[0];

    if (!booking) throw new Error("Booking creation returned no row");

    await client.query("COMMIT");
    return { status: "created", booking };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export interface UserBookingRow extends QueryResultRow {
  id: number;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
}

export interface CancelBookingRow extends QueryResultRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
  event_date: Date;
}

type CancelBookingResult =
  | { status: "not_found" }
  | { status: "forbidden" }
  | { status: "already_cancelled" }
  | { status: "event_passed" }
  | { status: "cancelled"; booking: CreatedBooking };

export const getBookings = async (attendeeId: number) => {
  const result = await pool.query<UserBookingRow>(
    `SELECT b.id, b.event_id,
      e.title AS event_title, e.date AS event_date, e.location AS event_location,
      b.tickets_booked, b.total_price, b.status, b.created_at
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC`,
    [attendeeId],
  );

  return result.rows.map((booking) => ({
    id: booking.id,
    event: {
      id: booking.event_id,
      title: booking.event_title,
      date: booking.event_date,
      location: booking.event_location,
    },
    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at,
  }));
};

export const cancelBooking = async (
  bookingId: number,
  userId: number,
): Promise<CancelBookingResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await client.query<CancelBookingRow>(
      `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked,
        b.total_price, b.status, b.created_at, b.updated_at,
        e.date AS event_date
      FROM bookings b
      JOIN events e ON e.id = b.event_id
      WHERE b.id = $1
      FOR UPDATE OF b`,
      [bookingId],
    );
    const booking = result.rows[0];

    if (!booking) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }
    if (booking.attendee_id !== userId) {
      await client.query("ROLLBACK");
      return { status: "forbidden" };
    }
    if (booking.status === "cancelled") {
      await client.query("ROLLBACK");
      return { status: "already_cancelled" };
    }
    if (booking.event_date.getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return { status: "event_passed" };
    }

    await client.query(
      `UPDATE bookings
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1`,
      [bookingId],
    );
    await client.query(
      `UPDATE events
      SET available_seats = available_seats + $1, updated_at = NOW()
      WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );
    const updatedResult = await client.query<CreatedBooking>(
      `SELECT id, event_id, attendee_id, tickets_booked, total_price,
        status, created_at, updated_at
      FROM bookings
      WHERE id = $1`,
      [bookingId],
    );
    const updatedBooking = updatedResult.rows[0];
    if (!updatedBooking) throw new Error("Booking cancellation returned no row");

    await client.query("COMMIT");
    return { status: "cancelled", booking: updatedBooking };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
