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

/** All filters are optional; dates are ISO strings, prices are in paise. */
export interface EventFilter {
  name?: string;
  venue?: string;
  category?: Category;
  from?: string;
  to?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (ch) => `\\${ch}`);

export class EventRepository {
  constructor(private readonly db: Db) {}

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as unknown as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as unknown as EventRow | undefined;
    return row && toEvent(row);
  }

  listStartingAfter(isoDate: string): Event[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at, id')
      .all(isoDate) as unknown as EventRow[];
    return rows.map(toEvent);
  }

  /** Builds a parameterised WHERE clause from whichever filters are present. */
  search(filter: EventFilter): Event[] {
    const clauses: string[] = [];
    const params: Record<string, string | number> = {};

    if (filter.name) {
      clauses.push("name LIKE @name ESCAPE '\\'");
      params.name = `%${escapeLike(filter.name)}%`;
    }
    if (filter.venue) {
      clauses.push("venue LIKE @venue ESCAPE '\\'");
      params.venue = `%${escapeLike(filter.venue)}%`;
    }
    if (filter.category) {
      clauses.push('category = @category');
      params.category = filter.category;
    }
    if (filter.from) {
      clauses.push('starts_at >= @from');
      params.from = filter.from;
    }
    if (filter.to) {
      clauses.push('starts_at <= @to');
      params.to = filter.to;
    }
    if (filter.minPriceCents !== undefined) {
      clauses.push('price_cents >= @minPriceCents');
      params.minPriceCents = filter.minPriceCents;
    }
    if (filter.maxPriceCents !== undefined) {
      clauses.push('price_cents <= @maxPriceCents');
      params.maxPriceCents = filter.maxPriceCents;
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db.prepare(`SELECT * FROM events ${where} ORDER BY starts_at, id`).all(params) as unknown as EventRow[];
    return rows.map(toEvent);
  }

  update(event: Event): Event {
    this.db
      .prepare(
        `UPDATE events SET code = @code, name = @name, venue = @venue, category = @category,
           description = @description, starts_at = @startsAt, price_cents = @priceCents,
           seats_available = @seatsAvailable
         WHERE id = @id`,
      )
      .run({
        id: event.id,
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        description: event.description,
        startsAt: event.startsAt,
        priceCents: event.priceCents,
        seatsAvailable: event.seatsAvailable,
      });
    return event;
  }

  /**
   * Atomically takes `count` seats. The WHERE guard means two concurrent
   * bookings can never push seats below zero. Returns false if not enough.
   */
  takeSeats(id: number, count: number): boolean {
    return (
      this.db
        .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
        .run(count, id, count).changes > 0
    );
  }

  addSeats(id: number, count: number): void {
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(count, id);
  }

  delete(id: number): boolean {
    return this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes > 0;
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
