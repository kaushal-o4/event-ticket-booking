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

  // Must be registered before "/:id" so "search" is not read as an id.
  router.get('/search', (req, res) => {
    res.json({ events: events.search(req.query) });
  });

  router.get('/:id', (req, res) => {
    res.json({ event: events.get(idParam(req.params.id)) });
  });

  router.put('/:id', requireAdmin, (req, res) => {
    res.json({ event: events.update(idParam(req.params.id), req.body) });
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    events.delete(idParam(req.params.id));
    res.status(204).end();
  });

  return router;
}
