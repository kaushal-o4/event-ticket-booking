import { buildTestApp, daysFromNow, sampleEvent } from './helpers';

/**
 * Shared setup for booking specs: an admin, two users (alice, bob) and one
 * event priced at 499.50 with 10 seats, starting 10 days from NOW.
 */
export async function bookingContext() {
  const ctx = buildTestApp();
  const admin = await ctx.adminToken();
  const alice = await ctx.userToken('alice@example.com');
  const bob = await ctx.userToken('bob@example.com');
  const created = await ctx.api
    .post('/api/events')
    .set('Authorization', admin)
    .send(sampleEvent({ price: 499.5, seatsAvailable: 10, startsAt: daysFromNow(10) }));
  const eventId: number = created.body.event.id;

  const book = (token: string, tickets: unknown, id = eventId) =>
    ctx.api.post(`/api/events/${id}/book`).set('Authorization', token).send({ tickets });

  const seatsLeft = async (id = eventId) =>
    (await ctx.api.get(`/api/events/${id}`).set('Authorization', admin)).body.event.seatsAvailable;

  const cancel = (token: string, bookingId: number) =>
    ctx.api.post(`/api/bookings/${bookingId}/cancel`).set('Authorization', token);

  const myBookings = (token: string) => ctx.api.get('/api/bookings/me').set('Authorization', token);

  return { ...ctx, admin, alice, bob, eventId, book, seatsLeft, cancel, myBookings };
}
