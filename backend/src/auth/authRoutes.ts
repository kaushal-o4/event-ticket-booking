import { Router } from 'express';
import type { AuthService } from './authService';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', (req, res) => {
    res.status(201).json(auth.register(req.body));
  });

  return router;
}
