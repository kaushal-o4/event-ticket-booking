import type { Db } from '../db/database';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price at the time of booking x tickets, in paise. */
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** A booking joined with the event it is for (used by "My bookings"). */
export interface BookingWithEvent extends Booking {
  event: { id: number; code: string; name: string; venue: string; category: string; startsAt: string };
}

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

interface BookingWithEventRow extends BookingRow {
  e_code: string;
  e_name: string;
  e_venue: string;
  e_category: string;
  e_starts_at: string;
}

const toBooking = (row: BookingRow): Booking => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  totalPriceCents: row.total_price_cents,
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
});

export class BookingRepository {
  constructor(private readonly db: Db) {}

  findById(id: number): Booking | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as unknown as BookingRow | undefined;
    return row && toBooking(row);
  }

  create(booking: Omit<Booking, 'id'>): Booking {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, status, booked_at, cancelled_at)
         VALUES (@userId, @eventId, @tickets, @totalPriceCents, @status, @bookedAt, @cancelledAt)`,
      )
      .run(booking);
    return { ...booking, id: Number(result.lastInsertRowid) };
  }

  markCancelled(id: number, cancelledAt: string): void {
    this.db.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?").run(cancelledAt, id);
  }

  listForUser(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.code AS e_code, e.name AS e_name, e.venue AS e_venue,
                e.category AS e_category, e.starts_at AS e_starts_at
           FROM bookings b JOIN events e ON e.id = b.event_id
          WHERE b.user_id = ?
          ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as unknown as BookingWithEventRow[];
    return rows.map((row) => ({
      ...toBooking(row),
      event: {
        id: row.event_id,
        code: row.e_code,
        name: row.e_name,
        venue: row.e_venue,
        category: row.e_category,
        startsAt: row.e_starts_at,
      },
    }));
  }
}
