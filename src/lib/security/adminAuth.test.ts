import { describe, expect, it, vi, afterEach } from 'vitest';
import { signAdminEmail, verifySignedAdminToken } from './adminAuth';

describe('운영자 어드민 서명 토큰 검증 (ADMIN_EMAIL_ALLOWLIST)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('허용 목록에 포함된 운영자 이메일 서명 토큰만 통과시킨다', () => {
    vi.stubEnv('ADMIN_EMAIL_ALLOWLIST', 'owner@example.com, ops@example.com');
    vi.stubEnv('CRON_SECRET', 'test-cron-secret-value');

    const validToken = signAdminEmail('owner@example.com');
    expect(verifySignedAdminToken(validToken)).toBe('owner@example.com');

    const outsiderToken = signAdminEmail('hacker@example.com');
    expect(verifySignedAdminToken(outsiderToken)).toBeNull();

    // 서명 변조 시 거부
    expect(verifySignedAdminToken(`${validToken.slice(0, -2)}ff`)).toBeNull();
  });
});
