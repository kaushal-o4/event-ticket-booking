import { describe, it, expect } from 'vitest';
import { buildTestApp } from './helpers';

const alice = { name: 'Alice', email: 'alice@example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without the password', async () => {
    const { api } = buildTestApp();

    const res = await api.post('/api/auth/register').send(alice);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@example.com', role: 'user' });
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects a duplicate email with 409', async () => {
    const { api } = buildTestApp();
    await api.post('/api/auth/register').send(alice);

    const res = await api.post('/api/auth/register').send({ ...alice, name: 'Other' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it('treats emails case-insensitively', async () => {
    const { api } = buildTestApp();
    await api.post('/api/auth/register').send(alice);

    const res = await api.post('/api/auth/register').send({ ...alice, email: 'ALICE@example.com' });

    expect(res.status).toBe(409);
  });

  it.each([
    [{ ...alice, email: 'not-an-email' }, /email/i],
    [{ ...alice, password: '123' }, /password/i],
    [{ ...alice, name: '' }, /name/i],
  ])('rejects invalid input %#', async (body, message) => {
    const { api } = buildTestApp();

    const res = await api.post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });

  it('never lets a user register themselves as admin', async () => {
    const { api } = buildTestApp();

    const res = await api.post('/api/auth/register').send({ ...alice, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });
});
