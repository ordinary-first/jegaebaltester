import type { BuildingHubSpec } from '@/lib/external/buildingHub';
import type { ZoneLookupInfo } from '@/lib/external/lookupService';
import { resolveCutoffComparisonRule } from '@/lib/rules/engine';

export interface FreeLookupSignalInput {
  zone:
    | (Pick<ZoneLookupInfo, 'rightsCutoffDate' | 'isToheoje'> &
        Partial<Pick<ZoneLookupInfo, 'projectLaw' | 'cutoffTriggerType'>>)
    | null;
  building:
    | (Pick<
        BuildingHubSpec,
        'approvalDate' | 'mainPurposeName' | 'exclusiveUsage' | 'hasViolationFlag'
      > & {
        requiresUnitSelection?: boolean;
      })
    | null;
  isRoadParcelToheoje?: boolean;
  isUnassignedZone?: boolean;
}

export interface FreeLookupBanner {
  id: string;
  level: 'red' | 'amber';
  text: string;
}

export interface FreeLookupSignalSummary {
  cutoffIso: string | null;
  approvalIso: string | null;
  exceededDays: number | null;
  isApprovalAfterCutoff: boolean;
  isGeunsaeng: boolean;
  hasRedSignal: boolean;
  topRedBanners: FreeLookupBanner[];
  amberNotices: FreeLookupBanner[];
}

export function normalizeIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const hyphenMatch = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/.exec(trimmed);
  if (hyphenMatch && hyphenMatch[1] && hyphenMatch[2] && hyphenMatch[3]) {
    return `${hyphenMatch[1]}-${hyphenMatch[2].padStart(2, '0')}-${hyphenMatch[3].padStart(2, '0')}`;
  }
  const compactMatch = /^(\d{4})(\d{2})(\d{2})$/.exec(trimmed);
  if (compactMatch && compactMatch[1] && compactMatch[2] && compactMatch[3]) {
    return `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`;
  }
  return null;
}

export function calcUtcDaysDiff(fromIso: string, toIso: string): number | null {
  const fromNorm = normalizeIsoDate(fromIso);
  const toNorm = normalizeIsoDate(toIso);
  if (!fromNorm || !toNorm) return null;

  const fromParts = fromNorm.split('-').map(Number);
  const toParts = toNorm.split('-').map(Number);
  const [fy, fm, fd] = fromParts;
  const [ty, tm, td] = toParts;
  if (
    fy === undefined ||
    fm === undefined ||
    fd === undefined ||
    ty === undefined ||
    tm === undefined ||
    td === undefined
  ) {
    return null;
  }
  const fromMs = Date.UTC(fy, fm - 1, fd);
  const toMs = Date.UTC(ty, tm - 1, td);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return null;

  return Math.round((toMs - fromMs) / 86_400_000);
}

export function evaluateFreeLookupSignals(
  input: FreeLookupSignalInput
): FreeLookupSignalSummary {
  const cutoffIso = normalizeIsoDate(input.zone?.rightsCutoffDate);
  const approvalIso = normalizeIsoDate(input.building?.approvalDate);
  const exceededDays =
    cutoffIso && approvalIso ? calcUtcDaysDiff(cutoffIso, approvalIso) : null;
  const isApprovalAfterCutoff = exceededDays !== null && exceededDays > 0;

  const isUnitPending = Boolean(input.building?.requiresUnitSelection);
  const mainPurpose = isUnitPending ? '' : (input.building?.mainPurposeName ?? '').trim();
  const isGeunsaeng =
    !isUnitPending &&
    (mainPurpose.includes('근린생활') ||
      mainPurpose.includes('근생') ||
      input.building?.exclusiveUsage === 'NEIGHBORHOOD_FACILITY');

  const topRedBanners: FreeLookupBanner[] = [];
  const amberNotices: FreeLookupBanner[] = [];

  if (isApprovalAfterCutoff && cutoffIso && exceededDays !== null) {
    const ruleSpec = resolveCutoffComparisonRule({
      projectLaw: input.zone?.projectLaw ?? 'URBAN_REDEV',
      rightsCutoffDate: cutoffIso,
      cutoffTriggerType: input.zone?.cutoffTriggerType ?? null,
    });
    const basisDetail =
      ruleSpec.mode === 'CONSTRUCTION_START_EXEMPTION'
        ? '기존 모아타운은 기준일까지 착공신고를 마쳤다면 고시문 단서 예외(조합설립인가 전 소유권 확보 조건) 대상일 수 있으므로, 2단계 등기부 정밀 X-ray로 착공신고일과 숨은 함정 16개를 대조하세요.'
        : ruleSpec.isNewMoaReform
          ? '2026년 10월 모아통합기획 개편 구역은 소유권보존등기 접수일 기준으로 강화되었으므로, 2단계 등기부 정밀 X-ray로 소유권보존등기일과 숨은 함정 16개를 반드시 대조하세요.'
          : '일반 재개발·신속통합기획은 소유권보존등기일(구분소유 확보) 기준으로 분양자격을 산정하므로, 2단계 등기부 정밀 X-ray로 소유권보존등기일·예외 여부와 숨은 함정 16개를 반드시 대조하세요.';

    topRedBanners.push({
      id: 'cutoff-exceeded',
      level: 'red',
      text: `입주권 탈락 사유 의심: 구역 권리산정기준일(${cutoffIso})보다 +${exceededDays}일 늦은 준공 이력이 포착되었습니다. ${basisDetail}`,
    });
  }

  if (isGeunsaeng) {
    const purposeLabel = mainPurpose || '근린생활시설(근생)';
    topRedBanners.push({
      id: 'geunsaeng-detected',
      level: 'red',
      text: `${purposeLabel} 표기 감지: 주거용 무단 변경·입주권 탈락 사유 해당 여부를 2단계 등기부·건축물대장 정밀 X-ray로 반드시 대조하세요.`,
    });
  }

  if (input.zone?.isToheoje) {
    amberNotices.push({
      id: 'toheoje-live-in',
      level: 'amber',
      text: '토허제 실거주 2년 필수 구역: 갭투자(전세 승계) 불가 조건 및 허가 요건 충돌을 2단계에서 점검합니다.',
    });
  }

  const approvalYear = approvalIso ? Number(approvalIso.slice(0, 4)) : null;
  if (!isApprovalAfterCutoff) {
    if (cutoffIso && approvalIso) {
      if (approvalYear && (approvalYear <= 2003 || approvalYear >= 2021)) {
        amberNotices.push({
          id: 'conversion-check',
          level: 'amber',
          text: '전환·신축 시점 정밀 대조 필요: 서울시 도시정비조례 전환 부칙 및 권리산정기준일 전후 지분 쪼개기·다가구→다세대 전환 이력을 등기부로 확인하세요.',
        });
      }
    } else if (!cutoffIso && !input.isUnassignedZone) {
      amberNotices.push({
        id: 'retroactive-cutoff-caution',
        level: 'amber',
        text: '소급 기준일 지정 주의: 권리산정기준일이 아직 고시되지 않았거나 건축HUB 준공일이 확인되지 않아 2단계 등기부 정밀 X-ray와 구청 확인이 필요합니다.',
      });
    }
  }

  const hasRedSignal =
    isApprovalAfterCutoff || isGeunsaeng || Boolean(input.isRoadParcelToheoje);

  return {
    cutoffIso,
    approvalIso,
    exceededDays,
    isApprovalAfterCutoff,
    isGeunsaeng,
    hasRedSignal,
    topRedBanners,
    amberNotices,
  };
}
