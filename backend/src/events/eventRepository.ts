import type { Db } from '../db/database';
import type { Category, Event } from './event';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  description: string;
  starts_at: string;
  price_cents: number;
  seats_available: number;
  created_at: string;
}

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  description: row.description,
  startsAt: row.starts_at,
  priceCents: row.price_cents,
  seatsAvailable: row.seats_available,
  createdAt: row.created_at,
});

export type NewEvent = Omit<Event, 'id'>;

export class EventRepository {
  constructor(private readonly db: Db) {}

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRow | undefined;
    return row && toEvent(row);
  }

  listStartingAfter(isoDate: string): Event[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at, id')
      .all(isoDate) as EventRow[];
    return rows.map(toEvent);
  }

  create(event: NewEvent): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, description, starts_at, price_cents, seats_available, created_at)
         VALUES (@code, @name, @venue, @category, @description, @startsAt, @priceCents, @seatsAvailable, @createdAt)`,
      )
      .run(event);
    return { ...event, id: Number(result.lastInsertRowid) };
  }
}
