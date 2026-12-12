import { z } from 'zod';
import type { Clock } from '../clock';
import { ConflictError, NotFoundError, ValidationError } from '../errors';
import { parse } from '../validation';
import { CATEGORIES, toCents, toEventDto, type EventDto } from './event';
import type { EventRepository } from './eventRepository';

const isoDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'must be a valid date and time')
  .transform((value) => new Date(value).toISOString());

const eventFields = {
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,30}$/, 'must be 2-30 letters, digits or dashes'),
  name: z.string().trim().min(1, 'is required').max(120),
  venue: z.string().trim().min(1, 'is required').max(120),
  category: z.enum(CATEGORIES, { error: `must be one of ${CATEGORIES.join(', ')}` }),
  description: z.string().trim().max(2000).default(''),
  startsAt: isoDate,
  price: z.number({ error: 'must be a number' }).min(0, 'cannot be negative').max(1_000_000),
  seatsAvailable: z.number({ error: 'must be a number' }).int('must be a whole number').min(0, 'cannot be negative'),
};

const createSchema = z.object(eventFields);

// The description default only applies on create; on update a missing
// description must mean "leave it alone", not "reset it to empty".
const updateSchema = z
  .object({ ...eventFields, description: z.string().trim().max(2000) })
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), 'Provide at least one field to update');

/** Query-string numbers arrive as text, so coerce them but keep a clear message. */
const queryNumber = z.coerce.number({ error: 'must be a number' }).min(0, 'cannot be negative');

const searchSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: eventFields.category.optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    minPrice: queryNumber.optional(),
    maxPrice: queryNumber.optional(),
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice must not be greater than maxPrice', path: ['minPrice'] },
  )
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: 'from must be before to', path: ['from'] });

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  create(input: unknown): EventDto {
    const data = parse(createSchema, input);
    this.assertInFuture(data.startsAt);
    this.assertCodeIsFree(data.code);

    const { price, ...rest } = data;
    const event = this.events.create({
      ...rest,
      priceCents: toCents(price),
      createdAt: this.clock.now().toISOString(),
    });
    return toEventDto(event);
  }

  listUpcoming(): EventDto[] {
    return this.events.listStartingAfter(this.clock.now().toISOString()).map(toEventDto);
  }

  get(id: number): EventDto {
    return toEventDto(this.findOrThrow(id));
  }

  /**
   * Searches by any combination of filters. Without a `from` date only upcoming
   * events are returned, matching what users see on the dashboard.
   */
  search(query: unknown): EventDto[] {
    const q = parse(searchSchema, query);
    return this.events
      .search({
        name: q.name || undefined,
        venue: q.venue || undefined,
        category: q.category,
        from: q.from ?? this.clock.now().toISOString(),
        to: q.to,
        minPriceCents: q.minPrice === undefined ? undefined : toCents(q.minPrice),
        maxPriceCents: q.maxPrice === undefined ? undefined : toCents(q.maxPrice),
      })
      .map(toEventDto);
  }

  /** Partial update: only the fields sent are changed. */
  update(id: number, input: unknown): EventDto {
    const existing = this.findOrThrow(id);
    const changes = parse(updateSchema, input);
    if (changes.code) this.assertCodeIsFree(changes.code, id);
    if (changes.startsAt) this.assertInFuture(changes.startsAt);

    const { price, ...rest } = changes;
    const definedRest = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
    const updated = this.events.update({
      ...existing,
      ...definedRest,
      ...(price === undefined ? {} : { priceCents: toCents(price) }),
    });
    return toEventDto(updated);
  }

  delete(id: number): void {
    if (!this.events.delete(id)) throw new NotFoundError(`Event ${id} not found`);
  }

  private findOrThrow(id: number) {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError(`Event ${id} not found`);
    return event;
  }

  /** Event codes are unique; `exceptId` lets an event keep its own code on update. */
  private assertCodeIsFree(code: string, exceptId?: number) {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== exceptId) {
      throw new ConflictError(`An event with code ${code} already exists`);
    }
  }

  private assertInFuture(startsAt: string) {
    if (new Date(startsAt) <= this.clock.now()) {
      throw new ValidationError('startsAt: must be in the future');
    }
  }
}
