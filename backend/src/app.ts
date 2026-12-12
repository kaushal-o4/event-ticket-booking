import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import { requireAuth } from './auth/authMiddleware';
import { authRoutes } from './auth/authRoutes';
import { AuthService } from './auth/authService';
import { UserRepository } from './auth/userRepository';
import { BookingRepository } from './bookings/bookingRepository';
import { bookingRoutes, eventBookingRoutes } from './bookings/bookingRoutes';
import { BookingService } from './bookings/bookingService';
import type { Clock } from './clock';
import type { Db } from './db/database';
import { AppError } from './errors';
import { EventRepository } from './events/eventRepository';
import { eventRoutes } from './events/eventRoutes';
import { EventService } from './events/eventService';

export interface AppDeps {
  db: Db;
  clock: Clock;
  jwtSecret: string;
  corsOrigin?: string;
}

/** Composition root: wires repositories, services and routes together. */
export function createApp({ db, clock, jwtSecret, corsOrigin }: AppDeps) {
  const users = new UserRepository(db);
  const auth = new AuthService(users, clock, jwtSecret);
  const eventRepository = new EventRepository(db);
  const events = new EventService(eventRepository, clock);
  const bookings = new BookingService(db, eventRepository, new BookingRepository(db), clock);

  const app = express();
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(auth));
  app.use('/api/events', requireAuth(auth), eventRoutes(events), eventBookingRoutes(bookings));
  app.use('/api/bookings', requireAuth(auth), bookingRoutes(bookings));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });
  app.use(errorHandler);
  return app;
}

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Request body is not valid JSON' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
};
