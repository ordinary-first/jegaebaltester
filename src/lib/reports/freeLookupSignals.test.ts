import { describe, expect, it } from 'vitest';
import {
  calcUtcDaysDiff,
  evaluateFreeLookupSignals,
  normalizeIsoDate,
} from './freeLookupSignals';

describe('freeLookupSignals (28번 패치 무료 1차 조회 날짜 비교 및 이상 신호)', () => {
  it('사당동 1044-1: 기준일(2022-01-28)보다 준공일(2024-02-07)이 +740일 늦으면 빨간 경고를 반환한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: { rightsCutoffDate: '2022-01-28', isToheoje: true },
      building: {
        approvalDate: '2024-02-07',
        mainPurposeName: '공동주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });

    expect(res.isApprovalAfterCutoff).toBe(true);
    expect(res.exceededDays).toBe(740);
    expect(res.hasRedSignal).toBe(true);
    expect(res.topRedBanners).toHaveLength(1);
    expect(res.topRedBanners[0]?.text).toContain('입주권 탈락 사유 의심');
    expect(res.topRedBanners[0]?.text).toContain('2022-01-28');
    expect(res.topRedBanners[0]?.text).toContain('+740일');
    expect(res.amberNotices.some((n) => n.id === 'conversion-check')).toBe(false);
  });

  it('신길동 116-1: 기준일 이전 준공이지만 제2종근린생활시설이면 근생 빨간 경고와 이중 전환 플래그를 활성화한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: { rightsCutoffDate: '2026-04-24', isToheoje: true },
      building: {
        approvalDate: '1972-02-19',
        mainPurposeName: '제2종근린생활시설',
        exclusiveUsage: 'NEIGHBORHOOD_FACILITY',
        hasViolationFlag: false,
      },
    });

    expect(res.isApprovalAfterCutoff).toBe(false);
    expect(res.isGeunsaeng).toBe(true);
    expect(res.hasRedSignal).toBe(true);
    expect(res.topRedBanners[0]?.text).toContain('제2종근린생활시설');
    expect(res.amberNotices.some((n) => n.id === 'conversion-check')).toBe(true);
  });

  it('준공일이 기준일 이전이고 일반 공동주택이면 빨간 경고 없이 기존 일반 안내를 유지한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: { rightsCutoffDate: '2022-01-28', isToheoje: false },
      building: {
        approvalDate: '2018-05-10',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });

    expect(res.isApprovalAfterCutoff).toBe(false);
    expect(res.hasRedSignal).toBe(false);
    expect(res.topRedBanners).toHaveLength(0);
  });

  it('YYYYMMDD 및 YYYY.MM.DD 날짜 포맷도 정확히 정규화해 일수 차이를 계산한다', () => {
    expect(normalizeIsoDate('20240207')).toBe('2024-02-07');
    expect(normalizeIsoDate('2022.01.28')).toBe('2022-01-28');
    expect(calcUtcDaysDiff('2022.01.28', '20240207')).toBe(740);
  });

  it('31번 패치: 집합건물 호수 미선택(requiresUnitSelection=true) 상태에서는 개별 호수 근생 오판을 막고 건물 공통 준공일 경고만 유지한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: { rightsCutoffDate: '2022-01-28', isToheoje: true },
      building: {
        approvalDate: '2024-02-07',
        mainPurposeName: '',
        exclusiveUsage: 'OTHER',
        hasViolationFlag: false,
        requiresUnitSelection: true,
      },
    });

    expect(res.isApprovalAfterCutoff).toBe(true);
    expect(res.isGeunsaeng).toBe(false);
    expect(res.topRedBanners).toHaveLength(1);
    expect(res.topRedBanners[0]?.id).toBe('cutoff-exceeded');
  });
});
