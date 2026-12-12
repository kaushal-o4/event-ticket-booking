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

describe('POST /api/auth/login', () => {
  it('returns a token for valid credentials', async () => {
    const { api } = buildTestApp();
    await api.post('/api/auth/register').send(alice);

    const res = await api.post('/api/auth/login').send({ email: 'Alice@Example.com', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('alice@example.com');
  });

  it('rejects a wrong password with 401 and a generic message', async () => {
    const { api } = buildTestApp();
    await api.post('/api/auth/register').send(alice);

    const res = await api.post('/api/auth/login').send({ email: alice.email, password: 'wrong-pass' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('rejects an unknown email with the same generic message', async () => {
    const { api } = buildTestApp();

    const res = await api.post('/api/auth/login').send({ email: 'nobody@example.com', password: 'secret123' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('rejects a missing password with 400', async () => {
    const { api } = buildTestApp();

    const res = await api.post('/api/auth/login').send({ email: alice.email });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me (token check)', () => {
  it('returns the current user for a valid bearer token', async () => {
    const { api } = buildTestApp();
    const { body } = await api.post('/api/auth/register').send(alice);

    const res = await api.get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(alice.email);
  });

  it('rejects requests without a token', async () => {
    const { api } = buildTestApp();

    const res = await api.get('/api/auth/me');

    expect(res.status).toBe(401);
  });

  it('rejects a tampered token', async () => {
    const { api } = buildTestApp();
    const { body } = await api.post('/api/auth/register').send(alice);

    const res = await api.get('/api/auth/me').set('Authorization', `Bearer ${body.token}x`);

    expect(res.status).toBe(401);
  });
});
