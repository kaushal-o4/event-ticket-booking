import { beforeEach, describe, expect, it } from 'vitest';
import { bookingContext } from './bookingContext';

describe('POST /api/events/:id/add-seats (admin only)', () => {
  let t: Awaited<ReturnType<typeof bookingContext>>;
  const addSeats = (token: string, seats: unknown, id = t.eventId) =>
    t.api.post(`/api/events/${id}/add-seats`).set('Authorization', token).send({ seats });

  beforeEach(async () => {
    t = await bookingContext();
  });

  it('adds seats to an event', async () => {
    const res = await addSeats(t.admin, 50);

    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(60);
  });

  it('re-opens a sold-out event for booking', async () => {
    await t.book(t.alice, 10);
    await addSeats(t.admin, 2);

    expect((await t.book(t.bob, 2)).status).toBe(201);
  });

  it.each([0, -5, 2.5, 'many'])('rejects an invalid seat count (%s)', async (seats) => {
    const res = await addSeats(t.admin, seats);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/seats/);
    expect(await t.seatsLeft()).toBe(10);
  });

  it('forbids regular users', async () => {
    expect((await addSeats(t.alice, 5)).status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    expect((await addSeats(t.admin, 5, 999)).status).toBe(404);
  });
});
