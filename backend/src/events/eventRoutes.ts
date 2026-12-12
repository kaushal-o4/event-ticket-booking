import { Router } from 'express';
import { requireAdmin } from '../auth/authMiddleware';
import { ValidationError } from '../errors';
import type { EventService } from './eventService';

/** Parses a positive integer route parameter such as :id. */
export function idParam(value: string | string[] | undefined): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new ValidationError('id must be a positive whole number');
  return id;
}

/** Routes under /api/events. The caller mounts requireAuth in front. */
export function eventRoutes(events: EventService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({ events: events.listUpcoming() });
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json({ event: events.create(req.body) });
  });

  router.get('/:id', (req, res) => {
    res.json({ event: events.get(idParam(req.params.id)) });
  });

  return router;
}
