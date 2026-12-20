import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { normalizeIsoDate } from '@/lib/rules/engine';
import type { ExclusiveUsage } from '@/lib/rules/types';
import type { Result } from './vworld';

export interface BuildingHubSpec {
  pnu: string;
  dongName: string | null;
  hoName: string | null;
  permitDate: string | null; // 허가일 (YYYY-MM-DD)
  constructionStartDate: string | null; // 착공일 (YYYY-MM-DD)
  approvalDate: string | null; // 사용승인일 (YYYY-MM-DD)
  mainPurposeName: string; // 표제부 주용도 원문
  exclusiveUsage: ExclusiveUsage;
  exclusiveAreaM2: number | null;
  groundFloorCount: number | null;
  unitFloorNo: number | null;
  isTopFloor: boolean;
  householdCount: number | null;
  familyCount: number | null;
  hasViolationFlag: boolean;
  requiresManualBuildingLedger: boolean;
  manualBuildingLedgerReason: string | null;
  source: 'BUILDING_HUB_LIVE' | 'CACHE' | 'FALLBACK_MOCK' | 'UNAVAILABLE';
}

interface ParsedPnuParts {
  sigunguCd: string;
  bjdongCd: string;
  platGbCd: '0' | '1';
  bun: string;
  ji: string;
}

/**
 * 19자리 PNU를 건축HUB 오퍼레이션 요청 파라미터로 분해한다.
 */
export function splitPnuForBuildingHub(pnu: string): ParsedPnuParts {
  return {
    sigunguCd: pnu.slice(0, 5),
    bjdongCd: pnu.slice(5, 10),
    platGbCd: pnu.slice(10, 11) === '1' ? '0' : '1',
    bun: pnu.slice(11, 15),
    ji: pnu.slice(15, 19),
  };
}

export function mapPurposeToExclusiveUsage(purposeName?: string | null): ExclusiveUsage {
  const name = (purposeName ?? '').trim();
  if (!name) return 'RESIDENTIAL_VILLA';
  if (name.includes('근린생활') || name.includes('근생') || name.includes('소매점') || name.includes('사무소')) {
    return 'NEIGHBORHOOD_FACILITY';
  }
  if (name.includes('오피스텔') || name.includes('업무시설')) {
    return 'OFFICETEL';
  }
  if (name.includes('단독') || name.includes('다가구')) {
    return 'DETACHED_HOUSE';
  }
  if (
    name.includes('다세대') ||
    name.includes('연립') ||
    name.includes('공동주택') ||
    name.includes('아파트') ||
    name.includes('도시형생활주택')
  ) {
    return 'RESIDENTIAL_VILLA';
  }
  return 'OTHER';
}

/**
 * 건축물대장 PDF 보조 업로드(Smart Fallback) 활성화 조건을 판정한다.
 * 1) API 장애/키 미설정 2) 조회 결과 0건 3) 사용승인일 2000~2006년(2003.12.30 전환 의심) 4) 최근 3개월 초신축
 */
export function evaluateManualLedgerFallback(approvalDate: string | null): {
  required: boolean;
  reason: string | null;
} {
  if (!approvalDate) {
    return {
      required: true,
      reason: '사용승인일 자동 조회 결과가 누락되어 건축물대장 PDF 보조 확인을 권장합니다.',
    };
  }
  const year = Number(approvalDate.slice(0, 4));
  if (year >= 2000 && year <= 2006) {
    return {
      required: true,
      reason:
        '2000~2006년 사용승인 구축 물건으로 2003.12.30 다가구→다세대 전환 이력 확인을 위해 건축물대장 PDF 추가 업로드를 권장합니다.',
    };
  }
  const approvedMs = Date.parse(`${approvalDate}T00:00:00Z`);
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
  if (!Number.isNaN(approvedMs) && Date.now() - approvedMs <= ninetyDaysMs && approvedMs <= Date.now()) {
    return {
      required: true,
      reason:
        '최근 3개월 이내 초신축 물건은 공공 건축HUB 월간 갱신 전일 수 있어 건축물대장 PDF 추가 업로드를 권장합니다.',
    };
  }
  return { required: false, reason: null };
}

