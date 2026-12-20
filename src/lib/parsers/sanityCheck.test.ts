import { describe, expect, it } from 'vitest';
import { extractNonPiiAuditTokens, isPiiTextItem } from './maskPiiClient';
import { runVisionSanityCheck } from './sanityCheck';
import type { RegistryVisionExtract } from './registryVision';

function makeBaseExtract(overrides: Partial<RegistryVisionExtract> = {}): RegistryVisionExtract {
  return {
    landCategory: '대',
    totalLandAreaM2: 248.2,
    landShareNumerator: 24.82,
    landShareDenominator: 248.2,
    landShareM2: 24.82,
    exclusiveAreaM2: 36.5,
    ownerCount: 1,
    isSpouseJointOnly: false,
    currentOwnerAcquiredDate: '2020-05-15',
    preservationRegDate: '2018-12-05',
    acquisitionCause: 'SALE',
    activeEncumbrances: [],
    pastLeaseOrderCount: 1,
    landSplitDates: [],
    conversionEvents: [],
    hasMultiToVillaConversion: false,
    conversionDate: null,
    landBuildingOwnerMismatch: false,
    shareTransferEvents: [],
    ...overrides,
  };
}

describe('로컬 PII 마스킹 & Vision Sanity Check 단위 테스트', () => {
  it('주민등록번호 3종 패턴 및 소유자 직후 한글 성명을 PII로 정확히 탐지한다', () => {
    expect(isPiiTextItem('850101-1234567')).toBe(true);
    expect(isPiiTextItem('850101-2******')).toBe(true);
    expect(isPiiTextItem('850101-*******')).toBe(true);
    expect(isPiiTextItem('홍길동', '소유자')).toBe(true);
    expect(isPiiTextItem('소유자 김철수')).toBe(true);
    expect(isPiiTextItem('2020년 5월 15일', '접수')).toBe(false);
    expect(isPiiTextItem('36.5㎡')).toBe(false);
  });

  it('비식별 감사 토큰 추출 시 개인정보를 배제하고 날짜·면적·권리 키워드만 남긴다', () => {
    const tokens = extractNonPiiAuditTokens([
      '소유자 홍길동 850101-1234567',
      '2020년 5월 15일 매매',
      '대지권비율 248.2 분의 24.82',
      '임차권등기명령 말소',
    ]);
    const joined = tokens.join(' ');
    expect(joined).not.toContain('홍길동');
    expect(joined).not.toContain('850101');
    expect(joined).toContain('2020년 5월 15일');
    expect(joined).toContain('임차권등기명령');
  });

  it('날짜 토큰과 대지지분 산식이 모두 일치하면 confidence HIGH를 반환한다', () => {
    const res = runVisionSanityCheck(makeBaseExtract(), [
      '2020년 5월 15일',
      '248.2㎡',
      '248.2 분의 24.82',
    ]);
    expect(res.confidence).toBe('HIGH');
    expect(res.flags).toHaveLength(0);
  });

  it('현 소유자 취득일이 토큰과 불일치하면 confidence LOW 및 플래그를 반환한다', () => {
    const res = runVisionSanityCheck(
      makeBaseExtract({ currentOwnerAcquiredDate: '2021-11-30' }),
      ['2020년 5월 15일', '248.2㎡']
    );
    expect(res.confidence).toBe('LOW');
    expect(res.flags.some((f) => f.field === 'currentOwnerAcquiredDate')).toBe(true);
  });

  it('대지지분이 대지권 비율 계산값과 ±0.1㎡ 초과 차이 시 confidence LOW 및 보정값을 반환한다', () => {
    const res = runVisionSanityCheck(
      makeBaseExtract({
        totalLandAreaM2: 248.2,
        landShareNumerator: 24.82,
        landShareDenominator: 248.2,
        landShareM2: 31.5, // 오파싱
      }),
      ['2020년 5월 15일']
    );
    expect(res.confidence).toBe('LOW');
    expect(res.correctedLandShareM2).toBe(24.82);
    expect(res.flags.some((f) => f.field === 'landShareM2')).toBe(true);
  });
});
