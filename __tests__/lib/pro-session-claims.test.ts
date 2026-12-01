import { expect, it } from 'vitest';
import { isProSessionClaims } from '@/lib/pro-session-claims';
it('accepts explicit professional sessions with no email', () => {
  expect(isProSessionClaims({ sub: 'client', aud: 'alimexpress:b2b', email: null, username: 'ajeco' })).toBe(true);
});
it('keeps existing professional email tokens valid', () => {
  expect(isProSessionClaims({ sub: 'client', email: 'client@example.fr' })).toBe(true);
});
it.each([
  { sub: 'retail', phone: '0612345678' },
  { sub: 'client', email: null, username: 'ajeco' },
  { sub: 'client', aud: 'retail', email: 'client@example.fr' },
])('rejects retail and unscoped email-free sessions (%j)', payload => {
  expect(isProSessionClaims(payload)).toBe(false);
});
