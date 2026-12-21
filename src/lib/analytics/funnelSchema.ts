import { z } from 'zod';

export const FUNNEL_EVENT_NAMES = [
  'landing_view',
  'free_lookup_submit',
  'sample_report_view',
  'inspect_start_view',
  'pdf_upload_masked',
  'checkout_click',
  'payment_complete',
  'report_pdf_print_or_copy',
] as const;

export type FunnelEventName = (typeof FUNNEL_EVENT_NAMES)[number];

export const FUNNEL_EVENT_META: Record<
  FunnelEventName,
  { step: number; label: string; targetSignal: string }
> = {
  landing_view: {
    step: 1,
    label: '랜딩 방문',
    targetSignal: '유입 채널별 방문 추이',
  },
  free_lookup_submit: {
    step: 2,
    label: '무료 1차 조회 실행',
    targetSignal: '방문자 대비 30% 이상',
  },
  sample_report_view: {
    step: 3,
    label: '100% 공개 샘플 열람',
    targetSignal: '샘플 열람 후 검사 전환 기여',
  },
  inspect_start_view: {
    step: 4,
    label: '정밀 검사 진입',
    targetSignal: '무료 조회 → 정밀 검사 연결률',
  },
  pdf_upload_masked: {
    step: 5,
    label: 'PDF 로컬 마스킹 통과',
    targetSignal: '개인정보 불안 허들 통과율',
  },
  checkout_click: {
    step: 6,
    label: '결제 버튼 클릭',
    targetSignal: '단건 vs 3건 패스 선택 비중',
  },
  payment_complete: {
    step: 7,
    label: '결제·잠금 해제 완료',
    targetSignal: 'Stage 1 목표: 첫 50건',
  },
  report_pdf_print_or_copy: {
    step: 8,
    label: 'PDF 저장 · 방어 키트 복사',
    targetSignal: '유료 리포트 실사용 만족도',
  },
};

const MetaPrimitiveSchema = z.union([
  z.string().max(80),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

export const FunnelEventPayloadSchema = z.object({
  eventName: z.enum(FUNNEL_EVENT_NAMES),
  sessionId: z.string().trim().min(4).max(64).optional(),
  path: z.string().trim().max(200).optional(),
  referrerHost: z.string().trim().max(120).optional(),
  utmSource: z.string().trim().max(80).optional(),
  meta: z.record(z.string().max(40), MetaPrimitiveSchema).optional(),
});

export type FunnelEventPayload = z.infer<typeof FunnelEventPayloadSchema>;

// Zero-PII 가드레일: 개인정보·주소·민감 키는 서버 계측 저장 전 자동 제거
const BLOCKED_META_KEYS = new Set([
  'email',
  'buyeremail',
  'phone',
  'tel',
  'name',
  'owner',
  'ownername',
  'address',
  'fulladdress',
  'jumin',
  'rrn',
  'ssn',
  'password',
  'token',
  'secret',
]);

export function sanitizeFunnelMeta(
  rawMeta?: Record<string, string | number | boolean | null>
): Record<string, string | number | boolean | null> {
  if (!rawMeta) return {};
  const clean: Record<string, string | number | boolean | null> = {};
  let count = 0;

  for (const [key, value] of Object.entries(rawMeta)) {
    if (count >= 12) break;
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!normalizedKey || BLOCKED_META_KEYS.has(normalizedKey)) continue;
    if (typeof value === 'string') {
      // 주민번호 패턴 또는 이메일 형태가 우연히 섞여 들어오면 즉시 차단
      if (/\d{6}-?\d{7}/.test(value) || /\S+@\S+\.\S+/.test(value)) continue;
      clean[key] = value.slice(0, 80);
    } else {
      clean[key] = value;
    }
    count += 1;
  }

  return clean;
}