async function fetchHubOperation(
  operation:
    | 'getBrTitleInfo'
    | 'getBrRecapTitleInfo'
    | 'getBrExposInfo'
    | 'getBrExposPubuseAreaInfo',
  parts: ParsedPnuParts,
  apiKey: string,
  timeoutMs = 5000
): Promise<Array<Record<string, unknown>>> {
  const url = new URL(`https://apis.data.go.kr/1613000/BldRgstHubService/${operation}`);
  url.searchParams.set('serviceKey', apiKey);
  url.searchParams.set('sigunguCd', parts.sigunguCd);
  url.searchParams.set('bjdongCd', parts.bjdongCd);
  url.searchParams.set('platGbCd', parts.platGbCd);
  url.searchParams.set('bun', parts.bun);
  url.searchParams.set('ji', parts.ji);
  url.searchParams.set('_type', 'json');
  url.searchParams.set('numOfRows', '100');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    const json = (await res.json()) as {
      response?: { body?: { items?: { item?: unknown } } };
    };
    const rawItems = json.response?.body?.items?.item;
    if (!rawItems) return [];
    return Array.isArray(rawItems)
      ? (rawItems as Array<Record<string, unknown>>)
      : [rawItems as Record<string, unknown>];
  } finally {
    clearTimeout(timer);
  }
}

function normalizeUnitText(val?: string | null): string {
  return (val ?? '').replace(/[\s호동]/g, '').toLowerCase();
}

async function readHubCache(cacheKey: string): Promise<BuildingHubSpec | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  try {
    const { data } = await admin
      .from('external_api_cache')
      .select('payload_json, expires_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();
    if (data && new Date(data.expires_at).getTime() > Date.now()) {
      return { ...(data.payload_json as BuildingHubSpec), source: 'CACHE' };
    }
  } catch {
    // 캐시 조회 오류 무시
  }
  return null;
}

async function writeHubCache(cacheKey: string, payload: BuildingHubSpec): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  try {
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await admin.from('external_api_cache').upsert({
      cache_key: cacheKey,
      provider: 'BUILDING_HUB',
      payload_json: payload,
      expires_at: expiresAt,
    });
  } catch {
    // 캐시 기록 오류 무시
  }
}

