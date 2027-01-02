import { describe, expect, it } from 'vitest';
import {
  buildSeoulCleanupSearchUrl,
  calcUtcDaysDiff,
  evaluateCutoffBuildingComparison,
  evaluateFreeLookupSignals,
  evaluateTransferStageContext,
  formatDateGapKorean,
  getFriendlyProjectName,
  normalizeIsoDate,
} from './freeLookupSignals';

describe('freeLookupSignals (무료 1단계 조회 날짜 비교 · 토허제 분기 · 맥락 연결 · 숨은 위험 분리)', () => {
  it('사당동 1044-1: 기준일(2022-01-28)보다 준공일(2024-02-07)이 +740일 늦으면 빨간 경고를 반환한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: { rightsCutoffDate: '2022-01-28', isToheoje: true, toheojeScope: 'ALL' },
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
    expect(res.isFullToheoje).toBe(true);
    expect(res.isRoadOnlyToheoje).toBe(false);
    expect(res.topRedBanners).toHaveLength(1);
    expect(res.topRedBanners[0]?.text).toContain('입주권 탈락 사유 의심');
    expect(res.topRedBanners[0]?.text).toContain('2022-01-28');
    expect(res.topRedBanners[0]?.text).toContain('+740일');
    expect(res.amberNotices.some((n) => n.id === 'toheoje-live-in')).toBe(false);
  });

  it('신길동 116-1: 기준일 이전 1972년 준공이지만 제2종근린생활시설이면 근생 빨간 경고를 반환하고, 2000~2006 전환 체크는 포함하지 않는다', () => {
    const res = evaluateFreeLookupSignals({
      zone: { rightsCutoffDate: '2026-04-24', isToheoje: true, toheojeScope: 'ALL' },
      building: {
        approvalDate: '1972-02-19',
        mainPurposeName: '제2종근린생활시설',
        exclusiveUsage: 'NEIGHBORHOOD_FACILITY',
        hasViolationFlag: false,
      },
    });

    expect(res.isApprovalAfterCutoff).toBe(false);
    expect(res.isGeunsaeng).toBe(true);
    expect(res.isConversionWindowBuilding).toBe(false);
    expect(res.hasRedSignal).toBe(true);
    expect(res.topRedBanners[0]?.text).toContain('제2종근린생활시설');
    expect(res.hiddenRisks.some((r) => r.id === 'conversion-2003-window')).toBe(false);
  });

  it('모아타운(사당동 ROAD_ONLY)은 전면 토허제 false·도로 한정 true이며, 서울시 2003.12.30 일반 재개발 조례 부칙은 적용하지 않는다', () => {
    const res = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: '2022-01-28',
        isToheoje: true,
        toheojeScope: 'ROAD_ONLY',
        projectLaw: 'MOA_TOWN',
      },
      building: {
        approvalDate: '2002-05-10',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });

    expect(res.isFullToheoje).toBe(false);
    expect(res.isRoadOnlyToheoje).toBe(true);
    expect(res.isConversionWindowBuilding).toBe(false);
    expect(res.amberNotices).toHaveLength(0);
    expect(res.hiddenRisks.some((r) => r.id === 'conversion-2003-window')).toBe(false);
    expect(res.hiddenRisks.find((r) => r.id === 'multi-owner-trap')?.checkSource).toBe(
      'MANUAL_CHECK'
    );
  });

  it('현행 신통기획 재개발(독산시흥구역, isPre20100716OrdinanceZone=false) 2002년 준공은 구 조례 2003.12.30 경고를 띄우지 않고, 구역 기준일 이후 전환/분할과 다물권자 직접 확인으로 분리한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: '2022-01-28',
        isToheoje: true,
        toheojeScope: 'ALL',
        projectLaw: 'URBAN_REDEV',
        subType: 'SHINTONG',
        isPre20100716OrdinanceZone: false,
      },
      building: {
        approvalDate: '2002-05-10',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });

    expect(res.isConversionWindowBuilding).toBe(false);
    expect(res.hiddenRisks.some((r) => r.id === 'conversion-2003-window')).toBe(false);
    const splitRisk = res.hiddenRisks.find((r) => r.id === 'cutoff-registry-split');
    expect(splitRisk?.checkSource).toBe('REGISTRY_PDF');
    expect(splitRisk?.title).toContain('2022-01-28');

    const multiOwnerRisk = res.hiddenRisks.find((r) => r.id === 'multi-owner-trap');
    expect(multiOwnerRisk?.checkSource).toBe('MANUAL_CHECK');
    expect(multiOwnerRisk?.description).toContain('등기부등본 PDF를 올려도 알 수 없습니다');
  });

  it('2010.07.16 이전 구 조례 적용 구역(isPre20100716OrdinanceZone=true)의 2002년 준공은 2003.12.30 전환 체크를 등기부 검사 항목에 포함한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: '2022-01-28',
        isToheoje: true,
        toheojeScope: 'ALL',
        projectLaw: 'URBAN_REDEV',
        isPre20100716OrdinanceZone: true,
      },
      building: {
        approvalDate: '2002-05-10',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });

    expect(res.isConversionWindowBuilding).toBe(true);
    const convRisk = res.hiddenRisks.find((r) => r.id === 'conversion-2003-window');
    expect(convRisk?.checkSource).toBe('REGISTRY_PDF');
    expect(convRisk?.description).toContain('2010년 7월 16일 이전');
  });

  it('1991년 준공 구축에는 2000~2006년 다가구→다세대 전환 체크리스트를 무분별하게 추가하지 않는다', () => {
    const res = evaluateFreeLookupSignals({
      zone: { rightsCutoffDate: '2022-01-28', isToheoje: false },
      building: {
        approvalDate: '1991-08-23',
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        hasViolationFlag: false,
      },
    });

    expect(res.isConversionWindowBuilding).toBe(false);
    expect(res.hiddenRisks.some((r) => r.id === 'conversion-2003-window')).toBe(false);
    expect(res.hiddenRisks.find((r) => r.id === 'cutoff-registry-split')?.checkSource).toBe(
      'REGISTRY_PDF'
    );
    expect(res.hiddenRisks.find((r) => r.id === 'multi-owner-trap')?.checkSource).toBe(
      'MANUAL_CHECK'
    );
  });

  it('준공일이 기준일 이전이고 일반 공동주택이면 빨간 경고 없이 숨은 위험 체크리스트만 제공한다', () => {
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
    expect(res.hiddenRisks.length).toBeGreaterThanOrEqual(2);
  });

  it('YYYYMMDD 및 YYYY.MM.DD 날짜 포맷도 정확히 정규화해 일수 차이를 계산한다', () => {
    expect(normalizeIsoDate('20240207')).toBe('2024-02-07');
    expect(normalizeIsoDate('2022.01.28')).toBe('2022-01-28');
    expect(calcUtcDaysDiff('2022.01.28', '20240207')).toBe(740);
    expect(formatDateGapKorean(7203)).toBe('약 19년 8개월');
  });

  it('31번 패치: 집합건물 호수 미선택(requiresUnitSelection=true) 상태에서는 개별 호수 근생 오판을 막고 건물 공통 준공일 경고만 유지한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: { rightsCutoffDate: '2022-01-28', isToheoje: true, toheojeScope: 'ALL' },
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

  it('PUBLIC_COMPLEX(도심 공공주택 복합사업)은 구축 빌라라도 우선공급기준일 현금청산 빨간 경고와 취득일 체크리스트를 표시한다', () => {
    const res = evaluateFreeLookupSignals({
      zone: {
        rightsCutoffDate: '2021-06-29',
        isToheoje: true,
        toheojeScope: 'ALL',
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
    expect(res.hiddenRisks.some((r) => r.id === 'public-complex-acquisition')).toBe(true);
  });

  it('DB 영문 sub_type 코드를 구체적 사업 유형명으로 변환하고, 정보몽땅 사업장 자동 검색 URL을 생성한다', () => {
    expect(
      getFriendlyProjectName({
        projectLaw: 'URBAN_REDEV',
        subType: 'SHINTONG',
        zoneName: '독산시흥구역 (시흥1동 871 일대)',
      })
    ).toBe('신속통합기획 재개발');

    expect(
      getFriendlyProjectName({
        projectLaw: 'URBAN_REDEV',
        subType: 'PUBLIC_REDEV',
        zoneName: '흑석2구역',
      })
    ).toBe('공공재개발');

    const cleanupSearch = buildSeoulCleanupSearchUrl({
      zoneName: '독산시흥구역 (시흥1동 871 일대)',
      projectLaw: 'URBAN_REDEV',
      cleanupUrl: null,
    });
    expect(cleanupSearch.url).toBe(
      `https://cleanup.seoul.go.kr/cleanup/bsnssttus/lscrMainIndx.do?scupBsnsSttus.asscNm=${encodeURIComponent('독산시흥구역')}`
    );
    expect(cleanupSearch.label).toContain('독산시흥구역');

    const publicComplexSearch = buildSeoulCleanupSearchUrl({
      zoneName: '신길15구역 (도심공공주택복합사업)',
      projectLaw: 'PUBLIC_COMPLEX',
      cleanupUrl: null,
    });
    expect(publicComplexSearch.url).toContain('/cleanup/datasearch/index.do?searchValue=');
  });

  it('권리산정기준일↔건물 준공일 비교 맥락과 진행 단계별 입주권 승계 판정을 정확히 반환한다', () => {
    const passComparison = evaluateCutoffBuildingComparison({
      zone: {
        projectLaw: 'URBAN_REDEV',
        rightsCutoffDate: '2022-01-28',
        cutoffTriggerType: null,
        baseDateCompareTarget: 'PRESERVATION_REG',
        hasConstructionStartException: false,
      },
      approvalDate: '2002-05-10',
      isLedgerUnavailable: false,
      isUnassignedZone: false,
    });
    expect(passComparison.tone).toBe('green');
    expect(passComparison.badge).toContain('1차 신축 기준 통과');
    expect(passComparison.summary).toContain('약 19년 8개월 먼저 준공');

    // 엔진 T02와 일치: 기준일 당일 준공은 통과(green)가 아니라 구청 서면 확인(amber)
    const sameDayComparison = evaluateCutoffBuildingComparison({
      zone: {
        projectLaw: 'URBAN_REDEV',
        rightsCutoffDate: '2022-01-28',
        cutoffTriggerType: null,
        baseDateCompareTarget: 'PRESERVATION_REG',
        hasConstructionStartException: false,
      },
      approvalDate: '2022-01-28',
      isLedgerUnavailable: false,
      isUnassignedZone: false,
    });
    expect(sameDayComparison.tone).toBe('amber');
    expect(sameDayComparison.badge).toContain('당일');

    const redevBeforeMgmt = evaluateTransferStageContext({
      zoneName: '독산시흥구역 (시흥1동 871 일대)',
      projectLaw: 'URBAN_REDEV',
      currentStage: 'UNION_OR_TRUST',
      isSpeculativeZone: true,
      rightsCutoffDate: '2022-01-28',
    });
    expect(redevBeforeMgmt.tone).toBe('green');
    expect(redevBeforeMgmt.headline).toContain('관리처분 전');

    const moaAfterUnion = evaluateTransferStageContext({
      zoneName: '시흥3동 1005 일대 모아타운',
      projectLaw: 'MOA_TOWN',
      currentStage: 'UNION_OR_TRUST',
      isSpeculativeZone: true,
      rightsCutoffDate: '2022-06-23',
    });
    expect(moaAfterUnion.tone).toBe('red');
    expect(moaAfterUnion.explanation).toContain('조합설립인가 이후');
  });
});
