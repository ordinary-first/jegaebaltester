import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { normalizeIsoDate } from '@/lib/rules/engine';
import type { ExclusiveUsage } from '@/lib/rules/types';
import type { Result } from './vworld';

export interface BuildingUnitOption {
  key: string; // 예: "101호" 또는 "101동 101호"
  dongName: string | null;
  hoName: string; // 예: "101호", "1609호"
  label: string; // UI 드롭다운 표시 라벨
  floorNo: number | null;
  mainPurposeName: string | null;
  exclusiveUsage: ExclusiveUsage;
  exclusiveAreaM2: number | null;
  hasViolationFlag: boolean;
}

export type UnitMatchStatus = 'EXACT' | 'NOT_APPLICABLE' | 'MANUAL_SELECT_REQUIRED';

export interface BuildingHubSpec {
  pnu: string;
  dongName: string | null;
  hoName: string | null;
  permitDate: string | null; // 허가일 (YYYY-MM-DD)
  constructionStartDate: string | null; // 착공일 (YYYY-MM-DD)
  approvalDate: string | null; // 사용승인일 (YYYY-MM-DD)
  mainPurposeName: string; // 일반건축물은 표제부 주용도, 집합건물은 선택된 호수 전유부 용도 (미선택 시 빈 문자열)
  buildingMainPurposeName?: string; // 표제부 건물 전체 주용도
  exclusiveUsage: ExclusiveUsage;
  exclusiveAreaM2: number | null;
  totalFloorAreaM2?: number | null; // 일반건축물 연면적
  groundFloorCount: number | null;
  unitFloorNo: number | null;
  isTopFloor: boolean;
  householdCount: number | null;
  familyCount: number | null;
  hasViolationFlag: boolean;
  isCollectiveBuilding: boolean; // 집합건축물(전유부 존재) 여부
  requiresUnitSelection: boolean; // 집합건물 + 호수 미선택(또는 미매칭) 시 true
  unitMatchStatus: UnitMatchStatus; // EXACT | NOT_APPLICABLE | MANUAL_SELECT_REQUIRED
  hasMixedGeunsaeng: boolean; // 건물 내 근린생활시설 혼재 감지 여부
  availableUnits: BuildingUnitOption[]; // 실제 건축물대장 동·호수 정렬 목록
  requiresManualBuildingLedger: boolean;
  manualBuildingLedgerReason: string | null;
  source: 'BUILDING_HUB_LIVE' | 'CACHE' | 'FALLBACK_MOCK' | 'UNAVAILABLE';
}

