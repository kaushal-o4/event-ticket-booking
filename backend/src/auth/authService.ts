import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { Clock } from '../clock';
import { ConflictError, UnauthorizedError } from '../errors';
import { parse } from '../validation';
import { UserRepository, toPublicUser, type PublicUser } from './userRepository';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'name is required').max(100),
  email: z.string().trim().toLowerCase().pipe(z.email('a valid email is required')),
  password: z.string().min(6, 'password must be at least 6 characters').max(200),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'email is required'),
  password: z.string().min(1, 'password is required'),
});

/** The identity carried inside a verified token. */
export interface AuthPrincipal {
  userId: number;
  role: 'user' | 'admin';
}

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

  /** Same message for unknown email and wrong password, so accounts cannot be probed. */
  login(input: unknown): AuthResult {
    const { email, password } = parse(loginSchema, input);
    const user = this.users.findByEmail(email);
    if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
      throw new UnauthorizedError('Invalid email or password');
    }
    return this.issueToken(user);
  }

  /** Verifies a JWT and returns who it belongs to, or throws 401. */
  verifyToken(token: string): AuthPrincipal {
    try {
      const payload = jwt.verify(token, this.jwtSecret) as jwt.JwtPayload;
      const user = this.users.findById(Number(payload.sub));
      if (!user) throw new Error('user no longer exists');
      return { userId: user.id, role: user.role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  currentUser(userId: number): PublicUser {
    const user = this.users.findById(userId);
    if (!user) throw new UnauthorizedError();
    return toPublicUser(user);
  }

  private issueToken(user: Parameters<typeof toPublicUser>[0]): AuthResult {
    const token = jwt.sign({ sub: String(user.id), role: user.role }, this.jwtSecret, { expiresIn: '7d' });
    return { token, user: toPublicUser(user) };
  }
}
