import { describe, it, expect } from 'vitest';
import { buildTestApp, daysFromNow, sampleEvent } from './helpers';

describe('POST /api/events (admin only)', () => {
  it('lets an admin create an event', async () => {
    const { api, adminToken } = buildTestApp();
    const admin = await adminToken();

    const res = await api.post('/api/events').set('Authorization', admin).send(sampleEvent());

    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      id: expect.any(Number),
      code: 'ROCK-2027',
      name: 'Rock Night',
      venue: 'Arena Pune',
      category: 'concert',
      startsAt: daysFromNow(10),
      price: 499.5,
      seatsAvailable: 100,
    });
  });

  it('normalises the event code to upper case', async () => {
    const { api, adminToken } = buildTestApp();
    const admin = await adminToken();

    const res = await api.post('/api/events').set('Authorization', admin).send(sampleEvent({ code: ' rock-2027 ' }));

    expect(res.body.event.code).toBe('ROCK-2027');
  });

  it('rejects a duplicate event code with 409 and a clear error', async () => {
    const { api, adminToken } = buildTestApp();
    const admin = await adminToken();
    await api.post('/api/events').set('Authorization', admin).send(sampleEvent());

    const res = await api
      .post('/api/events')
      .set('Authorization', admin)
      .send(sampleEvent({ code: 'rock-2027', name: 'Another' }));

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('An event with code ROCK-2027 already exists');
  });

  it('forbids regular users (403)', async () => {
    const { api, userToken } = buildTestApp();
    const user = await userToken();

    const res = await api.post('/api/events').set('Authorization', user).send(sampleEvent());

    expect(res.status).toBe(403);
  });

  it('requires authentication (401)', async () => {
    const { api } = buildTestApp();

    const res = await api.post('/api/events').send(sampleEvent());

    expect(res.status).toBe(401);
  });

  it.each([
    ['unknown category', { category: 'circus' }, /category/],
    ['negative price', { price: -1 }, /price/],
    ['fractional seats', { seatsAvailable: 1.5 }, /seatsAvailable/],
    ['negative seats', { seatsAvailable: -5 }, /seatsAvailable/],
    ['bad date', { startsAt: 'tomorrow' }, /startsAt/],
    ['date in the past', { startsAt: daysFromNow(-1) }, /startsAt/],
    ['missing name', { name: '' }, /name/],
    ['missing venue', { venue: undefined }, /venue/],
  ])('rejects %s with 400', async (_label, override, message) => {
    const { api, adminToken } = buildTestApp();
    const admin = await adminToken();

    const res = await api.post('/api/events').set('Authorization', admin).send(sampleEvent(override));

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    const { api, adminToken, userToken, setNow } = buildTestApp();
    const admin = await adminToken();
    await api.post('/api/events').set('Authorization', admin).send(sampleEvent({ code: 'LATER', startsAt: daysFromNow(20) }));
    await api.post('/api/events').set('Authorization', admin).send(sampleEvent({ code: 'SOON', startsAt: daysFromNow(2) }));
    await api.post('/api/events').set('Authorization', admin).send(sampleEvent({ code: 'PAST', startsAt: daysFromNow(1) }));
    const user = await userToken();
    setNow(daysFromNow(1.5)); // "PAST" has now started

    const res = await api.get('/api/events').set('Authorization', user);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });

  it('requires authentication', async () => {
    const { api } = buildTestApp();

    expect((await api.get('/api/events')).status).toBe(401);
  });
});

describe('GET /api/events/:id', () => {
  it('returns one event', async () => {
    const { api, adminToken } = buildTestApp();
    const admin = await adminToken();
    const created = await api.post('/api/events').set('Authorization', admin).send(sampleEvent());

    const res = await api.get(`/api/events/${created.body.event.id}`).set('Authorization', admin);

    expect(res.status).toBe(200);
    expect(res.body.event.code).toBe('ROCK-2027');
  });

  it('returns 404 for an unknown id', async () => {
    const { api, adminToken } = buildTestApp();
    const admin = await adminToken();

    const res = await api.get('/api/events/999').set('Authorization', admin);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Event 999 not found');
  });
});