interface BuildingHubParcelSnapshot {
  pnu: string;
  isCollectiveBuilding: boolean;
  permitDate: string | null;
  constructionStartDate: string | null;
  approvalDate: string | null;
  buildingMainPurposeName: string;
  buildingEtcPurposeName: string;
  totalFloorAreaM2: number | null;
  groundFloorCount: number | null;
  householdCount: number | null;
  familyCount: number | null;
  titleViolationFlag: boolean;
  hasMixedGeunsaeng: boolean;
  availableUnits: BuildingUnitOption[];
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

export function isGeunsaengPurposeText(purposeName?: string | null): boolean {
  const name = (purposeName ?? '').trim();
  if (!name) return false;
  return (
    name.includes('근린생활') ||
    name.includes('근생') ||
    name.includes('소매점') ||
    name.includes('사무소') ||
    name.includes('일반음식점') ||
    name.includes('휴게음식점') ||
    name.includes('음식점') ||
    name.includes('종교집회장') ||
    name.includes('판매시설') ||
    name.includes('상가')
  );
}

export function mapPurposeToExclusiveUsage(purposeName?: string | null): ExclusiveUsage {
  const name = (purposeName ?? '').trim();
  if (!name) return 'OTHER';
  if (isGeunsaengPurposeText(name)) {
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

function cleanDongName(raw?: unknown): string | null {
  const s = String(raw ?? '').trim();
  if (!s || s === '-' || s === '0') return null;
  return s;
}

function formatHoLabel(raw?: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (s.endsWith('호')) return s;
  if (/^[A-Za-z가-힣]?\d+(?:-\d+)?$/.test(s)) {
    return `${s}호`;
  }
  return s;
}

function normalizeToken(val?: string | null): string {
  return (val ?? '').replace(/[\s호동\-]/g, '').toLowerCase();
}

function extractNumericSortKey(val: string | null | undefined): number {
  if (!val) return Number.MAX_SAFE_INTEGER;
  const s = val.trim().toUpperCase();
  const isBasement = s.startsWith('B') || s.includes('지하') || s.startsWith('지');
  const m = s.match(/(\d+)/);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const num = Number(m[1]);
  return isBasement ? -10000 + num : num;
}

function parseFloorNo(rawFloor: unknown, hoName: string): number | null {
  if (rawFloor !== undefined && rawFloor !== null && String(rawFloor).trim() !== '') {
    const n = Number(rawFloor);
    if (!Number.isNaN(n) && n !== 0) return n;
  }
  const clean = hoName.replace(/호$/, '').trim().toUpperCase();
  if (clean.startsWith('B') || clean.startsWith('지')) {
    const bm = clean.match(/(\d)/);
    return bm ? -Number(bm[1]) : -1;
  }
  const m = clean.match(/^(\d{1,2})\d{2}$/);
  if (m) return Number(m[1]);
  return null;
}

function buildCompositeKey(dongName: string | null, hoRaw: string): string {
  return `${normalizeToken(dongName)}::${normalizeToken(hoRaw)}`;
}

export function sortUnitOptions(units: BuildingUnitOption[]): BuildingUnitOption[] {
  return [...units].sort((a, b) => {
    // 1. 동 오름차순
    const dongA = a.dongName ?? '';
    const dongB = b.dongName ?? '';
    if (dongA !== dongB) {
      const numA = extractNumericSortKey(dongA);
      const numB = extractNumericSortKey(dongB);
      if (numA !== numB) return numA - numB;
      return dongA.localeCompare(dongB, 'ko');
    }

    // 2. 층 오름차순 (지하 < 1층 < 2층 ...)
    const flrA = a.floorNo ?? Number.MAX_SAFE_INTEGER;
    const flrB = b.floorNo ?? Number.MAX_SAFE_INTEGER;
    if (flrA !== flrB) return flrA - flrB;

    // 3. 호수 오름차순
    const hoNumA = extractNumericSortKey(a.hoName);
    const hoNumB = extractNumericSortKey(b.hoName);
    if (hoNumA !== hoNumB) return hoNumA - hoNumB;
    return a.hoName.localeCompare(b.hoName, 'ko');
  });
}

export function matchUnitOption(
  units: BuildingUnitOption[],
  unitName?: string | null
): BuildingUnitOption | null {
  const raw = (unitName ?? '').trim();
  if (!raw || units.length === 0) return null;

  const fullNorm = normalizeToken(raw);
  // 동·호 분리 시도 (예: "104동 201호", "104동 2층 201호", "104-201")
  const dongMatch = raw.match(/([가-힣A-Za-z0-9]+동)/);
  const hoMatch = raw.match(/([A-Za-z가-힣]?\d+(?:-\d+)?호?)$/);

  const targetDongNorm = dongMatch ? normalizeToken(dongMatch[1]) : null;
  const targetHoNorm = hoMatch ? normalizeToken(hoMatch[1]) : fullNorm;

  // 1) 동 + 호수 정확 일치
  if (targetDongNorm && targetHoNorm) {
    const exactBoth = units.find(
      (u) =>
        normalizeToken(u.dongName) === targetDongNorm &&
        normalizeToken(u.hoName) === targetHoNorm
    );
    if (exactBoth) return exactBoth;
  }

  // 2) 전체 라벨 정규화 일치 (예: "101동 101호" === "101101")
  const exactLabel = units.find((u) => normalizeToken(u.label) === fullNorm);
  if (exactLabel) return exactLabel;

  // 3) 호수 정규화 일치 (예: "1609호" 또는 "1609" -> "1609호")
  const exactHo = units.find((u) => normalizeToken(u.hoName) === targetHoNorm);
  if (exactHo) return exactHo;

  return null;
}

async function fetchHubPage(
  operation:
    | 'getBrTitleInfo'
    | 'getBrRecapTitleInfo'
    | 'getBrExposInfo'
    | 'getBrExposPubuseAreaInfo',
  parts: ParsedPnuParts,
  apiKey: string,
  pageNo: number,
  numOfRows: number,
  timeoutMs = 5000
): Promise<{ totalCount: number; items: Array<Record<string, unknown>> }> {
  const url = new URL(`https://apis.data.go.kr/1613000/BldRgstHubService/${operation}`);
  url.searchParams.set('serviceKey', apiKey);
  url.searchParams.set('sigunguCd', parts.sigunguCd);
  url.searchParams.set('bjdongCd', parts.bjdongCd);
  url.searchParams.set('platGbCd', parts.platGbCd);
  url.searchParams.set('bun', parts.bun);
  url.searchParams.set('ji', parts.ji);
  url.searchParams.set('_type', 'json');
  url.searchParams.set('pageNo', String(pageNo));
  url.searchParams.set('numOfRows', String(numOfRows));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    const json = (await res.json()) as {
      response?: { body?: { totalCount?: number | string; items?: { item?: unknown } } };
    };
    const totalCount = Number(json.response?.body?.totalCount ?? 0) || 0;
    const rawItems = json.response?.body?.items?.item;
    if (!rawItems) return { totalCount, items: [] };
    const items = Array.isArray(rawItems)
      ? (rawItems as Array<Record<string, unknown>>)
      : [rawItems as Record<string, unknown>];
    return { totalCount, items };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchHubAllPages(
  operation:
    | 'getBrTitleInfo'
    | 'getBrRecapTitleInfo'
    | 'getBrExposInfo'
    | 'getBrExposPubuseAreaInfo',
  parts: ParsedPnuParts,
  apiKey: string,
  maxPages = 10,
  timeoutMs = 5000
): Promise<Array<Record<string, unknown>>> {
  const first = await fetchHubPage(operation, parts, apiKey, 1, 100, timeoutMs);
  if (first.items.length === 0) return [];

  const totalPages = Math.min(maxPages, Math.ceil(first.totalCount / 100));
  if (totalPages <= 1) return first.items;

  const restPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) => i + 2).map((p) =>
      fetchHubPage(operation, parts, apiKey, p, 100, timeoutMs)
        .then((res) => res.items)
        .catch(() => [] as Array<Record<string, unknown>>)
    )
  );

  const all = [...first.items];
  for (const chunk of restPages) {
    all.push(...chunk);
  }
  return all;
}

function isViolationItem(item: Record<string, unknown> | undefined): boolean {
  if (!item) return false;
  const raw = String(item.vltnBldYn ?? '').trim().toUpperCase();
  if (raw === '1' || raw === 'Y') return true;
  const etc = String(item.etcPurps ?? '');
  return etc.includes('위반');
}

function buildUnitOptionsFromHub(
  exposList: Array<Record<string, unknown>>,
  areas: Array<Record<string, unknown>>,
  titleViolationFlag: boolean
): BuildingUnitOption[] {
  const exposAreaMap = new Map<
    string,
    {
      purpose: string | null;
      area: number | null;
      floorNo: number | null;
      hasViolation: boolean;
    }
  >();

  for (const row of areas) {
    const gb = String(row.exposPubuseGbCdNm ?? '');
    if (!gb.includes('전유')) continue;

    const dong = cleanDongName(row.dongNm);
    const hoRaw = String(row.hoNm ?? '').trim();
    if (!hoRaw) continue;

    const key = buildCompositeKey(dong, hoRaw);
    const etcPurps = String(row.etcPurps ?? '').trim();
    const mainPurps = String(row.mainPurpsCdNm ?? '').trim();
    const purposeText = etcPurps || mainPurps || null;
    const areaVal = row.area ? Number(row.area) : null;
    const existing = exposAreaMap.get(key);
    const floorNo = parseFloorNo(row.flrNo, hoRaw);
    const rowViolation = isViolationItem(row);

    if (!existing) {
      exposAreaMap.set(key, {
        purpose: purposeText,
        area: areaVal && !Number.isNaN(areaVal) ? Number(areaVal.toFixed(2)) : null,
        floorNo,
        hasViolation: rowViolation,
      });
    } else {
      // 동일 호수의 전유부가 여러 행(예: 주전유+부속전유)일 때 면적 합산 및 근생 용도 우선 보존
      const nextArea =
        areaVal && !Number.isNaN(areaVal)
          ? Number(((existing.area ?? 0) + areaVal).toFixed(2))
          : existing.area;
      const nextPurpose = isGeunsaengPurposeText(existing.purpose)
        ? existing.purpose
        : isGeunsaengPurposeText(purposeText)
          ? purposeText
          : existing.purpose ?? purposeText;
      exposAreaMap.set(key, {
        purpose: nextPurpose,
        area: nextArea,
        floorNo: existing.floorNo ?? floorNo,
        hasViolation: existing.hasViolation || rowViolation,
      });
    }
  }

  const unitMap = new Map<string, { dongName: string | null; hoRaw: string; floorNo: number | null; hasViolation: boolean }>();

  for (const item of exposList) {
    const dong = cleanDongName(item.dongNm);
    const hoRaw = String(item.hoNm ?? '').trim();
    if (!hoRaw) continue;
    const key = buildCompositeKey(dong, hoRaw);
    if (!unitMap.has(key)) {
      unitMap.set(key, {
        dongName: dong,
        hoRaw,
        floorNo: parseFloorNo(item.flrNo, hoRaw),
        hasViolation: isViolationItem(item),
      });
    }
  }

  // getBrExposInfo에 누락됐지만 전유면적표에 있는 호수도 보완
  for (const row of areas) {
    const gb = String(row.exposPubuseGbCdNm ?? '');
    if (!gb.includes('전유')) continue;
    const dong = cleanDongName(row.dongNm);
    const hoRaw = String(row.hoNm ?? '').trim();
    if (!hoRaw) continue;
    const key = buildCompositeKey(dong, hoRaw);
    if (!unitMap.has(key)) {
      unitMap.set(key, {
        dongName: dong,
        hoRaw,
        floorNo: parseFloorNo(row.flrNo, hoRaw),
        hasViolation: isViolationItem(row),
      });
    }
  }

  const distinctDongs = new Set(
    Array.from(unitMap.values())
      .map((u) => u.dongName)
      .filter((d): d is string => Boolean(d))
  );
  const showDongPrefix = distinctDongs.size > 1;

  const options: BuildingUnitOption[] = [];
  for (const [key, base] of unitMap.entries()) {
    const areaMeta = exposAreaMap.get(key);
    const hoLabel = formatHoLabel(base.hoRaw);
    const dongLabel = base.dongName
      ? base.dongName.endsWith('동') || !/^\d+$/.test(base.dongName)
        ? base.dongName
        : `${base.dongName}동`
      : null;
    const label = showDongPrefix && dongLabel ? `${dongLabel} ${hoLabel}` : hoLabel;
    const mainPurposeName = areaMeta?.purpose ?? null;

    options.push({
      key: label,
      dongName: dongLabel,
      hoName: hoLabel,
      label,
      floorNo: base.floorNo ?? areaMeta?.floorNo ?? null,
      mainPurposeName,
      exclusiveUsage: mapPurposeToExclusiveUsage(mainPurposeName),
      exclusiveAreaM2: areaMeta?.area ?? null,
      hasViolationFlag: titleViolationFlag || base.hasViolation || Boolean(areaMeta?.hasViolation),
    });
  }

  return sortUnitOptions(options);
}

export function resolveUnitMatchStatus(params: {
  isCollectiveBuilding: boolean;
  availableUnits: BuildingUnitOption[];
  unitName?: string | null;
}): { matchedUnit: BuildingUnitOption | null; unitMatchStatus: UnitMatchStatus } {
  if (!params.isCollectiveBuilding) {
    return { matchedUnit: null, unitMatchStatus: 'NOT_APPLICABLE' };
  }
  const matched = matchUnitOption(params.availableUnits, params.unitName);
  if (matched) {
    return { matchedUnit: matched, unitMatchStatus: 'EXACT' };
  }
  return { matchedUnit: null, unitMatchStatus: 'MANUAL_SELECT_REQUIRED' };
}

function buildSpecFromSnapshot(
  snapshot: BuildingHubParcelSnapshot,
  unitName?: string | null
): BuildingHubSpec {
  // Case A: 단독·다가구·단독 근생 (일반건축물대장, 전유부 없음) → 호수 선택 없이 즉시 완료
  if (!snapshot.isCollectiveBuilding) {
    return {
      pnu: snapshot.pnu,
      dongName: null,
      hoName: null,
      permitDate: snapshot.permitDate,
      constructionStartDate: snapshot.constructionStartDate,
      approvalDate: snapshot.approvalDate,
      mainPurposeName: snapshot.buildingMainPurposeName,
      buildingMainPurposeName: snapshot.buildingMainPurposeName,
      exclusiveUsage: mapPurposeToExclusiveUsage(
        snapshot.buildingMainPurposeName || snapshot.buildingEtcPurposeName
      ),
      exclusiveAreaM2: null,
      totalFloorAreaM2: snapshot.totalFloorAreaM2,
      groundFloorCount: snapshot.groundFloorCount,
      unitFloorNo: null,
      isTopFloor: false,
      householdCount: snapshot.householdCount,
      familyCount: snapshot.familyCount,
      hasViolationFlag: snapshot.titleViolationFlag,
      isCollectiveBuilding: false,
      requiresUnitSelection: false,
      unitMatchStatus: 'NOT_APPLICABLE',
      hasMixedGeunsaeng: false,
      availableUnits: [],
      requiresManualBuildingLedger: snapshot.requiresManualBuildingLedger,
      manualBuildingLedgerReason: snapshot.manualBuildingLedgerReason,
      source: snapshot.source,
    };
  }

  // Case B: 집합건축물대장(빌라·다세대·연립·오피스텔·근생복합)
  // 대표 호수 fallback 전면 금지! 입력된 호수가 실제 목록과 매칭된 경우에만 전유부 개방
  const { matchedUnit: selected, unitMatchStatus } = resolveUnitMatchStatus({
    isCollectiveBuilding: true,
    availableUnits: snapshot.availableUnits,
    unitName,
  });

  if (!selected) {
    return {
      pnu: snapshot.pnu,
      dongName: null,
      hoName: null,
      permitDate: snapshot.permitDate,
      constructionStartDate: snapshot.constructionStartDate,
      approvalDate: snapshot.approvalDate,
      mainPurposeName: '',
      buildingMainPurposeName: snapshot.buildingMainPurposeName,
      exclusiveUsage: 'OTHER',
      exclusiveAreaM2: null,
      totalFloorAreaM2: snapshot.totalFloorAreaM2,
      groundFloorCount: snapshot.groundFloorCount,
      unitFloorNo: null,
      isTopFloor: false,
      householdCount: snapshot.householdCount,
      familyCount: snapshot.familyCount,
      hasViolationFlag: snapshot.titleViolationFlag,
      isCollectiveBuilding: true,
      requiresUnitSelection: true,
      unitMatchStatus,
      hasMixedGeunsaeng: snapshot.hasMixedGeunsaeng,
      availableUnits: snapshot.availableUnits,
      requiresManualBuildingLedger: snapshot.requiresManualBuildingLedger,
      manualBuildingLedgerReason: snapshot.manualBuildingLedgerReason,
      source: snapshot.source,
    };
  }

  const resolvedPurpose = selected.mainPurposeName || snapshot.buildingMainPurposeName;
  const isTopFloor = Boolean(
    snapshot.groundFloorCount &&
      selected.floorNo &&
      selected.floorNo >= snapshot.groundFloorCount
  );

  return {
    pnu: snapshot.pnu,
    dongName: selected.dongName,
    hoName: selected.hoName,
    permitDate: snapshot.permitDate,
    constructionStartDate: snapshot.constructionStartDate,
    approvalDate: snapshot.approvalDate,
    mainPurposeName: resolvedPurpose,
    buildingMainPurposeName: snapshot.buildingMainPurposeName,
    exclusiveUsage: selected.exclusiveUsage,
    exclusiveAreaM2: selected.exclusiveAreaM2,
    totalFloorAreaM2: snapshot.totalFloorAreaM2,
    groundFloorCount: snapshot.groundFloorCount,
    unitFloorNo: selected.floorNo,
    isTopFloor,
    householdCount: snapshot.householdCount,
    familyCount: snapshot.familyCount,
    hasViolationFlag: selected.hasViolationFlag,
    isCollectiveBuilding: true,
    requiresUnitSelection: false,
    unitMatchStatus,
    hasMixedGeunsaeng: snapshot.hasMixedGeunsaeng,
    availableUnits: snapshot.availableUnits,
    requiresManualBuildingLedger: snapshot.requiresManualBuildingLedger,
    manualBuildingLedgerReason: snapshot.manualBuildingLedgerReason,
    source: snapshot.source,
  };
}

async function readHubSnapshotCache(cacheKey: string): Promise<BuildingHubParcelSnapshot | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  try {
    const { data } = await admin
      .from('external_api_cache')
      .select('payload_json, expires_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();
    if (data && new Date(data.expires_at).getTime() > Date.now()) {
      return { ...(data.payload_json as BuildingHubParcelSnapshot), source: 'CACHE' };
    }
  } catch {
    // 캐시 조회 오류 무시
  }
  return null;
}

async function writeHubSnapshotCache(
  cacheKey: string,
  payload: BuildingHubParcelSnapshot
): Promise<void> {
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

function buildSampleOrFallbackSnapshot(
  pnu: string,
  reason = '건축HUB 공공 API 키 미설정 또는 응답 지연으로 기본/샘플 추정 스펙을 표시하며, 다음 단계에서 건축물대장 PDF 보조 업로드를 권장합니다.'
): BuildingHubParcelSnapshot {
  // 샘플 1: 영등포구 신길동 113-5 (2018-11-20 준공, 다세대주택)
  if (pnu === '1156013200101130005') {
    return {
      pnu,
      isCollectiveBuilding: true,
      permitDate: '2017-10-12',
      constructionStartDate: '2017-11-05',
      approvalDate: '2018-11-20',
      buildingMainPurposeName: '공동주택(다세대주택)',
      buildingEtcPurposeName: '공동주택(다세대주택)',
      totalFloorAreaM2: 438.0,
      groundFloorCount: 4,
      householdCount: 12,
      familyCount: 0,
      titleViolationFlag: false,
      hasMixedGeunsaeng: false,
      availableUnits: [
        {
          key: '201호',
          dongName: null,
          hoName: '201호',
          label: '201호',
          floorNo: 2,
          mainPurposeName: '공동주택(다세대주택)',
          exclusiveUsage: 'RESIDENTIAL_VILLA',
          exclusiveAreaM2: 36.5,
          hasViolationFlag: false,
        },
        {
          key: '401호',
          dongName: null,
          hoName: '401호',
          label: '401호',
          floorNo: 4,
          mainPurposeName: '공동주택(다세대주택)',
          exclusiveUsage: 'RESIDENTIAL_VILLA',
          exclusiveAreaM2: 36.5,
          hasViolationFlag: false,
        },
      ],
      requiresManualBuildingLedger: true,
      manualBuildingLedgerReason: reason,
      source: 'FALLBACK_MOCK',
    };
  }

  // 샘플 2: 금천구 시흥동 869-43 (2004-06-15 준공, 2003.12.30 전환 의심 구간)
  if (pnu === '1154510300108690043') {
    return {
      pnu,
      isCollectiveBuilding: true,
      permitDate: '2003-08-20',
      constructionStartDate: '2003-11-10',
      approvalDate: '2004-06-15',
      buildingMainPurposeName: '공동주택(다세대주택)',
      buildingEtcPurposeName: '공동주택(다세대주택)',
      totalFloorAreaM2: 353.6,
      groundFloorCount: 4,
      householdCount: 8,
      familyCount: 0,
      titleViolationFlag: true,
      hasMixedGeunsaeng: false,
      availableUnits: [
        {
          key: '302호',
          dongName: null,
          hoName: '302호',
          label: '302호',
          floorNo: 3,
          mainPurposeName: '공동주택(다세대주택)',
          exclusiveUsage: 'RESIDENTIAL_VILLA',
          exclusiveAreaM2: 44.2,
          hasViolationFlag: true,
        },
      ],
      requiresManualBuildingLedger: true,
      manualBuildingLedgerReason:
        '2000~2006년 사용승인 구축 물건으로 2003.12.30 다가구→다세대 전환 이력 확인을 위해 건축물대장 PDF 추가 업로드를 권장합니다.',
      source: 'FALLBACK_MOCK',
    };
  }

  return {
    pnu,
    isCollectiveBuilding: false,
    permitDate: null,
    constructionStartDate: null,
    approvalDate: null,
    buildingMainPurposeName: '표제부 미조회 (건축물대장 PDF 확인 필요)',
    buildingEtcPurposeName: '',
    totalFloorAreaM2: null,
    groundFloorCount: null,
    householdCount: null,
    familyCount: null,
    titleViolationFlag: false,
    hasMixedGeunsaeng: false,
    availableUnits: [],
    requiresManualBuildingLedger: true,
    manualBuildingLedgerReason: reason,
    source: 'UNAVAILABLE',
  };
}

/**
 * 국토교통부 건축HUB 건축물대장 오퍼레이션을 조회한다.
 * - 대표 호수 fallback 전면 금지: 집합건물에서 호수 미입력 시 전유부 잠금 + 실제 동·호수 정렬 목록 반환
 * - 일반건축물(단독·다가구·단독 근생)은 표제부 기준 즉시 완료 반환
 * - v2 지번 스냅샷 24시간 DB 캐싱
 */
export async function lookupBuildingHub(
  pnu: string,
  unitName?: string | null,
  options?: { simulateTimeout?: boolean }
): Promise<Result<BuildingHubSpec>> {
  const cacheKey = `hub:v2:${pnu}`;

  if (options?.simulateTimeout) {
    const snap = buildSampleOrFallbackSnapshot(
      pnu,
      '공공 건축물대장 서버 응답이 5초를 초과했습니다. 다음 단계에서 건축물대장 PDF를 함께 올리시면 중단 없이 검사됩니다.'
    );
    return { ok: true, data: buildSpecFromSnapshot(snap, unitName) };
  }

  const cached = await readHubSnapshotCache(cacheKey);
  if (cached) {
    return { ok: true, data: buildSpecFromSnapshot(cached, unitName) };
  }

  const apiKey = process.env.BUILDING_HUB_API_KEY;
  if (!apiKey) {
    const snap = buildSampleOrFallbackSnapshot(pnu);
    return { ok: true, data: buildSpecFromSnapshot(snap, unitName) };
  }

  try {
    const parts = splitPnuForBuildingHub(pnu);
    const [titles, exposList, areas] = await Promise.all([
      fetchHubAllPages('getBrTitleInfo', parts, apiKey, 2, 5000),
      fetchHubAllPages('getBrExposInfo', parts, apiKey, 5, 5000),
      fetchHubAllPages('getBrExposPubuseAreaInfo', parts, apiKey, 10, 5000),
    ]);

    let title = titles[0];
    if (!title) {
      const recapTitles = await fetchHubAllPages('getBrRecapTitleInfo', parts, apiKey, 1, 5000);
      title = recapTitles[0];
    }

    if (!title) {
      const unavailableSnap: BuildingHubParcelSnapshot = {
        pnu,
        isCollectiveBuilding: false,
        permitDate: null,
        constructionStartDate: null,
        approvalDate: null,
        buildingMainPurposeName: '표제부 미조회 (건축물대장 PDF 확인 필요)',
        buildingEtcPurposeName: '',
        totalFloorAreaM2: null,
        groundFloorCount: null,
        householdCount: null,
        familyCount: null,
        titleViolationFlag: false,
        hasMixedGeunsaeng: false,
        availableUnits: [],
        requiresManualBuildingLedger: true,
        manualBuildingLedgerReason:
          '건축HUB에서 해당 지번의 표제부 정보가 조회되지 않았습니다(나대지·철거·합필 또는 최신 갱신 전일 수 있음). 건축물대장 PDF 추가 업로드를 권장합니다.',
        source: 'UNAVAILABLE',
      };
      return { ok: true, data: buildSpecFromSnapshot(unavailableSnap, unitName) };
    }

    const regstrGbCdNm = String(title.regstrGbCdNm ?? '').trim();
    const householdCount = title.hhldCnt ? Number(title.hhldCnt) : null;
    const familyCount = title.fmlyCnt ? Number(title.fmlyCnt) : null;
    const titleViolationFlag = isViolationItem(title);

    const availableUnits = buildUnitOptionsFromHub(exposList, areas, titleViolationFlag);
    const isGeneralBuilding = regstrGbCdNm === '일반' && availableUnits.length === 0;
    const isCollectiveBuilding =
      !isGeneralBuilding &&
      (regstrGbCdNm.includes('집합') ||
        availableUnits.length > 0 ||
        (householdCount ?? 0) > 1);

    const permitDate = normalizeIsoDate(String(title.pmsDay ?? ''));
    const constructionStartDate = normalizeIsoDate(String(title.stcnsDay ?? ''));
    const approvalDate = normalizeIsoDate(String(title.useAprDay ?? ''));
    const grndFlrCnt = title.grndFlrCnt ? Number(title.grndFlrCnt) : null;
    const totalFloorAreaM2 = title.totArea
      ? Number(Number(title.totArea).toFixed(2))
      : null;
    const buildingMainPurposeName = String(title.mainPurpsCdNm ?? '건축물').trim();
    const buildingEtcPurposeName = String(title.etcPurps ?? '').trim();

    const hasMixedGeunsaeng =
      isCollectiveBuilding &&
      (isGeunsaengPurposeText(buildingEtcPurposeName) ||
        isGeunsaengPurposeText(buildingMainPurposeName) ||
        availableUnits.some((u) => u.exclusiveUsage === 'NEIGHBORHOOD_FACILITY'));

    const fallbackCheck = evaluateManualLedgerFallback(approvalDate);

    const snapshot: BuildingHubParcelSnapshot = {
      pnu,
      isCollectiveBuilding,
      permitDate,
      constructionStartDate,
      approvalDate,
      buildingMainPurposeName,
      buildingEtcPurposeName,
      totalFloorAreaM2:
        totalFloorAreaM2 && !Number.isNaN(totalFloorAreaM2) ? totalFloorAreaM2 : null,
      groundFloorCount: grndFlrCnt,
      householdCount,
      familyCount,
      titleViolationFlag,
      hasMixedGeunsaeng,
      availableUnits,
      requiresManualBuildingLedger: fallbackCheck.required,
      manualBuildingLedgerReason: fallbackCheck.reason,
      source: 'BUILDING_HUB_LIVE',
    };

    await writeHubSnapshotCache(cacheKey, snapshot);
    return { ok: true, data: buildSpecFromSnapshot(snapshot, unitName) };
  } catch {
    const fallbackSnap = buildSampleOrFallbackSnapshot(
      pnu,
      '공공 건축물대장 서버 응답이 지연 중입니다. 다음 단계에서 건축물대장 PDF를 함께 올리시면 중단 없이 검사됩니다.'
    );
    return { ok: true, data: buildSpecFromSnapshot(fallbackSnap, unitName) };
  }
}
