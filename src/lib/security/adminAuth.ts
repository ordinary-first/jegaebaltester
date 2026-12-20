import crypto from 'crypto';
import { cookies } from 'next/headers';

export const ADMIN_SESSION_COOKIE = 'mtj_admin_session';

export function getAllowedAdminEmails(): string[] {
  return (process.env.ADMIN_EMAIL_ALLOWLIST ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function signAdminEmail(email: string): string {
  const secret =
    process.env.CRON_SECRET ??
    process.env.GUEST_SESSION_SECRET ??
    'dev-admin-secret';
  const normalized = email.trim().toLowerCase();
  const sig = crypto.createHmac('sha256', secret).update(normalized).digest('hex');
  return `${normalized}.${sig}`;
}

export function verifySignedAdminToken(token: string | undefined): string | null {
  if (!token) return null;
  const lastDot = token.lastIndexOf('.');
  if (lastDot <= 0) return null;
  const email = token.slice(0, lastDot).toLowerCase();
  const allowed = getAllowedAdminEmails();
  if (allowed.length > 0 && !allowed.includes(email)) {
    return null;
  }
  const expected = signAdminEmail(email);
  if (expected.length !== token.length) return null;
  const valid = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
  return valid ? email : null;
}

export async function getAuthenticatedAdminEmail(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifySignedAdminToken(token);
}