function buildSampleOrFallbackSpec(
  pnu: string,
  unitName?: string | null,
  reason = '건축HUB 공공 API 키 미설정 또는 응답 지연으로 기본/샘플 추정 스펙을 표시하며, 다음 단계에서 건축물대장 PDF 보조 업로드를 권장합니다.'
): BuildingHubSpec {
  const cleanUnit = (unitName ?? '').trim();
  const floorGuessMatch = cleanUnit.match(/(\d)\d{2}/);
  const guessedFloor = floorGuessMatch ? Number(floorGuessMatch[1]) : 4;

  // 샘플 1: 영등포구 신길동 113-5 (2018-11-20 준공, 위반없음, 36.5㎡)
  if (pnu === '1156013200101130005') {
    const groundFloors = 4;
    return {
      pnu,
      dongName: null,
      hoName: cleanUnit || '401호',
      permitDate: '2017-10-12',
      constructionStartDate: '2017-11-05',
      approvalDate: '2018-11-20',
      mainPurposeName: '공동주택(다세대주택)',
      exclusiveUsage: 'RESIDENTIAL_VILLA',
      exclusiveAreaM2: 36.5,
      groundFloorCount: groundFloors,
      unitFloorNo: guessedFloor,
      isTopFloor: guessedFloor >= groundFloors,
      householdCount: 12,
      familyCount: 0,
      hasViolationFlag: false,
      requiresManualBuildingLedger: true,
      manualBuildingLedgerReason: reason,
      source: 'FALLBACK_MOCK',
    };
  }

  // 샘플 2: 금천구 시흥동 869-43 (2004-06-15 준공, 2003.12.30 전환 의심 구간)
  if (pnu === '1154510300108690043') {
    const groundFloors = 4;
    return {
      pnu,
      dongName: null,
      hoName: cleanUnit || '302호',
      permitDate: '2003-08-20',
      constructionStartDate: '2003-11-10',
      approvalDate: '2004-06-15',
      mainPurposeName: '공동주택(다세대주택)',
      exclusiveUsage: 'RESIDENTIAL_VILLA',
      exclusiveAreaM2: 44.2,
      groundFloorCount: groundFloors,
      unitFloorNo: guessedFloor,
      isTopFloor: guessedFloor >= groundFloors,
      householdCount: 8,
      familyCount: 0,
      hasViolationFlag: true,
      requiresManualBuildingLedger: true,
      manualBuildingLedgerReason:
        '2000~2006년 사용승인 구축 물건으로 2003.12.30 다가구→다세대 전환 이력 확인을 위해 건축물대장 PDF 추가 업로드를 권장합니다.',
      source: 'FALLBACK_MOCK',
    };
  }

  const groundFloors = 4;
  return {
    pnu,
    dongName: null,
    hoName: cleanUnit || null,
    permitDate: null,
    constructionStartDate: null,
    approvalDate: null,
    mainPurposeName: '공동주택(다세대주택 - 확인 필요)',
    exclusiveUsage: 'RESIDENTIAL_VILLA',
    exclusiveAreaM2: null,
    groundFloorCount: groundFloors,
    unitFloorNo: guessedFloor,
    isTopFloor: false,
    householdCount: null,
    familyCount: null,
    hasViolationFlag: false,
    requiresManualBuildingLedger: true,
    manualBuildingLedgerReason: reason,
    source: 'UNAVAILABLE',
  };
}

/**
 * 국토교통부 건축HUB 건축물대장 3종 오퍼레이션을 조회한다.
 * - 5초 타임아웃, 24시간 DB 캐싱, 장애·누락 시 Smart Fallback 플래그를 반환한다.
 */
