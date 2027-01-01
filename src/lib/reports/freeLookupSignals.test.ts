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

  it('사업별 기준 안내 분기: 기존 모아타운은 착공신고 단서 예외를, 신규 모아타운(2026.10~)은 소유권보존등기 접수일 강화를 안내한다', () => {
    const legacyMoa = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: '2022-01-28',
        isToheoje: true,
        projectLaw: 'MOA_TOWN',
      },
      building: {
        approvalDate: '2023-05-01',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });
    expect(legacyMoa.topRedBanners[0]?.text).toContain('기존 모아타운');
    expect(legacyMoa.topRedBanners[0]?.text).toContain('착공신고');

    const newMoa = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: '2026-11-02',
        isToheoje: true,
        projectLaw: 'MOA_TOWN',
      },
      building: {
        approvalDate: '2026-12-01',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });
    expect(newMoa.topRedBanners[0]?.text).toContain('2026년 10월 모아통합기획');
    expect(newMoa.topRedBanners[0]?.text).toContain('소유권보존등기 접수일');
  });

  it('하이브리드 DB 신호: NON_REDEV는 빨간 경고를, BORDER_TOUCH·MASTER_SYNCED는 주의 안내를 반환한다', () => {
    const nonRedev = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: null,
        isToheoje: false,
        projectLaw: 'NON_REDEV',
        inclusionStatus: 'INSIDE',
      },
      building: {
        approvalDate: '2015-05-01',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });
    expect(nonRedev.hasRedSignal).toBe(true);
    expect(nonRedev.topRedBanners.some((b) => b.id === 'non-redev-zone')).toBe(true);

    const masterBorder = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: null,
        isToheoje: false,
        projectLaw: 'URBAN_REDEV',
        inclusionStatus: 'BORDER_TOUCH',
        verifiedStatus: 'MASTER_SYNCED',
      },
      building: null,
    });
    expect(masterBorder.amberNotices.some((n) => n.id === 'border-touch-caution')).toBe(true);
    expect(masterBorder.amberNotices.some((n) => n.id === 'master-synced-layer2-pending')).toBe(true);
  });

  it('PUBLIC_COMPLEX(도심 공공주택 복합사업)은 구축 빌라라도 우선공급기준일 현금청산 빨간 경고를 표시한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: '2021-06-29',
        isToheoje: true,
        projectLaw: 'PUBLIC_COMPLEX',
        baseDateCompareTarget: 'SALE_ACQUISITION',
      },
      building: {
        approvalDate: '1991-08-23',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });
    expect(res.isApprovalAfterCutoff).toBe(false);
    expect(res.hasRedSignal).toBe(true);
    expect(res.topRedBanners.some((b) => b.id === 'public-complex-zone')).toBe(true);
    expect(res.topRedBanners[0]?.text).toContain('2021-06-29');
  });
});
