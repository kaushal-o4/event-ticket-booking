import request from 'supertest';
import { createApp } from '../src/app';
import { openDatabase } from '../src/db/database';

/** A fixed "now" so date-based rules are deterministic in tests. */
export const NOW = new Date('2027-01-01T10:00:00.000Z');

export function buildTestApp(now: Date = NOW) {
  const db = openDatabase(':memory:');
  const clock = { now: () => now };
  const app = createApp({ db, clock, jwtSecret: 'test-secret' });
  return { app, db, clock, api: request(app) };
}
