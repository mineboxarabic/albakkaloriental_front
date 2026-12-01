import type { JWTPayload } from 'jose';

export const B2B_TOKEN_AUDIENCE = 'alimexpress:b2b';

/** Legacy email-bearing sessions remain valid during the backend-first rollout. */
export function isProSessionClaims(payload: JWTPayload): boolean {
  if (typeof payload.sub !== 'string' || !payload.sub) return false;
  if (payload.aud === undefined) return typeof payload.email === 'string';
  return payload.aud === B2B_TOKEN_AUDIENCE && (payload.email === null || typeof payload.email === 'string');
}
