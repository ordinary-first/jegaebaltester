import { describe, expect, it } from 'vitest';
import {
  FUNNEL_EVENT_NAMES,
  FunnelEventPayloadSchema,
  sanitizeFunnelMeta,
} from './funnelSchema';

describe('Zero-PII 8대 전환 퍼널 계측 스키마', () => {
  it('필수 8대 이벤트만 허용하고 미등록 이벤트명은 거부한다', () => {
    expect(FUNNEL_EVENT_NAMES).toHaveLength(8);
    for (const eventName of FUNNEL_EVENT_NAMES) {
      const parsed = FunnelEventPayloadSchema.safeParse({
        eventName,
        path: '/',
        meta: { mode: 'direct' },
      });
      expect(parsed.success).toBe(true);
    }

    const invalid = FunnelEventPayloadSchema.safeParse({
      eventName: 'unknown_event',
      path: '/',
    });
    expect(invalid.success).toBe(false);
  });

  it('개인정보(이메일·주소·주민번호 패턴·성명 키)는 메타 정화 단계에서 즉시 제거한다', () => {
    const sanitized = sanitizeFunnelMeta({
      planType: 'PACK3_59K',
      mode: 'direct',
      email: 'user@example.com',
      fullAddress: '서울특별시 동작구 상도동 279',
      ownerName: '홍길동',
      randomFieldWithRrn: '900101-1234567',
      randomFieldWithEmail: 'leak@test.co.kr',
      pageCount: 4,
      isSample: false,
    });

    expect(sanitized).toEqual({
      planType: 'PACK3_59K',
      mode: 'direct',
      pageCount: 4,
      isSample: false,
    });
  });
});
