import { Router } from 'express';
import { principalOf, requireAuth } from './authMiddleware';
import type { AuthService } from './authService';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', (req, res) => {
    res.status(201).json(auth.register(req.body));
  });

  router.post('/login', (req, res) => {
    res.json(auth.login(req.body));
  });

  router.get('/me', requireAuth(auth), (req, res) => {
    res.json({ user: auth.currentUser(principalOf(req).userId) });
  });

  return router;
}
