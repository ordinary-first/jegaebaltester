import type { BuildingHubSpec } from '@/lib/external/buildingHub';
import type { ZoneLookupInfo } from '@/lib/external/lookupService';
import type { VworldParcelInfo } from '@/lib/external/vworld';
import { SEOUL_ORDINANCE_DATES, TOHEOJE_MIN_AREA_M2 } from '@/lib/rules/constants';
import {
  compareIsoDateSSOT,
  isLegacy2003ConversionRiskWindow,
  isNonResidentialPurposeLabelSSOT,
  isRoadLandCategory,
  normalizeIsoDateSSOT,
  resolveConversionPolicy,
  resolveTransferRestrictionPolicy,
} from '@/lib/rules/policies';
import type { ProjectLaw, RuleId } from '@/lib/rules/types';
import { calcUtcDaysDiff, formatDateGapKorean } from '@/lib/reports/freeLookupSignals';

export type PreliminaryItemState =
  | 'DANGER'
  | 'WARN'
  | 'CLEAR'
  | 'NEEDS_REGISTRY'
  | 'NEEDS_LEDGER_OR_REGISTRY';

export type RequiredAttachmentType = 'REGISTRY' | 'LEDGER' | 'NONE';

export interface PreliminaryRuleItem {
  ruleId: RuleId;
  title: string;
  state: PreliminaryItemState;
  badgeLabel: string;
  summary: string;
  requiredDoc: RequiredAttachmentType;
}

export interface Preliminary17Summary {
  /** 등기부 첨부 전 즉시 보여주는 공부 15대 항목 (R06·R07 인적 사항 2건은 진단 리포트 완성 후 노출) */
  items: PreliminaryRuleItem[];
  dangerAndWarnItems: PreliminaryRuleItem[];
  needsDocItems: PreliminaryRuleItem[];
  clearItems: PreliminaryRuleItem[];
  autoCheckedCount: number;
  needsDocCount: number;
  deferredHumanCount: number;
}

