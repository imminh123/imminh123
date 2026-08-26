import { randomBytes } from 'crypto';

// Opaque, stable, URL-safe. Notes have no title to slugify, and their body is
// expected to change (AI rewrites, typo fixes), so ids never derive from text.
export function shortId() {
  return randomBytes(6).toString('base64url');
}
