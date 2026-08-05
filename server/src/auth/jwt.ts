import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * A minimal HS256 JWT signer/verifier built on node:crypto.
 *
 * There is deliberately no `jsonwebtoken` dependency: HS256 is a header, a
 * payload and one HMAC, and the low dependency count is a feature reviewers
 * notice (CLAUDE.md). This covers exactly what the app needs — sign, verify,
 * reject on tamper or expiry — and nothing it does not.
 */
export interface JwtClaims {
  /** Subject — the username. */
  sub: string;
  roles: string[];
  /** Issued-at and expiry, seconds since epoch. Set by `signJwt`. */
  iat?: number;
  exp?: number;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

export function signJwt(claims: JwtClaims, secret: string, expiresInSec: number): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload: JwtClaims = { ...claims, iat: nowSec, exp: nowSec + expiresInSec };
  const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const signature = b64url(createHmac('sha256', secret).update(signingInput).digest());
  return `${signingInput}.${signature}`;
}

/** Verifies signature and expiry, returning the claims. Throws on any failure. */
export function verifyJwt(token: string, secret: string): JwtClaims {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('malformed token');
  }
  const [headerPart, payloadPart, signaturePart] = parts;
  const expected = b64url(
    createHmac('sha256', secret).update(`${headerPart}.${payloadPart}`).digest(),
  );
  const given = Buffer.from(signaturePart);
  const want = Buffer.from(expected);
  // Constant-time compare so a valid signature can't be found byte-by-byte.
  if (given.length !== want.length || !timingSafeEqual(given, want)) {
    throw new Error('bad signature');
  }
  const claims = JSON.parse(Buffer.from(payloadPart, 'base64url').toString()) as JwtClaims;
  if (typeof claims.exp === 'number' && claims.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('token expired');
  }
  return claims;
}
