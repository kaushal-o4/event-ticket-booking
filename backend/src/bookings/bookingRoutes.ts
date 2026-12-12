import { Router } from 'express';
import { principalOf, requireAdmin } from '../auth/authMiddleware';
import { idParam } from '../events/eventRoutes';
import type { BookingService } from './bookingService';

/** Booking actions nested under an event: /api/events/:id/... */
export function eventBookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.post('/:id/book', (req, res) => {
    const booking = bookings.book(principalOf(req).userId, idParam(req.params.id), req.body);
    res.status(201).json({ booking });
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    res.json({ event: bookings.addSeats(idParam(req.params.id), req.body) });
  });

  return router;
}

/** Routes under /api/bookings. */
export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get('/me', (req, res) => {
    res.json({ bookings: bookings.listForUser(principalOf(req).userId) });
  });

  router.post('/:id/cancel', (req, res) => {
    res.json({ booking: bookings.cancel(principalOf(req).userId, idParam(req.params.id)) });
  });

  return router;
}
