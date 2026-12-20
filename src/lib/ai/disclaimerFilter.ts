/**
 * Hard Legal Disclaimer Filter (스펙 문서 01번 4.2절).
 * 모든 리포트 문구와 Stage 3 LLM 출력물은 반드시 이 필터를 통과해야 한다.
 */

interface DisclaimerRule {
  pattern: RegExp;
  replacement: string;
}

const FORBIDDEN_LEGAL_PATTERNS: DisclaimerRule[] = [
  {
    pattern: /100%\s*(?:입주권|안전|확실|보장)/g,
    replacement: '공부상 확인 가능한 항목 기준 위험 신호 미검출',
  },
  {
    pattern: /안전하게\s*계약(?:하셔도|해도)\s*(?:됩니다|좋습니다)/g,
    replacement:
      '공부상 주요 결격 사유는 감지되지 않았으나, 하단 3대 사각지대 및 구청 확인 후 계약을 검토하시기 바랍니다',
  },
  {
    pattern: /분양\s*자격이\s*(?:확정|보장)됩니다/g,
    replacement: '현행 공개 법령 및 제출 공부 기준 분양자격 결격 신호가 감지되지 않았습니다',
  },
  {
    pattern: /법적으로\s*문제가\s*없습니다/g,
    replacement: '제출된 공부와 공개 법령 대조 결과 특이 위험 신호가 확인되지 않았습니다',
  },
  {
    pattern: /무조건\s*(?:현금청산|물딱지)입니다/g,
    replacement:
      '현행 법령 및 고시 기준 현금청산(분양자격 제한) 위험이 매우 높은 신호가 감지되었습니다(구청 유권해석 확인 필수)',
  },
];

export function sanitizeLegalDisclaimer(input: string): string {
  let output = input;
  for (const rule of FORBIDDEN_LEGAL_PATTERNS) {
    output = output.replace(rule.pattern, rule.replacement);
  }
  return output;
}

export function sanitizeDeep<T>(value: T): T {
  if (typeof value === 'string') {
    return sanitizeLegalDisclaimer(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDeep(item)) as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = sanitizeDeep(v);
    }
    return out as T;
  }
  return value;
}
