import { describe, expect, it } from 'vitest';
import { sanitizeDeep, sanitizeLegalDisclaimer } from './disclaimerFilter';

describe('Hard Legal Disclaimer Filter 단위 테스트', () => {
  it('단정적 법률 보장 금지 표현 5종을 표준 면책 표현으로 자동 치환한다', () => {
    expect(sanitizeLegalDisclaimer('이 매물은 100% 입주권이 나옵니다.')).toContain(
      '공부상 확인 가능한 항목 기준 위험 신호 미검출'
    );
    expect(sanitizeLegalDisclaimer('안심하고 안전하게 계약하셔도 됩니다.')).toContain(
      '3대 사각지대 및 구청 확인 후 계약을 검토하시기 바랍니다'
    );
    expect(sanitizeLegalDisclaimer('따라서 분양 자격이 확정됩니다.')).toContain(
      '분양자격 결격 신호가 감지되지 않았습니다'
    );
    expect(sanitizeLegalDisclaimer('검토 결과 법적으로 문제가 없습니다.')).toContain(
      '특이 위험 신호가 확인되지 않았습니다'
    );
    expect(sanitizeLegalDisclaimer('이 물건은 무조건 현금청산입니다.')).toContain(
      '구청 유권해석 확인 필수'
    );
  });

  it('중첩된 방어 키트 객체 내부의 모든 문자열에도 재귀적으로 적용된다', () => {
    const cleaned = sanitizeDeep({
      executiveSummary: ['100% 안전 매물입니다.'],
      contractClauses: [{ title: '특약', body: '법적으로 문제가 없습니다.' }],
    });
    expect(cleaned.executiveSummary[0]).not.toContain('100% 안전');
    expect(cleaned.contractClauses[0]?.body).not.toContain('법적으로 문제가 없습니다');
  });
});
