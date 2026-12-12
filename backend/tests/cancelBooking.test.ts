import { beforeEach, describe, expect, it } from 'vitest';
import { bookingContext } from './bookingContext';
import { daysFromNow } from './helpers';

describe('POST /api/bookings/:id/cancel', () => {
  let t: Awaited<ReturnType<typeof bookingContext>>;
  let bookingId: number;

  beforeEach(async () => {
    t = await bookingContext();
    bookingId = (await t.book(t.alice, 4)).body.booking.id;
  });

  it('cancels the booking and returns its tickets to the event', async () => {
    const res = await t.cancel(t.alice, bookingId);

    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ id: bookingId, status: 'cancelled' });
    expect(await t.seatsLeft()).toBe(10);
  });

  it('keeps the cancelled booking in the history', async () => {
    await t.cancel(t.alice, bookingId);

    const res = await t.myBookings(t.alice);

    expect(res.body.bookings[0]).toMatchObject({ id: bookingId, status: 'cancelled' });
  });

  it('cannot be cancelled twice, and seats are only returned once', async () => {
    await t.cancel(t.alice, bookingId);

    const res = await t.cancel(t.alice, bookingId);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('This booking is already cancelled');
    expect(await t.seatsLeft()).toBe(10);
  });

  it('only the user who made the booking can cancel it', async () => {
    const res = await t.cancel(t.bob, bookingId);

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('You can only cancel your own bookings');
    expect(await t.seatsLeft()).toBe(6);
  });

  it('an admin cannot cancel somebody else’s booking either', async () => {
    expect((await t.cancel(t.admin, bookingId)).status).toBe(403);
  });

  it('cannot be cancelled once the event has started', async () => {
    t.setNow(daysFromNow(10));

    const res = await t.cancel(t.alice, bookingId);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('This event has already started, so the booking can no longer be cancelled');
    expect(await t.seatsLeft()).toBe(6);
  });

  it('returns 404 for an unknown booking', async () => {
    const res = await t.cancel(t.alice, 999);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Booking 999 not found');
  });
});
