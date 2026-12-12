import type { Db } from '../db/database';

export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
}

/** What we are happy to send to a client: never the password hash. */
export type PublicUser = Omit<User, 'passwordHash'>;

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  password_hash: string;
  created_at: string;
}

const toUser = (row: UserRow): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  passwordHash: row.password_hash,
  createdAt: row.created_at,
});

export class UserRepository {
  constructor(private readonly db: Db) {}

  findByEmail(email: string): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as unknown as UserRow | undefined;
    return row && toUser(row);
  }

  findById(id: number): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow | undefined;
    return row && toUser(row);
  }

  create(user: Omit<User, 'id'>): User {
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (@name, @email, @passwordHash, @role, @createdAt)`,
      )
      .run(user);
    return { ...user, id: Number(result.lastInsertRowid) };
  }
}

export function toPublicUser({ passwordHash: _hash, ...user }: User): PublicUser {
  return user;
}
