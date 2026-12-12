import { beforeEach, describe, expect, it } from 'vitest';
import { bookingContext } from './bookingContext';
import { NOW } from './helpers';

describe('GET /api/bookings/me', () => {
  let t: Awaited<ReturnType<typeof bookingContext>>;
  beforeEach(async () => {
    t = await bookingContext();
  });

  it("lists only the logged-in user's bookings, newest first, with event details", async () => {
    await t.book(t.alice, 1);
    t.setNow(new Date(NOW.getTime() + 60_000));
    await t.book(t.alice, 2);
    await t.book(t.bob, 4);

    const res = await t.myBookings(t.alice);

    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
    expect(res.body.bookings[0].event).toMatchObject({ id: t.eventId, name: 'Rock Night', venue: 'Arena Pune' });
  });

  it('returns an empty list for a user with no bookings', async () => {
    const res = await t.myBookings(t.bob);

    expect(res.body.bookings).toEqual([]);
  });

  it('requires authentication', async () => {
    expect((await t.api.get('/api/bookings/me')).status).toBe(401);
  });
});