export async function lookupBuildingHub(
  pnu: string,
  unitName?: string | null,
  options?: { simulateTimeout?: boolean }
): Promise<Result<BuildingHubSpec>> {
  const cacheKey = `hub:${pnu}:${normalizeUnitText(unitName) || 'all'}`;

  if (options?.simulateTimeout) {
    return {
      ok: true,
      data: buildSampleOrFallbackSpec(
        pnu,
        unitName,
        '공공 건축물대장 서버 응답이 5초를 초과했습니다. 다음 단계에서 건축물대장 PDF를 함께 올리시면 중단 없이 검사됩니다.'
      ),
    };
  }

  const cached = await readHubCache(cacheKey);
  if (cached) {
    return { ok: true, data: cached };
  }

  const apiKey = process.env.BUILDING_HUB_API_KEY;
  if (!apiKey) {
    return {
      ok: true,
      data: buildSampleOrFallbackSpec(pnu, unitName),
    };
  }

  try {
    const parts = splitPnuForBuildingHub(pnu);
    const [titles, exposList, areas] = await Promise.all([
      fetchHubOperation('getBrTitleInfo', parts, apiKey, 5000),
      fetchHubOperation('getBrExposInfo', parts, apiKey, 5000),
      fetchHubOperation('getBrExposPubuseAreaInfo', parts, apiKey, 5000),
    ]);

    let title = titles[0];
    if (!title) {
      const recapTitles = await fetchHubOperation('getBrRecapTitleInfo', parts, apiKey, 5000);
      title = recapTitles[0];
    }

    if (!title) {
      const cleanUnit = (unitName ?? '').trim();
      return {
        ok: true,
        data: {
          pnu,
          dongName: null,
          hoName: cleanUnit || null,
          permitDate: null,
          constructionStartDate: null,
          approvalDate: null,
          mainPurposeName: '표제부 미조회 (건축물대장 PDF 확인 필요)',
          exclusiveUsage: 'RESIDENTIAL_VILLA',
          exclusiveAreaM2: null,
          groundFloorCount: null,
          unitFloorNo: null,
          isTopFloor: false,
          householdCount: null,
          familyCount: null,
          hasViolationFlag: false,
          requiresManualBuildingLedger: true,
          manualBuildingLedgerReason:
            '건축HUB에서 해당 지번의 표제부 정보가 조회되지 않았습니다(나대지·철거·합필 또는 최신 갱신 전일 수 있음). 건축물대장 PDF 추가 업로드를 권장합니다.',
          source: 'UNAVAILABLE',
        },
      };
    }

    const targetUnitNorm = normalizeUnitText(unitName);
    const matchedExpos =
      exposList.find((item) => {
        const ho = normalizeUnitText(String(item.hoNm ?? ''));
        return targetUnitNorm && ho && ho === targetUnitNorm;
      }) ?? exposList[0];

    const matchedArea = areas.find((item) => {
      const isExpos = String(item.exposPubuseGbCdNm ?? '').includes('전유');
      if (!isExpos) return false;
      if (!targetUnitNorm) return true;
      return normalizeUnitText(String(item.hoNm ?? '')) === targetUnitNorm;
    });

    const permitDate = normalizeIsoDate(String(title.pmsDay ?? ''));
    const constructionStartDate = normalizeIsoDate(String(title.stcnsDay ?? ''));
    const approvalDate = normalizeIsoDate(String(title.useAprDay ?? ''));
    const grndFlrCnt = title.grndFlrCnt ? Number(title.grndFlrCnt) : null;
    const unitFlrNo = matchedExpos?.flrNo ? Number(matchedExpos.flrNo) : null;
    const mainPurposeName = String(
      matchedArea?.mainPurpsCdNm ?? title.mainPurpsCdNm ?? '공동주택'
    );
    const violationRaw = String(title.vltnBldYn ?? title.etcPurps ?? '');
    const hasViolationFlag =
      violationRaw === '1' ||
      violationRaw.toUpperCase() === 'Y' ||
      violationRaw.includes('위반');

    const fallbackCheck = evaluateManualLedgerFallback(approvalDate);

    const spec: BuildingHubSpec = {
      pnu,
      dongName: matchedExpos?.dongNm ? String(matchedExpos.dongNm) : null,
      hoName: matchedExpos?.hoNm ? String(matchedExpos.hoNm) : unitName?.trim() || null,
      permitDate,
      constructionStartDate,
      approvalDate,
      mainPurposeName,
      exclusiveUsage: mapPurposeToExclusiveUsage(mainPurposeName),
      exclusiveAreaM2: matchedArea?.area ? Number(matchedArea.area) : null,
      groundFloorCount: grndFlrCnt,
      unitFloorNo: unitFlrNo,
      isTopFloor: Boolean(grndFlrCnt && unitFlrNo && unitFlrNo >= grndFlrCnt),
      householdCount: title.hhldCnt ? Number(title.hhldCnt) : null,
      familyCount: title.fmlyCnt ? Number(title.fmlyCnt) : null,
      hasViolationFlag,
      requiresManualBuildingLedger: fallbackCheck.required,
      manualBuildingLedgerReason: fallbackCheck.reason,
      source: 'BUILDING_HUB_LIVE',
    };

    await writeHubCache(cacheKey, spec);
    return { ok: true, data: spec };
  } catch {
    return {
      ok: true,
      data: buildSampleOrFallbackSpec(
        pnu,
        unitName,
        '공공 건축물대장 서버 응답이 지연 중입니다. 다음 단계에서 건축물대장 PDF를 함께 올리시면 중단 없이 검사됩니다.'
      ),
    };
  }
}
