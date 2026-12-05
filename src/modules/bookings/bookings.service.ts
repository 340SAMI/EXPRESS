import { pool } from "../../db";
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
