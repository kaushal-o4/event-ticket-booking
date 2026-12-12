import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { Clock } from '../clock';
import { ConflictError } from '../errors';
import { parse } from '../validation';
import { UserRepository, toPublicUser, type PublicUser } from './userRepository';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'name is required').max(100),
  email: z.string().trim().toLowerCase().pipe(z.email('a valid email is required')),
  password: z.string().min(6, 'password must be at least 6 characters').max(200),
});

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly clock: Clock,
    private readonly jwtSecret: string,
  ) {}

  /** Registers a regular user. Role is never taken from the request. */
  register(input: unknown): AuthResult {
    const { name, email, password } = parse(registerSchema, input);

    if (this.users.findByEmail(email)) {
      throw new ConflictError('That email is already registered');
    }

    const user = this.users.create({
      name,
      email,
      role: 'user',
      passwordHash: bcrypt.hashSync(password, 10),
      createdAt: this.clock.now().toISOString(),
    });
    return this.issueToken(user);
  }

  private issueToken(user: Parameters<typeof toPublicUser>[0]): AuthResult {
    const token = jwt.sign({ sub: String(user.id), role: user.role }, this.jwtSecret, { expiresIn: '7d' });
    return { token, user: toPublicUser(user) };
  }
}
