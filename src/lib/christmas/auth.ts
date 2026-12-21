import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ChristmasJwtPayload, ChristmasUserRecord } from './types';
import { getChristmasUserById } from './store';

export const CHRISTMAS_COOKIE_NAME = 'daoz360_christmas_token';
const TOKEN_TTL_SECONDS = 24 * 60 * 60; // 24 hours

function getJwtSecret(): string {
  return (
    process.env.CHRISTMAS_JWT_SECRET ||
    process.env.AUTH_SECRET ||
    'daoz360_christmas_jwt_secret_change_in_prod_32b'
  );
}

export function signChristmasJwt(user: ChristmasUserRecord): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), 'utf8').toString('base64url');
  const payloadObj: ChristmasJwtPayload = {
    sub: user._id,
    phone: user.phone,
    name: user.name,
    isAdmin: user.isAdmin,
    iat: nowSec,
    exp: nowSec + TOKEN_TTL_SECONDS,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const signingInput = `${header}.${payload}`;
  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(signingInput)
    .digest('base64url');

  return `${signingInput}.${signature}`;
}

export function verifyChristmasJwt(token: string): ChristmasJwtPayload | null {
  try {
    const parts = token.trim().split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const signingInput = `${header}.${payload}`;
    const expectedSig = crypto
      .createHmac('sha256', getJwtSecret())
      .update(signingInput)
      .digest('base64url');

    if (signature.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as ChristmasJwtPayload;
    if (!decoded?.sub || typeof decoded.exp !== 'number') return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function extractChristmasToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookieToken = req.cookies.get(CHRISTMAS_COOKIE_NAME)?.value;
  if (cookieToken) return cookieToken;
  return null;
}

export function attachChristmasAuthCookie(res: NextResponse, token: string): void {
  res.cookies.set(CHRISTMAS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: TOKEN_TTL_SECONDS,
  });
}

export function clearChristmasAuthCookie(res: NextResponse): void {
  res.cookies.set(CHRISTMAS_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function requireChristmasUser(
  req: NextRequest
): Promise<{ user: ChristmasUserRecord; errorResponse?: never } | { user?: never; errorResponse: NextResponse }> {
  const token = extractChristmasToken(req);
  if (!token) {
    return {
      errorResponse: NextResponse.json({ message: 'Authentication required. Please log in.' }, { status: 401 }),
    };
  }

  const payload = verifyChristmasJwt(token);
  if (!payload) {
    return {
      errorResponse: NextResponse.json({ message: 'Session expired or invalid. Please log in again.' }, { status: 401 }),
    };
  }

  const user = await getChristmasUserById(payload.sub);
  if (!user) {
    return {
      errorResponse: NextResponse.json({ message: 'User account not found.' }, { status: 401 }),
    };
  }

  return { user };
}

export async function requireChristmasAdmin(
  req: NextRequest
): Promise<{ admin: ChristmasUserRecord; errorResponse?: never } | { admin?: never; errorResponse: NextResponse }> {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return { errorResponse: auth.errorResponse };
  if (!auth.user.isAdmin) {
    return {
      errorResponse: NextResponse.json({ message: 'Admin access required.' }, { status: 403 }),
    };
  }
  return { admin: auth.user };
}
