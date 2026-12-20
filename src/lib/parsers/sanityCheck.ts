import type { RegistryVisionExtract } from './registryVision';

export interface SanityCheckFlag {
  field: 'currentOwnerAcquiredDate' | 'landShareM2' | 'conversionDate';
  extractedValue: string | number | null;
  expectedValue?: string | number | null;
  reason: string;
}

export interface SanityCheckResult {
  confidence: 'HIGH' | 'LOW';
  flags: SanityCheckFlag[];
  correctedLandShareM2?: number;
}

function isoDateMatchesAuditTokens(isoDate: string, auditTokens: string[]): boolean {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = match[1]!;
  const monthNum = String(Number(match[2]));
  const dayNum = String(Number(match[3]));
  const monthPad = match[2]!;
  const dayPad = match[3]!;

  const normalizedJoined = auditTokens.join(' | ');
  const patterns = [
    `${year}-${monthPad}-${dayPad}`,
    `${year}.${monthPad}.${dayPad}`,
    `${year}/${monthPad}/${dayPad}`,
    `${year}.${monthNum}.${dayNum}`,
    `${year}년 ${monthNum}월 ${dayNum}일`,
    `${year}년${monthNum}월${dayNum}일`,
    `${year}년 ${monthPad}월 ${dayPad}일`,
  ];

  return patterns.some((p) => normalizedJoined.includes(p));
}

/**
 * Vision LLM 추출 결과를 비식별 숫자·날짜 토큰(nonPiiAuditTokens) 및 대지권 비율 산식으로 교차 검증한다.
 * 불일치 시 confidence: 'LOW'를 반환해 재추출 또는 사용자 확인 모달을 트리거한다.
 */
export function runVisionSanityCheck(
  extracted: RegistryVisionExtract,
  nonPiiAuditTokens: string[]
): SanityCheckResult {
  const flags: SanityCheckFlag[] = [];
  let correctedLandShareM2: number | undefined;

  // 1. 현 소유자 취득일 교차 검증 (auditTokens가 비어있지 않을 때)
  if (extracted.currentOwnerAcquiredDate && nonPiiAuditTokens.length > 0) {
    const matched = isoDateMatchesAuditTokens(
      extracted.currentOwnerAcquiredDate,
      nonPiiAuditTokens
    );
    if (!matched) {
      flags.push({
        field: 'currentOwnerAcquiredDate',
        extractedValue: extracted.currentOwnerAcquiredDate,
        reason: `등기부 텍스트 토큰에서 현 소유자 취득일(${extracted.currentOwnerAcquiredDate})이 직접 확인되지 않았습니다.`,
      });
    }
  }

  // 2. 대지지분 산식 교차 검증: totalLandAreaM2 * (numerator / denominator) ± 0.1㎡
  if (
    extracted.totalLandAreaM2 !== null &&
    extracted.landShareNumerator !== null &&
    extracted.landShareDenominator !== null &&
    extracted.landShareDenominator > 0
  ) {
    const expected = Number(
      (
        (extracted.totalLandAreaM2 * extracted.landShareNumerator) /
        extracted.landShareDenominator
      ).toFixed(2)
    );
    if (
      extracted.landShareM2 === null ||
      Math.abs(extracted.landShareM2 - expected) > 0.1
    ) {
      correctedLandShareM2 = expected;
      flags.push({
        field: 'landShareM2',
        extractedValue: extracted.landShareM2,
        expectedValue: expected,
        reason: `추출된 대지지분(${extracted.landShareM2 ?? '누락'}㎡)이 대지권 비율 재계산값(${expected}㎡)과 ±0.1㎡를 초과해 차이가 납니다.`,
      });
    }
  }

  // 3. 다가구→다세대 전환일 교차 검증
  if (
    extracted.hasMultiToVillaConversion &&
    extracted.conversionDate &&
    nonPiiAuditTokens.length > 0
  ) {
    const matched = isoDateMatchesAuditTokens(extracted.conversionDate, nonPiiAuditTokens);
    if (!matched) {
      flags.push({
        field: 'conversionDate',
        extractedValue: extracted.conversionDate,
        reason: `추출된 다세대 전환일(${extracted.conversionDate})이 원문 날짜 토큰에서 직접 확인되지 않았습니다.`,
      });
    }
  }

  return {
    confidence: flags.length === 0 ? 'HIGH' : 'LOW',
    flags,
    correctedLandShareM2,
  };
}
