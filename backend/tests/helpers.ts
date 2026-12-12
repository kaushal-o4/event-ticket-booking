import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app';
import { UserRepository } from '../src/auth/userRepository';
import { openDatabase } from '../src/db/database';

/** A fixed "now" so date-based rules are deterministic in tests. */
export const NOW = new Date('2027-01-01T10:00:00.000Z');

/** ISO timestamp `days` days after NOW (negative = in the past). */
export const daysFromNow = (days: number) => new Date(NOW.getTime() + days * 86_400_000).toISOString();

export function buildTestApp(now: Date = NOW) {
  const db = openDatabase(':memory:');
  let current = now;
  const clock = { now: () => current };
  const app = createApp({ db, clock, jwtSecret: 'test-secret' });
  const api = request(app);

  /** Moves the test clock, e.g. to simulate an event having started. */
  const setNow = (date: Date | string) => {
    current = new Date(date);
  };

  /** Registers a normal user and returns their bearer header value. */
  const userToken = async (email = 'user@example.com') => {
    const res = await api.post('/api/auth/register').send({ name: 'User', email, password: 'secret123' });
    return `Bearer ${res.body.token}`;
  };

  /** Inserts an admin directly (admins cannot self-register) and logs in. */
  const adminToken = async () => {
    new UserRepository(db).create({
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
      passwordHash: bcrypt.hashSync('admin123', 4),
      createdAt: now.toISOString(),
    });
    const res = await api.post('/api/auth/login').send({ email: 'admin@example.com', password: 'admin123' });
    return `Bearer ${res.body.token}`;
  };

  return { app, db, clock, api, setNow, userToken, adminToken };
}

export const sampleEvent = (overrides: Record<string, unknown> = {}) => ({
  code: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'Arena Pune',
  category: 'concert',
  startsAt: daysFromNow(10),
  price: 499.5,
  seatsAvailable: 100,
  ...overrides,
});
