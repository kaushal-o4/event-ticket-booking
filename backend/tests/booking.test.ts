import { beforeEach, describe, expect, it } from 'vitest';
import { bookingContext } from './bookingContext';
import { daysFromNow, NOW } from './helpers';

describe('POST /api/events/:id/book', () => {
  let t: Awaited<ReturnType<typeof bookingContext>>;
  beforeEach(async () => {
    t = await bookingContext();
  });

  it('books tickets, stores the booking and reduces seats available', async () => {
    const res = await t.book(t.alice, 3);

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      id: expect.any(Number),
      eventId: t.eventId,
      tickets: 3,
      totalPrice: 1498.5,
      status: 'confirmed',
      bookedAt: NOW.toISOString(),
    });
    expect(await t.seatsLeft()).toBe(7);
  });

  it('allows booking every remaining seat', async () => {
    expect((await t.book(t.alice, 10)).status).toBe(201);
    expect(await t.seatsLeft()).toBe(0);
  });

  it.each([
    ['zero', 0],
    ['negative', -2],
    ['fractional', 1.5],
    ['text', 'two'],
    ['missing', undefined],
  ])('rejects a %s ticket count and leaves seats unchanged', async (_label, tickets) => {
    const res = await t.book(t.alice, tickets);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/tickets/);
    expect(await t.seatsLeft()).toBe(10);
  });

  it('rejects more tickets than seats available and leaves seats unchanged', async () => {
    const res = await t.book(t.alice, 11);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Only 10 seats are available');
    expect(await t.seatsLeft()).toBe(10);
  });

  it('rejects booking a sold-out event', async () => {
    await t.book(t.alice, 10);

    const res = await t.book(t.bob, 1);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('This event is sold out');
  });

  it('rejects booking an event that has already started', async () => {
    t.setNow(daysFromNow(10));

    const res = await t.book(t.alice, 1);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('This event has already started and can no longer be booked');
    expect(await t.seatsLeft()).toBe(10);
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const { body } = await t.book(t.alice, 2);
    await t.api.put(`/api/events/${t.eventId}`).set('Authorization', t.admin).send({ price: 999 });

    const mine = await t.myBookings(t.alice);

    expect(mine.body.bookings[0]).toMatchObject({ id: body.booking.id, totalPrice: 999 });
  });

  it('returns 404 for an unknown event and 401 without a token', async () => {
    expect((await t.book(t.alice, 1, 999)).status).toBe(404);
    expect((await t.api.post(`/api/events/${t.eventId}/book`).send({ tickets: 1 })).status).toBe(401);
  });
});
