import { describe, expect, it } from 'vitest';
import { buildTestApp, daysFromNow, sampleEvent } from './helpers';

describe('cross-cutting API behaviour', () => {
  it('returns 400 for a malformed JSON body', async () => {
    const { api } = buildTestApp();

    const res = await api.post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Request body is not valid JSON');
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const { api } = buildTestApp();

    const res = await api.get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Route not found');
  });

  it('exposes a health check', async () => {
    const { api } = buildTestApp();

    expect((await api.get('/api/health')).body).toEqual({ status: 'ok' });
  });
});

describe('event date rules on update', () => {
  it('does not allow moving an event into the past', async () => {
    const { api, adminToken } = buildTestApp();
    const admin = await adminToken();
    const { body } = await api.post('/api/events').set('Authorization', admin).send(sampleEvent());

    const res = await api
      .put(`/api/events/${body.event.id}`)
      .set('Authorization', admin)
      .send({ startsAt: daysFromNow(-2) });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('startsAt: must be in the future');
  });
});
