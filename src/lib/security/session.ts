import crypto from 'crypto';
import { cookies } from 'next/headers';

export const GUEST_SESSION_COOKIE = 'mtj_guest_session';

export function hashGuestSessionToken(rawToken: string): string {
  const secret = process.env.GUEST_SESSION_SECRET ?? 'dev-guest-session-secret';
  return crypto.createHmac('sha256', secret).update(rawToken).digest('hex');
}

export function generateGuestSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function getOrCreateGuestSession(): Promise<{
  rawToken: string;
  sessionHash: string;
  isNew: boolean;
}> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_SESSION_COOKIE)?.value;
  if (existing && existing.length >= 32) {
    return {
      rawToken: existing,
      sessionHash: hashGuestSessionToken(existing),
      isNew: false,
    };
  }
  const rawToken = generateGuestSessionToken();
  return {
    rawToken,
    sessionHash: hashGuestSessionToken(rawToken),
    isNew: true,
  };
}
