import { z } from 'zod';
import type { Clock } from '../clock';
import { inTransaction, type Db } from '../db/database';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors';
import { toEventDto, type Event, type EventDto } from '../events/event';
import type { EventRepository } from '../events/eventRepository';
import { parse } from '../validation';
import type { Booking, BookingRepository, BookingWithEvent } from './bookingRepository';

// parse() prefixes the field name, so messages read "tickets: must be at least 1".
const wholeNumberAtLeastOne = z
  .number({ error: 'must be a number' })
  .int('must be a whole number')
  .min(1, 'must be at least 1');

const bookSchema = z.object({ tickets: wholeNumberAtLeastOne });
const addSeatsSchema = z.object({ seats: wholeNumberAtLeastOne.max(100_000, 'must be at most 100000') });

/** API shape: money in rupees rather than paise. */
export type BookingDto = Omit<Booking, 'totalPriceCents'> & { totalPrice: number };
export type BookingWithEventDto = Omit<BookingWithEvent, 'totalPriceCents'> & { totalPrice: number };

function toBookingDto<T extends Booking>({ totalPriceCents, ...rest }: T) {
  return { ...rest, totalPrice: totalPriceCents / 100 };
}

export class BookingService {
  constructor(
    private readonly db: Db,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Books tickets for an event. Seat deduction and the booking insert run in one
   * transaction, so a failure leaves seats available exactly as they were.
   */
  book(userId: number, eventId: number, input: unknown): BookingDto {
    const { tickets } = parse(bookSchema, input);
    const now = this.clock.now();

    const booking = inTransaction(this.db, () => {
      const event = this.findEvent(eventId);
      this.assertNotStarted(event, now, 'This event has already started and can no longer be booked');
      if (event.seatsAvailable === 0) throw new ValidationError('This event is sold out');
      if (!this.events.takeSeats(event.id, tickets)) {
        throw new ValidationError(`Only ${event.seatsAvailable} seats are available`);
      }
      return this.bookings.create({
        userId,
        eventId: event.id,
        tickets,
        totalPriceCents: event.priceCents * tickets,
        status: 'confirmed',
        bookedAt: now.toISOString(),
        cancelledAt: null,
      });
    });

    return toBookingDto(booking);
  }

  /** Cancels a booking: owner only, before the event starts, and only once. */
  cancel(userId: number, bookingId: number): BookingDto {
    const now = this.clock.now();

    const cancelled = inTransaction(this.db, () => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError(`Booking ${bookingId} not found`);
      if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
      if (booking.status === 'cancelled') throw new ConflictError('This booking is already cancelled');

      const event = this.findEvent(booking.eventId);
      this.assertNotStarted(event, now, 'This event has already started, so the booking can no longer be cancelled');

      this.bookings.markCancelled(booking.id, now.toISOString());
      this.events.addSeats(event.id, booking.tickets);
      return { ...booking, status: 'cancelled' as const, cancelledAt: now.toISOString() };
    });

    return toBookingDto(cancelled);
  }

  addSeats(eventId: number, input: unknown): EventDto {
    const { seats } = parse(addSeatsSchema, input);
    this.findEvent(eventId);
    this.events.addSeats(eventId, seats);
    return toEventDto(this.findEvent(eventId));
  }

  listForUser(userId: number): BookingWithEventDto[] {
    return this.bookings.listForUser(userId).map(toBookingDto);
  }

  private findEvent(id: number): Event {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError(`Event ${id} not found`);
    return event;
  }

  private assertNotStarted(event: Event, now: Date, message: string) {
    if (new Date(event.startsAt) <= now) throw new ValidationError(message);
  }
}