export function buildPreliminary17Checklist(params: {
  parcel: VworldParcelInfo;
  zone: ZoneLookupInfo | null;
  building: BuildingHubSpec | null;
  isRoadParcelToheoje: boolean;
  isUnassignedZone: boolean;
  isLedgerUnavailable: boolean;
  isUnitLocked: boolean;
}): Preliminary17Summary {
  const {
    parcel,
    zone,
    building,
    isRoadParcelToheoje,
    isUnassignedZone,
    isLedgerUnavailable,
    isUnitLocked,
  } = params;

  const projectLaw: ProjectLaw = zone?.projectLaw ?? 'URBAN_REDEV';
  const isNonRedev = projectLaw === 'NON_REDEV';
  const isPublicComplex = projectLaw === 'PUBLIC_COMPLEX';
  const cutoffIso = normalizeIsoDateSSOT(zone?.rightsCutoffDate);
  const approvalIso = isLedgerUnavailable ? null : normalizeIsoDateSSOT(building?.approvalDate);
  const permitIso = isLedgerUnavailable ? null : normalizeIsoDateSSOT(building?.permitDate);

  const items: PreliminaryRuleItem[] = [];

  // R01: 권리산정기준일 1차 연식 비교 + 등기부 보존등기/쪼개기 확인
  if (isNonRedev) {
    items.push({
      ruleId: 'R01',
      title: '권리산정기준일 기준 신축·분할 여부',
      state: 'CLEAR',
      badgeLabel: '비정비 비대상',
      summary: '일반 재개발·모아타운이 아니어서 정비사업 기준일 대조 대상이 아닙니다.',
      requiredDoc: 'NONE',
    });
  } else if (!zone || isUnassignedZone) {
    items.push({
      ruleId: 'R01',
      title: '권리산정기준일 기준 신축·분할 여부',
      state: 'CLEAR',
      badgeLabel: '기준일 미적용',
      summary: '현재 지정된 정비구역이 없어 적용 중인 권리산정기준일이 없습니다.',
      requiredDoc: 'NONE',
    });
  } else if (!cutoffIso) {
    items.push({
      ruleId: 'R01',
      title: '권리산정기준일 기준 신축·분할 여부',
      state: 'WARN',
      badgeLabel: '기준일 미고시',
      summary: '아직 공식 기준일이 고시되지 않았습니다. 향후 소급 지정에 대비해 등기부 이력을 확인하세요.',
      requiredDoc: 'REGISTRY',
    });
  } else if (isLedgerUnavailable || !approvalIso) {
    items.push({
      ruleId: 'R01',
      title: '권리산정기준일 기준 신축·분할 여부',
      state: 'NEEDS_LEDGER_OR_REGISTRY',
      badgeLabel: '서류 첨부 필요',
      summary: `구역 기준일(${cutoffIso})과 대조할 건물 준공·보존등기일이 공공 대장에서 확인되지 않았습니다.`,
      requiredDoc: 'REGISTRY',
    });
  } else {
    const diff = calcUtcDaysDiff(cutoffIso, approvalIso);
    if (diff !== null && diff > 0) {
      items.push({
        ruleId: 'R01',
        title: '권리산정기준일 기준 신축·분할 여부',
        state: 'DANGER',
        badgeLabel: '기준일 초과 의심',
        summary: `기준일(${cutoffIso})보다 +${diff}일 늦게 준공(${approvalIso})되어 탈락 고위험입니다. 등기부·착공 예외 정밀 확인이 필수입니다.`,
        requiredDoc: 'REGISTRY',
      });
    } else if (diff === 0) {
      items.push({
        ruleId: 'R01',
        title: '권리산정기준일 기준 신축·분할 여부',
        state: 'WARN',
        badgeLabel: '기준일 당일 확인',
        summary: `준공일(${approvalIso})이 기준일(${cutoffIso}) 당일과 일치합니다. 등기부 보존등기일과 구청 확인이 필요합니다.`,
        requiredDoc: 'REGISTRY',
      });
    } else {
      const gap = diff !== null ? formatDateGapKorean(Math.abs(diff)) : '';
      items.push({
        ruleId: 'R01',
        title: '권리산정기준일 기준 신축·보존등기 여부',
        state: 'NEEDS_REGISTRY',
        badgeLabel: '1차 통과 · 등기부 확인',
        summary: `건물 준공(${approvalIso})은 기준일(${cutoffIso})보다 ${gap} 앞서 1차 통과했습니다. 다만 실제 등기부 소유권보존등기일과 말소(취소선) 이력은 등기부 첨부로 확인합니다.`,
        requiredDoc: 'REGISTRY',
      });
    }
  }

  // R02: 다가구→다세대 전환 (현행 조례 기준일 vs 구 조례 2003.12.30 SSOT)
  const convPolicy = resolveConversionPolicy({
    projectLaw,
    rightsCutoffDate: cutoffIso,
    isPre20100716OrdinanceZone: zone?.isPre20100716OrdinanceZone,
  });
  if (!convPolicy.applicable || !zone || isUnassignedZone) {
    items.push({
      ruleId: 'R02',
      title: '다가구→다세대 전환(지분 쪼개기) 이력',
      state: 'CLEAR',
      badgeLabel: '해당 없음',
      summary: isPublicComplex
        ? '도심 공공주택 복합사업은 매수 취득일 기준으로 별도 판정합니다.'
        : '정비사업 다가구→다세대 전환 합산 대상에 해당하지 않습니다.',
      requiredDoc: 'NONE',
    });
  } else {
    const isLegacyWindow = isLegacy2003ConversionRiskWindow({
      projectLaw,
      isPre20100716OrdinanceZone: zone.isPre20100716OrdinanceZone,
      approvalDate: approvalIso,
    });
    items.push({
      ruleId: 'R02',
      title: '다가구→다세대 전환(지분 쪼개기) 이력',
      state: isLegacyWindow ? 'NEEDS_LEDGER_OR_REGISTRY' : 'NEEDS_REGISTRY',
      badgeLabel: isLegacyWindow ? '등기부·대장 첨부' : '등기부 첨부 필요',
      summary: convPolicy.usesLegacy2003Cutoff
        ? `${SEOUL_ORDINANCE_DATES.ORDINANCE_REPEAL_2010} 이전 구 조례 구역입니다. 등기부·건축물대장 변동사항으로 구 조례 기준일(${SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT}) 이후 다가구→다세대 전환 이력을 확인합니다.`
        : `주소만으로는 준공 후 다가구에서 다세대로 바뀐 이력을 알 수 없습니다. 등기부·건축물대장으로 기준일(${cutoffIso ?? '고시 기준일'}) 이후 전환 여부를 확인합니다.`,
      requiredDoc: isLegacyWindow ? 'LEDGER' : 'REGISTRY',
    });
  }

  // R03: 도심 공공주택 복합사업 우선공급기준일
  if (isPublicComplex) {
    items.push({
      ruleId: 'R03',
      title: '도심 공공주택 복합사업 매수 취득일 제한',
      state: 'DANGER',
      badgeLabel: '취득일 필수 확인',
      summary: `우선공급기준일(${cutoffIso ?? '고시 기준일'}) 이후 매수 시 원칙적 현금청산 구역입니다. 등기부 갑구에서 현 소유자의 취득일을 확인해야 합니다.`,
      requiredDoc: 'REGISTRY',
    });
  } else {
    items.push({
      ruleId: 'R03',
      title: '도심 공공주택 복합사업 우선공급기준일',
      state: 'CLEAR',
      badgeLabel: '결격 없음',
      summary: '도심 공공주택 복합사업(공공주택 특별법) 적용 구역이 아닙니다.',
      requiredDoc: 'NONE',
    });
  }

  // R04: 필지 분할 및 사도(도로) 토지거래허가제
  if (isRoadParcelToheoje || isRoadLandCategory(parcel.landCategory)) {
    items.push({
      ruleId: 'R04',
      title: '필지 분할 및 도로(사도) 지목 여부',
      state: 'DANGER',
      badgeLabel: '사도 필지 경보',
      summary: '주택 대지가 아닌 도로(사도) 지목으로 서울시 사도 토허제 및 현금청산 고위험입니다.',
      requiredDoc: 'NONE',
    });
  } else if (isNonRedev || !zone || isUnassignedZone) {
    items.push({
      ruleId: 'R04',
      title: '필지 분할 및 도로(사도) 지목 여부',
      state: 'CLEAR',
      badgeLabel: '결격 없음',
      summary: '지목이 도로(사도)가 아니며, 정비사업 필지 분할 합산 대상이 아닙니다.',
      requiredDoc: 'NONE',
    });
  } else {
    items.push({
      ruleId: 'R04',
      title: '기준일 이후 필지 분할 · 도로 지분 혼재 여부',
      state: 'NEEDS_REGISTRY',
      badgeLabel: '등기부 첨부 필요',
      summary: `도로 지목은 아니지만, 등기부 표제부와 말소 이력에서 기준일(${cutoffIso ?? '고시 기준일'}) 이후 필지 분할·별도 도로 지분 여부를 확인해야 합니다.`,
      requiredDoc: 'REGISTRY',
    });
  }

  // R05: 투기과열지구 조합원 지위 양도 제한 (관리처분 전/후 · 모아타운 조합설립 전/후)
  if (!zone || isUnassignedZone || isNonRedev) {
    items.push({
      ruleId: 'R05',
      title: '조합원 지위 양도 제한 (거래 시 입주권 승계)',
      state: 'CLEAR',
      badgeLabel: '제한 없음',
      summary: '정비사업 투기과열지구 조합원 지위 양도 제한 대상이 아닙니다.',
      requiredDoc: 'NONE',
    });
  } else if (isPublicComplex) {
    items.push({
      ruleId: 'R05',
      title: '조합원 지위 양도 제한 (거래 시 입주권 승계)',
      state: 'CLEAR',
      badgeLabel: '복합사업 별도 판정',
      summary: '도심 공공주택 복합사업은 우선공급기준일(취득일) 항목에서 별도 판정합니다.',
      requiredDoc: 'NONE',
    });
  } else {
    const transferPolicy = resolveTransferRestrictionPolicy({
      projectLaw,
      currentStage: zone.currentStage,
      isSpeculativeZone: zone.isSpeculativeZone !== false,
    });
    if (transferPolicy.isRestrictedNow) {
      items.push({
        ruleId: 'R05',
        title: '조합원 지위 양도 제한 (거래 시 입주권 승계)',
        state: 'DANGER',
        badgeLabel: '승계 제한 단계',
        summary: `${transferPolicy.restrictTriggerStageLabel} 이후 단계로 원칙적 입주권 승계가 막힙니다. 매도인 ${transferPolicy.minHoldYears}년 소유·${transferPolicy.minResideYears}년 거주 예외를 확인해야 합니다.`,
        requiredDoc: 'REGISTRY',
      });
    } else {
      items.push({
        ruleId: 'R05',
        title: '조합원 지위 양도 제한 (거래 시 입주권 승계)',
        state: 'CLEAR',
        badgeLabel: '승계 가능 구간',
        summary: `${transferPolicy.restrictTriggerStageLabel} 전 단계로, 지금 매수 자체로 입주권 승계가 제한되지 않습니다.`,
        requiredDoc: 'NONE',
      });
    }
  }

  // R08: 근린생활시설 불법 주거 · 오피스텔 여부
  if (isLedgerUnavailable) {
    items.push({
      ruleId: 'R08',
      title: '근린생활시설(근생) · 오피스텔 여부',
      state: 'NEEDS_LEDGER_OR_REGISTRY',
      badgeLabel: '서류 첨부 필요',
      summary: '공공 건축물대장이 자동 조회되지 않아 건축물대장·등기부로 주거용 여부를 확인해야 합니다.',
      requiredDoc: 'LEDGER',
    });
  } else if (isUnitLocked) {
    items.push({
      ruleId: 'R08',
      title: '근린생활시설(근생) · 오피스텔 여부',
      state: 'WARN',
      badgeLabel: '호수 선택 필요',
      summary: '같은 건물에 근생과 주택이 섞여 있을 수 있습니다. 상단에서 내 호수를 선택하면 즉시 확인됩니다.',
      requiredDoc: 'NONE',
    });
  } else {
    const purposeName = (building?.mainPurposeName ?? '').trim();
    const isNonRes =
      isNonResidentialPurposeLabelSSOT(purposeName) ||
      building?.exclusiveUsage === 'NEIGHBORHOOD_FACILITY' ||
      building?.exclusiveUsage === 'OFFICETEL';
    if (isNonRes) {
      items.push({
        ruleId: 'R08',
        title: '근린생활시설(근생) · 오피스텔 여부',
        state: 'DANGER',
        badgeLabel: '비주거 용도 감지',
        summary: `건축물대장 용도가 '${purposeName || '비주거용'}'으로 확인되어 현금청산 위험이 매우 높습니다.`,
        requiredDoc: 'REGISTRY',
      });
    } else {
      items.push({
        ruleId: 'R08',
        title: '근린생활시설(근생) · 오피스텔 여부',
        state: 'CLEAR',
        badgeLabel: '주거용 확인',
        summary: `건축물대장상 주거용(${purposeName || '공동주택'})으로 확인되었습니다.`,
        requiredDoc: 'NONE',
      });
    }
  }

  // R09: 토지 단독(나대지) 30~90㎡ 과소필지 여부
  if (isNonRedev || !zone || isUnassignedZone) {
    items.push({
      ruleId: 'R09',
      title: '토지 단독(나대지) 30~90㎡ 과소필지 기준',
      state: 'CLEAR',
      badgeLabel: '해당 없음',
      summary: '정비사업 나대지 과소필지 기준 대상이 아닙니다.',
      requiredDoc: 'NONE',
    });
  } else if (!isLedgerUnavailable && building && (building.exclusiveAreaM2 ?? 0) > 0) {
    items.push({
      ruleId: 'R09',
      title: '토지 단독(나대지) 30~90㎡ 과소필지 기준',
      state: 'CLEAR',
      badgeLabel: '결격 없음',
      summary: '주택 건축물을 보유한 물건으로 토지 단독(나대지) 과소필지 결격 대상이 아닙니다.',
      requiredDoc: 'NONE',
    });
  } else if (!isLedgerUnavailable && building?.isCollectiveBuilding && !isUnitLocked) {
    items.push({
      ruleId: 'R09',
      title: '토지 단독(나대지) 30~90㎡ 과소필지 기준',
      state: 'CLEAR',
      badgeLabel: '결격 없음',
      summary: '집합주택 건축물 보유 물건으로 나대지 과소필지 결격 대상이 아닙니다.',
      requiredDoc: 'NONE',
    });
  } else {
    items.push({
      ruleId: 'R09',
      title: '토지 단독(나대지) 30~90㎡ 과소필지 기준',
      state: 'NEEDS_REGISTRY',
      badgeLabel: '등기부 첨부 필요',
      summary: '정확한 주택 건축물 보유 여부 및 대지지분·토지면적을 등기부로 확인해야 합니다.',
      requiredDoc: 'REGISTRY',
    });
  }

  // R10: 공유지분 · 공동명의 지분별 양도제한
  if (isNonRedev || !zone || isUnassignedZone) {
    items.push({
      ruleId: 'R10',
      title: '공유지분 · 공동명의 지분별 양도제한',
      state: 'CLEAR',
      badgeLabel: '해당 없음',
      summary: '정비사업 대표 조합원 1인 합산 및 지분별 청산 대상이 아닙니다.',
      requiredDoc: 'NONE',
    });
  } else {
    items.push({
      ruleId: 'R10',
      title: '공유지분 · 공동명의 지분별 양도제한',
      state: 'NEEDS_REGISTRY',
      badgeLabel: '등기부 첨부 필요',
      summary: '현재 소유자가 단독인지 공동명의(공유지분)인지, 과거 지분 증여 이력이 있는지 등기부 갑구로 확인합니다.',
      requiredDoc: 'REGISTRY',
    });
  }

  // R11: 무허가건축물('뚜껑') 여부
  if (isLedgerUnavailable) {
    items.push({
      ruleId: 'R11',
      title: "무허가건축물('뚜껑') 등재 여부",
      state: 'NEEDS_LEDGER_OR_REGISTRY',
      badgeLabel: '건축물대장 확인',
      summary: '공공 건축물대장이 조회되지 않아 허가 건축물 여부를 건축물대장 PDF로 확인해야 합니다.',
      requiredDoc: 'LEDGER',
    });
  } else {
    items.push({
      ruleId: 'R11',
      title: "무허가건축물('뚜껑') 등재 여부",
      state: 'CLEAR',
      badgeLabel: '허가 건축물 확인',
      summary: '공공 건축물대장에 정식 등재된 허가 건축물로 확인되었습니다.',
      requiredDoc: 'NONE',
    });
  }

  // R12: 위반건축물 등재 여부
  if (isLedgerUnavailable) {
    items.push({
      ruleId: 'R12',
      title: '건축물대장 위반건축물 등재 여부',
      state: 'NEEDS_LEDGER_OR_REGISTRY',
      badgeLabel: '건축물대장 확인',
      summary: '공공 건축물대장이 조회되지 않아 위반건축물 등재 여부를 확인해야 합니다.',
      requiredDoc: 'LEDGER',
    });
  } else if (building?.hasViolationFlag) {
    items.push({
      ruleId: 'R12',
      title: '건축물대장 위반건축물 등재 여부',
      state: 'WARN',
      badgeLabel: '위반건축물 감지',
      summary: '건축물대장에 위반건축물로 등재되어 대출 제한 및 이행강제금 승계 위험이 있습니다.',
      requiredDoc: 'NONE',
    });
  } else {
    items.push({
      ruleId: 'R12',
      title: '건축물대장 위반건축물 등재 여부',
      state: 'CLEAR',
      badgeLabel: '위반 표기 없음',
      summary: '건축물대장상 위반건축물 등재 표기가 없습니다.',
      requiredDoc: 'NONE',
    });
  }

  // R13: 등기부 권리 침해·신탁·경매·전세사고 이력
  items.push({
    ruleId: 'R13',
    title: '등기부 권리 하자 (압류 · 신탁 · 경매 · 임차권등기)',
    state: 'NEEDS_REGISTRY',
    badgeLabel: '등기부 첨부 필요',
    summary: '주소 조회만으로는 신탁·경매·압류·과거 임차권등기명령 이력을 볼 수 없어 등기부 확인이 필수입니다.',
    requiredDoc: 'REGISTRY',
  });

  // R14: 토지거래허가구역 · 구역 경계 · 최상층 확장 주의
  const isFullToheoje = Boolean(zone?.isToheoje && zone.toheojeScope === 'ALL');
  const isBorderTouch = zone?.inclusionStatus === 'BORDER_TOUCH';
  if (isFullToheoje) {
    const threshold = zone?.toheojeAreaThresholdM2 ?? TOHEOJE_MIN_AREA_M2.RESIDENTIAL;
    items.push({
      ruleId: 'R14',
      title: '토지거래허가구역 (실거주 2년) · 구역 경계',
      state: 'WARN',
      badgeLabel: '실거주 2년 필수',
      summary: `전면 토허제 구역(대지지분 ${threshold}㎡ 초과 적용)으로 전세 낀 갭투자가 원칙적으로 불가합니다.${isBorderTouch ? ' (구역 경계 10m 인접 주의)' : ''}`,
      requiredDoc: 'NONE',
    });
  } else if (isBorderTouch) {
    items.push({
      ruleId: 'R14',
      title: '토지거래허가구역 · 구역 경계 인접 여부',
      state: 'WARN',
      badgeLabel: '경계 10m 인접',
      summary: '서울시 공간 도면상 구역 경계선 10m 인접 필지입니다. 구청 고시 도면에서 포함 여부를 재확인하세요.',
      requiredDoc: 'NONE',
    });
  } else if (!isUnitLocked && building?.isTopFloor) {
    items.push({
      ruleId: 'R14',
      title: '토지거래허가구역 · 최상층 불법확장 주의',
      state: 'WARN',
      badgeLabel: '최상층 현장 확인',
      summary: '전면 토허제 미지정이나 건물 최상층 호실로 미적발 징크·옥탑 확장 여부를 임장 시 확인하세요.',
      requiredDoc: 'NONE',
    });
  } else {
    items.push({
      ruleId: 'R14',
      title: '토지거래허가구역 · 구역 경계 여부',
      state: 'CLEAR',
      badgeLabel: '전면 토허제 미지정',
      summary: '구역 전면 실거주 2년 의무가 적용되지 않으며 구역 경계 인접 특이 신호가 없습니다.',
      requiredDoc: 'NONE',
    });
  }

  // R15: 토지·건축물 소유자 분리 취득 여부
  if (isNonRedev || !zone || isUnassignedZone) {
    items.push({
      ruleId: 'R15',
      title: '토지·건축물 소유자 분리 취득 여부',
      state: 'CLEAR',
      badgeLabel: '해당 없음',
      summary: '정비사업 토지·건축물 분리 취득 합산 대상에 해당하지 않습니다.',
      requiredDoc: 'NONE',
    });
  } else {
    items.push({
      ruleId: 'R15',
      title: '토지·건축물 소유자 분리 취득 여부',
      state: 'NEEDS_REGISTRY',
      badgeLabel: '등기부 첨부 필요',
      summary: '토지와 건물의 소유자가 일치하는지(또는 기준일 이후 분리됐는지) 등기부로 확인합니다.',
      requiredDoc: 'REGISTRY',
    });
  }

  // R16: 재정비촉진지구 존치구역 신축 합산
  const isPromoOrRetention =
    projectLaw === 'PROMOTION_DISTRICT' || Boolean(zone?.isRetentionZone);
  const checkDateForR16 = permitIso ?? approvalIso;
  const builtAfter2008 = Boolean(
    checkDateForR16 &&
      compareIsoDateSSOT(checkDateForR16, SEOUL_ORDINANCE_DATES.SPLIT_PREVENTION_2008) > 0
  );
  if (isPromoOrRetention && builtAfter2008) {
    items.push({
      ruleId: 'R16',
      title: '재정비촉진지구 존치구역 신축 합산 여부',
      state: 'WARN',
      badgeLabel: '촉진지구 신축 주의',
      summary: `재정비촉진지구 내 ${SEOUL_ORDINANCE_DATES.SPLIT_PREVENTION_2008} 이후 건축(${checkDateForR16}) 물건으로 구역 고시 기준에 따른 합산 여부 확인이 필요합니다.`,
      requiredDoc: 'REGISTRY',
    });
  } else {
    items.push({
      ruleId: 'R16',
      title: '재정비촉진지구 존치구역 신축 합산 여부',
      state: 'CLEAR',
      badgeLabel: '결격 없음',
      summary: '재정비촉진지구 존치구역 신축 합산 제한 대상에 해당하지 않습니다.',
      requiredDoc: 'NONE',
    });
  }

  // R17: 사업 유형(비정비사업) · 구역 추진 현황
  if (isNonRedev) {
    items.push({
      ruleId: 'R17',
      title: '사업 방식(입주권 부여 정비사업 여부)',
      state: 'DANGER',
      badgeLabel: '비정비사업 주의',
      summary: '일반 재개발·모아타운이 아닌 비정비사업으로 조합원 입주권이 자동으로 나오지 않습니다.',
      requiredDoc: 'NONE',
    });
  } else if (projectLaw === 'PRIVATE_COMPLEX') {
    items.push({
      ruleId: 'R17',
      title: '사업 방식 · 구역 추진 현황',
      state: 'WARN',
      badgeLabel: '민간도심복합 기준 확인',
      summary: '민간 도심복합개발 구역으로 서울시 세부 운영기준 및 기준일 소급 적용 여부를 확인하세요.',
      requiredDoc: 'NONE',
    });
  } else if (zone?.verifiedStatus === 'MASTER_SYNCED' && !cutoffIso) {
    items.push({
      ruleId: 'R17',
      title: '사업 방식 · 구역 추진 현황',
      state: 'WARN',
      badgeLabel: '고시 기준일 미검수',
      summary: '서울시 공식 구역 도면에는 포함되나 개별 서울시보 기준일 수동 검수 전 단계입니다.',
      requiredDoc: 'NONE',
    });
  } else {
    items.push({
      ruleId: 'R17',
      title: '사업 방식 · 공식 구역 추진 현황',
      state: 'CLEAR',
      badgeLabel: zone ? '공식 구역 확인' : '구역 미지정',
      summary: zone
        ? '서울시 공식 정비사업 구역으로 확인되었습니다.'
        : '현재 공식 지정된 정비사업 구역 밖의 일반 주택지입니다.',
      requiredDoc: 'NONE',
    });
  }

  const dangerAndWarnItems = items.filter(
    (item) => item.state === 'DANGER' || item.state === 'WARN'
  );
  const needsDocItems = items.filter(
    (item) => item.state === 'NEEDS_REGISTRY' || item.state === 'NEEDS_LEDGER_OR_REGISTRY'
  );
  const clearItems = items.filter((item) => item.state === 'CLEAR');

  return {
    items,
    dangerAndWarnItems,
    needsDocItems,
    clearItems,
    autoCheckedCount: dangerAndWarnItems.length + clearItems.length,
    needsDocCount: needsDocItems.length,
    deferredHumanCount: 2, // R06(다물권자), R07(5년 재당첨) — 등기부 진단 완성 후 방어 키트와 함께 표시
  };
}
