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
