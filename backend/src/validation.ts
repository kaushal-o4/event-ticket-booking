import { z } from 'zod';
import { ValidationError } from './errors';

/**
 * Parses untrusted input with a zod schema and turns the first problem into a
 * readable ValidationError, e.g. "email: Invalid email address".
 */
export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const issue = result.error.issues[0];
  const field = issue.path.join('.');
  throw new ValidationError(field ? `${field}: ${issue.message}` : issue.message);
}
