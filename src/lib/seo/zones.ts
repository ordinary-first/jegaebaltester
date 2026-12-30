import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import type { ProjectLaw, ProjectStage, ToheojeScope } from '@/lib/rules/types';
import seedZonesRaw from '../../../supabase/seed/seoul_zones_seed.json';

export const SITE_BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://jegaebaltester.vercel.app';

export const DEFAULT_VERIFIED_UPDATED_AT = '2026-12-21T09:00:00+09:00';
export const MISSING_CUTOFF_LABEL = '미지정(향후 자치구 추천일 소급 주의)';

export interface RawSeoulZone {
  zone_id?: string;
  id?: string;
  gu_code: string;
  gu_name: string;
  dong_name: string;
  zone_name: string;
  project_law: ProjectLaw | string;
  sub_type: string;
  current_stage: ProjectStage | string;
  rights_cutoff_date: string | null;
  cutoff_basis_type: string | null;
  is_toheoje: boolean;
  toheoje_scope: ToheojeScope | string;
  toheoje_until: string | null;
  is_speculative_zone: boolean;
  est_total_units: number | null;
  est_owners_count: number | null;
  source_notice_no: string | null;
  verified_status: string;
  updated_at?: string | null;
}

export interface VerifiedZone extends RawSeoulZone {
  slug: string;
  verified_status: 'VERIFIED';
  updated_at: string;
  prefill_address: string;
}

export interface ZoneRiskPattern {
  ruleCode: string;
  severity: 'RED' | 'ORANGE' | 'YELLOW';
  title: string;
  description: string;
  lawRef: string;
}

export interface ZoneFaqItem {
  question: string;
  answer: string;
}

const GU_ROMANIZED: Record<string, string> = {
  강남구: 'gangnam',
  강동구: 'gangdong',
  강북구: 'gangbuk',
  강서구: 'gangseo',
  관악구: 'gwanak',
  광진구: 'gwangjin',
  구로구: 'guro',
  금천구: 'geumcheon',
  노원구: 'nowon',
  도봉구: 'dobong',
  동대문구: 'dongdaemun',
  동작구: 'dongjak',
  마포구: 'mapo',
  서대문구: 'seodaemun',
  서초구: 'seocho',
  성동구: 'seongdong',
  성북구: 'seongbuk',
  송파구: 'songpa',
  양천구: 'yangcheon',
  영등포구: 'yeongdeungpo',
  용산구: 'yongsan',
  은평구: 'eunpyeong',
  종로구: 'jongno',
  중구: 'jung',
  중랑구: 'jungnang',
};

const KNOWN_ZONE_SLUGS: Record<string, string> = {
  '신길동 113-5 일대 (북신길 신통기획)': 'yeongdeungpo-singil-113-5',
  '신길16-2구역 (신길동 314-14 일대)': 'yeongdeungpo-singil-16-2',
  '신길15구역 (도심공공주택복합사업)': 'yeongdeungpo-singil-15',
  '신길동 90-31 일대 (여의대방로변 신통기획)': 'yeongdeungpo-singil-90-31',
  '독산시흥구역 (시흥1동 871 일대)': 'geumcheon-siheung-doksan',
  '사당17구역 (사당동 63-1 일대)': 'dongjak-sadang-17',
  '사당동 모아타운 시범구역 (사당5동 일대)': 'dongjak-sadang-moatown',
  '청파2구역 (청파동1가 89-18 일대)': 'yongsan-cheongpa-2',
  '청량리동 19 일대 (신통기획)': 'dongdaemun-cheongnyangni-19',
  '갈현동 510-1 일대 (신통기획)': 'eunpyeong-galhyeon-510-1',
  '천호동 모아타운 관리지역 일대': 'gangdong-cheonho-moatown',
  '장위11구역 (민간 도심복합개발 검토권)': 'seongbuk-jangwi-11',
  '상도15구역 (상도동 279 일대)': 'dongjak-sangdo-15',
  '자양4동A구역 (자양동 57-90 일대)': 'gwangjin-jayang-4a',
  '서계통합구역 (서계동 33 일대)': 'yongsan-seogye-33',
  '마천5구역 (마천동 45 일대)': 'songpa-macheon-5',
  '면목7구역 (면목동 69-14 일대)': 'jungnang-myeonmok-7',
  '중화1동 4-30 일대 모아타운': 'jungnang-junghwa-moatown',
  '신림5구역 (신림동 412 일대)': 'gwanak-sillim-5',
  '가리봉1구역 (가리봉동 115 일대)': 'guro-garibong-1',
  '하월곡1구역 (하월곡동 70-1 일대)': 'seongbuk-hawolgok-1',
  '미아동 791-2882 일대 (신통기획)': 'gangbuk-mia-791-2882',
  '번동 441-3 일대 (신통기획)': 'gangbuk-beon-441-3',
  '홍은15구역 (홍은동 8-400 일대)': 'seodaemun-hongeun-15',
  '산새마을구역 (신사동 237 일대)': 'eunpyeong-sinsa-237',
  '대림1구역 (대림동 855-1 일대)': 'yeongdeungpo-daerim-1',
  '면목동 86-3 일대 모아타운': 'jungnang-myeonmok-86-3-moatown',
  '망우본동 354-2 일대 모아타운': 'jungnang-mangu-354-2-moatown',
  '시흥3동 1005 일대 모아타운': 'geumcheon-siheung-1005-moatown',
  '공항동 55-327 일대 모아타운': 'gangseo-gonghang-55-327-moatown',
  '화곡1동 1087 일대 모아타운': 'gangseo-hwagok-1087-moatown',
  '목4동 724-1 일대 모아타운': 'yangcheon-mok-724-1-moatown',
  '송정동 97-3 일대 모아타운': 'seongdong-songjeong-97-3-moatown',
  '양재2동 374 일대 모아타운': 'seocho-yangjae-374-moatown',
  '자양1동 226-1 일대 모아타운': 'gwangjin-jayang-226-1-moatown',
  '성현동 1021 일대 모아타운 (봉천동)': 'gwanak-bongcheon-1021-moatown',
  '수유동 52-1 일대 모아타운': 'gangbuk-suyu-52-1-moatown',
  '전농9구역 (전농동 103-236 일대 공공재개발)': 'dongdaemun-jeonnong-9',
  '장위8구역 (장위동 76-25 일대 공공재개발)': 'seongbuk-jangwi-8',
  '장위9구역 (장위동 238-83 일대 공공재개발)': 'seongbuk-jangwi-9',
  '흑석2구역 (흑석동 99-3 일대 공공재개발)': 'dongjak-heukseok-2',
  '양평13구역 (양평동2가 33-20 일대 공공재개발)': 'yeongdeungpo-yangpyeong-13',
  '아현1구역 (아현동 699 일대 공공재개발)': 'mapo-ahyeon-1',
  '공덕7구역 (공덕동 115-97 일대 신통기획)': 'mapo-gongdeok-7',
  '신당10구역 (신당동 236-100 일대 신통기획)': 'jung-sindang-10',
  '방화2구역 (방화동 589-13 일대 재정비촉진·신통기획)': 'gangseo-banghwa-2',
  '상계5구역 (상계동 154-3 일대 재정비촉진·신통기획)': 'nowon-sanggye-5',
  '창신동 23·숭인동 56 일대 (종로 신통기획)': 'jongno-changsin-23',
  '마장동 382 일대 (성동 신통기획)': 'seongdong-majang-382',
  '쌍문동 724 일대 (도봉 신통기획)': 'dobong-ssangmun-724',
};

function stableShortHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).slice(0, 6);
}

export function buildZoneSlug(zone: Pick<RawSeoulZone, 'gu_name' | 'dong_name' | 'zone_name'>): string {
  const known = KNOWN_ZONE_SLUGS[zone.zone_name.trim()];
  if (known) return known;

  const guPart = GU_ROMANIZED[zone.gu_name.trim()] ?? 'seoul';
  const lotMatch = zone.zone_name.match(/(\d+(?:-\d+)?)/);
  const lotPart = lotMatch ? lotMatch[1] : '';
  const suffix = stableShortHash(`${zone.gu_name}:${zone.dong_name}:${zone.zone_name}`);
  return [guPart, lotPart, suffix].filter(Boolean).join('-').toLowerCase();
}

export function extractPrefillAddress(zone: Pick<RawSeoulZone, 'gu_name' | 'dong_name' | 'zone_name'>): string {
  const lotMatch = zone.zone_name.match(/([가-힣0-9]+동(?:[0-9]+가)?\s+\d+(?:-\d+)?)/);
  if (lotMatch) {
    return `서울특별시 ${zone.gu_name} ${lotMatch[1]}`;
  }
  return `서울특별시 ${zone.gu_name} ${zone.dong_name}`;
}

export function formatCutoffDate(date: string | null | undefined): string {
  if (!date || !date.trim()) {
    return MISSING_CUTOFF_LABEL;
  }
  return date.trim();
}

export function formatProjectLawLabel(law: string): string {
  switch (law) {
    case 'URBAN_REDEV':
      return '도시정비법 (신통기획·일반재개발)';
    case 'MOA_TOWN':
      return '소규모주택정비법 (모아타운·가로주택)';
    case 'PUBLIC_COMPLEX':
      return '공공주택특별법 (도심공공주택복합사업)';
    case 'PRIVATE_COMPLEX':
      return '도심복합개발법 (민간 도심복합개발)';
    case 'PROMOTION_DISTRICT':
      return '도시재정비촉진법 (재정비촉진지구·뉴타운)';
    case 'NON_REDEV':
      return '비정비사업 (지구단위계획·역세권활성화 등)';
    default:
      return law;
  }
}

export function formatStageLabel(stage: string, zoneName?: string | null): string {
  if (zoneName && zoneName.includes('상도15') && stage === 'PROJECT_APPROVED') {
    return '사업시행계획인가(공람) 단계 (신탁방식 · 관리처분인가 이전)';
  }
  switch (stage) {
    case 'PRE_CANDIDATE':
      return '사전 검토·초기 단계';
    case 'CANDIDATE':
      return '정비사업 선정 (권리산정기준일 적용)';
    case 'ZONE_DESIGNATED':
      return '정비구역·지구 지정 완료';
    case 'UNION_OR_TRUST':
      return '조합설립·사업시행자 지정 완료';
    case 'CONTRACTOR_SELECTED':
      return '시공사 선정 완료';
    case 'PROJECT_APPROVED':
      return '사업시행계획인가(공람) 단계';
    case 'MGMT_DISPOSAL':
      return '관리처분계획인가 단계';
    default:
      return stage;
  }
}

export function formatCutoffBasisLabel(basis: string | null | undefined): string {
  switch (basis) {
    case 'GU_RECOMMEND_RETRO':
      return '자치구 추천일 소급 적용 (2024년 이후 서울시 방침)';
    case 'BULK_20220128':
      return '서울시 일괄 권리산정기준일 (2022-01-28)';
    case 'PUBLIC_20210629':
      return '도심공공주택복합사업 우선공급기준일 (2021-06-29)';
    case 'INDIVIDUAL_NOTICE':
      return '구역 개별 고시 기준일';
    default:
      return '미지정 (추후 자치구 추천일 소급 고시 여부 확인 필요)';
  }
}

export function formatToheojeLabel(
  isToheoje: boolean,
  scope: string,
  until: string | null | undefined
): string {
  if (!isToheoje || scope === 'NONE') {
    return '미지정 (단, 서울 전역 지목 "도" 사도 필지는 별도 주의)';
  }
  const scopeText =
    scope === 'ROAD_ONLY'
      ? '지목 "도(도로)" 필지 한정 토지거래허가구역'
      : '구역 내 주거·대지 포함 전면 토지거래허가구역 (2년 실거주 의무 검토)';
  return until
    ? `${scopeText} (~${until})`
    : `${scopeText} · 만료일 최신 고시 확인 필요`;
}

export function filterVerifiedZones(rows: RawSeoulZone[]): VerifiedZone[] {
  const seen = new Set<string>();
  const verified: VerifiedZone[] = [];

  for (const row of rows) {
    // 절대 가드레일: AI_DRAFT 등 미검수 구역은 pSEO 및 sitemap에 절대 노출하지 않는다.
    if (row.verified_status !== 'VERIFIED') continue;
    const slug = buildZoneSlug(row);
    if (seen.has(slug)) continue;
    seen.add(slug);

    verified.push({
      ...row,
      slug,
      verified_status: 'VERIFIED',
      updated_at: row.updated_at ?? DEFAULT_VERIFIED_UPDATED_AT,
      prefill_address: extractPrefillAddress(row),
    });
  }

  return verified;
}

export function getSeedVerifiedZones(): VerifiedZone[] {
  return filterVerifiedZones(seedZonesRaw as RawSeoulZone[]);
}

export async function getVerifiedZones(): Promise<VerifiedZone[]> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return getSeedVerifiedZones();
  }

  try {
    const { data, error } = await admin
      .from('seoul_zones')
      .select(
        'zone_id, gu_code, gu_name, dong_name, zone_name, project_law, sub_type, current_stage, rights_cutoff_date, cutoff_basis_type, is_toheoje, toheoje_scope, toheoje_until, is_speculative_zone, est_total_units, est_owners_count, source_notice_no, verified_status, updated_at'
      )
      .eq('verified_status', 'VERIFIED')
      .neq('project_law', 'NON_REDEV')
      .order('gu_name', { ascending: true })
      .order('zone_name', { ascending: true });

    if (error || !data || data.length === 0) {
      return getSeedVerifiedZones();
    }

    return filterVerifiedZones(data as RawSeoulZone[]);
  } catch {
    return getSeedVerifiedZones();
  }
}

export async function getVerifiedZoneBySlug(slug: string): Promise<VerifiedZone | null> {
  const zones = await getVerifiedZones();
  return zones.find((z) => z.slug === slug) ?? null;
}

export function getNearbyZones(
  zones: VerifiedZone[],
  current: VerifiedZone,
  limit = 5
): VerifiedZone[] {
  const sameGu = zones.filter((z) => z.slug !== current.slug && z.gu_name === current.gu_name);
  const otherGu = zones.filter((z) => z.slug !== current.slug && z.gu_name !== current.gu_name);
  return [...sameGu, ...otherGu].slice(0, limit);
}

export function buildZoneTopRisks(zone: VerifiedZone): ZoneRiskPattern[] {
  const cutoffText = formatCutoffDate(zone.rights_cutoff_date);

  if (zone.project_law === 'PUBLIC_COMPLEX') {
    return [
      {
        ruleCode: 'R03',
        severity: 'RED',
        title: `도심공공주택복합사업 우선공급기준일(${cutoffText}) 이후 매매·승계 함정`,
        description:
          '도심복합사업은 일반 재개발과 달리 2021.06.29 우선공급기준일 이후 소유권이 이전된 매물은 원칙적으로 현금청산 대상입니다. 단, 무주택 1회 승계 등 예외 요건 충족 여부를 등기부 변동일과 매도인 보유이력으로 반드시 대조해야 합니다.',
        lawRef: '공공주택 특별법 제40조의10',
      },
      {
        ruleCode: 'R04',
        severity: 'RED',
        title: '필지 분할 및 지목 "도(도로)" 지분 쪼개기',
        description:
          '기준일 이후 토지를 분할하거나 사도(도로) 지분만 매입한 경우 우선공급권이 인정되지 않습니다. 등기부 표제부의 분할 이력과 토지이용계획 지목을 교차 확인해야 합니다.',
        lawRef: '공공주택 특별법 시행령 및 서울시 고시',
      },
      {
        ruleCode: 'R14',
        severity: 'ORANGE',
        title: '토지거래허가구역 실거주 요건 및 지구 경계 제척 확인',
        description:
          '지구 지정 구역 내 매수 시 토지거래허가(2년 실거주) 대상 여부와 지구 경계선 인접 필지의 편입 여부를 구청 주거정비과에 최종 확인해야 합니다.',
        lawRef: '부동산 거래신고 등에 관한 법률 제11조',
      },
    ];
  }

  if (zone.project_law === 'MOA_TOWN') {
    return [
      {
        ruleCode: 'R01',
        severity: 'RED',
        title: `모아타운 권리산정기준일(${cutoffText}) 이후 신축·착공 빌라`,
        description:
          '기준일 다음 날 이후 착공한 신축 다세대·빌라는 개별 분양권(입주권)이 나오지 않고 현금청산될 위험이 큽니다. 건축물대장 착공일과 사용승인일을 반드시 분리해 대조해야 합니다.',
        lawRef: '빈집 및 소규모주택 정비에 관한 특례법 제24조',
      },
      {
        ruleCode: 'R05',
        severity: 'ORANGE',
        title: '일반 재개발과 다른 모아타운 조합원 지위 양도 제한 시점',
        description:
          '투기과열지구 내 일반 재개발은 관리처분인가 이후 양도가 제한되지만, 소규모주택정비사업(모아타운)은 조합설립인가 이후부터 조합원 지위 양도가 제한될 수 있어 매수 단계 확인이 필수입니다.',
        lawRef: '빈집 및 소규모주택 정비에 관한 특례법 제24조 제2항',
      },
      {
        ruleCode: 'R04',
        severity: 'RED',
        title: '서울 모아타운 사도(지목: 도로) 토지거래허가구역 함정',
        description:
          '모아타운 관리지역은 지목이 "도(도로)"인 사도 필지가 토지거래허가구역으로 묶이는 경우가 많습니다. 도로 지분 매수나 분할 지분 여부를 등기부와 토지대장으로 확인해야 합니다.',
        lawRef: '서울시 모아타운 사도 토지거래허가구역 고시',
      },
    ];
  }

  if (zone.project_law === 'PRIVATE_COMPLEX') {
    return [
      {
        ruleCode: 'R01',
        severity: 'ORANGE',
        title: `권리산정기준일 ${cutoffText} · 추후 소급 고시 리스크`,
        description:
          '현재 확정 기준일이 미지정인 사전 검토 구역이라도 향후 자치구 추천일이나 정비사업 선정일로 권리산정기준일이 소급 지정될 수 있습니다. 신축·지분 쪼개기 매물은 각별히 주의해야 합니다.',
        lawRef: '도심 복합개발 지원에 관한 법률 및 서울시 고시 기준',
      },
      {
        ruleCode: 'R02',
        severity: 'RED',
        title: '2003.12.30 이후 다가구→다세대 전환 빌라 (전용 60㎡ 경계)',
        description:
          '서울 구축 빌라 밀집지에서는 2003년 12월 30일 이후 단독·다가구에서 다세대로 전환된 매물이 다수 존재합니다. 등기부·건축물대장 변동사항과 전용면적 60㎡ 기준을 반드시 대조해야 합니다.',
        lawRef: '서울특별시 도시 및 주거환경정비 조례 부칙(2003.12.30)',
      },
      {
        ruleCode: 'R08',
        severity: 'RED',
        title: '근린생활시설 불법 주거(근생빌라) 및 위반건축물 등재',
        description:
          '외관상 일반 빌라처럼 보여도 건축물대장 전유부 용도가 제1·2종 근린생활시설인 경우 주거용 입주권 자격에서 배제될 수 있으며 위반건축물 등재 시 대출이 제한됩니다.',
        lawRef: '서울시 도시정비조례 제36조 및 건축법 제79조',
      },
    ];
  }

  // 기본: URBAN_REDEV (신통기획 · 일반 재개발)
  const thirdRisk: ZoneRiskPattern =
    zone.current_stage === 'UNION_OR_TRUST' ||
    zone.current_stage === 'MGMT_DISPOSAL' ||
    zone.current_stage === 'PROJECT_APPROVED'
      ? {
          ruleCode: 'R06',
          severity: 'ORANGE',
          title: '매도인 다물권자(구역 내 다주택 보유) 및 세대원 합산 사각지대',
          description:
            '조합설립 또는 사업시행자(신탁사) 지정 이후 구역 내 다물권자(또는 동일 세대원)가 보유한 물건 중 일부만 매수하면 대표 1개 분양권으로 묶여 현금청산 위험이 발생합니다. 등기부만으로 확인 불가하므로 계약서 방어 특약이 필수입니다.',
          lawRef: '도시 및 주거환경정비법 제76조 제1항 제6호',
        }
      : {
          ruleCode: 'R14',
          severity: 'ORANGE',
          title: `토지거래허가구역(${zone.toheoje_until ? `~${zone.toheoje_until}` : '만료일 최신 고시 확인 필요'}) 2년 실거주 및 구역 경계 제척`,
          description:
            '신통기획·정비구역은 전면 토지거래허가구역으로 지정되어 갭투자(전세 승계 매수)가 제한되고 2년 실거주 의무가 적용됩니다. 또한 경계 인접 필지는 향후 구역 제척 가능성을 구청에 확인해야 합니다.',
          lawRef: '부동산 거래신고 등에 관한 법률 제11조',
        };

  return [
    {
      ruleCode: 'R01',
      severity: 'RED',
      title: `권리산정기준일(${cutoffText}) 이후 착공·지분 쪼개기`,
      description:
        zone.cutoff_basis_type === 'GU_RECOMMEND_RETRO'
          ? `이 구역은 자치구 추천일 소급(${cutoffText})이 적용된 구역입니다. 중개사가 과거 기준일로 안내하는 경우가 있어 건축물대장 착공일·등기부 소유권보존일을 기준일과 하루 단위로 대조해야 합니다.`
          : `기준일(${cutoffText}) 다음 날 이후 착공한 신축 다세대·필지 분할·단독→다세대 전환 물건은 개별 입주권이 제한될 수 있습니다.`,
      lawRef: '도시 및 주거환경정비법 제77조 · 서울시보 고시',
    },
    {
      ruleCode: 'R02',
      severity: 'RED',
      title: '2003.12.30 부칙 다가구→다세대 전환 및 근생빌라 점검',
      description:
        '구축 다세대라도 2003년 12월 30일 이후 전환 이력이 있거나 건축물대장 용도가 근린생활시설(근생)인 경우 현금청산 위험 신호가 발생합니다. 등기부 표제부와 건축물대장 변동사항을 교차 검증해야 합니다.',
      lawRef: '서울특별시 도시 및 주거환경정비 조례 제36조·부칙',
    },
    thirdRisk,
  ];
}

/**
 * 한국어 받침 유무에 따라 자연스러운 조사(은/는, 이/가)를 붙여 반환한다.
 * 구역명이 괄호로 끝나는 경우 괄호 안의 마지막 한글 음절을 기준으로 판단한다.
 */
export function withKoreanParticle(word: string, particlePair: '은/는' | '이/가'): string {
  const [withBatchim, withoutBatchim] = particlePair === '은/는' ? ['은', '는'] : ['이', '가'];
  const chars = Array.from(word.trim());
  const lastHangul = [...chars].reverse().find((ch) => /[가-힣]/.test(ch));
  if (!lastHangul) return `${word}${withBatchim}`;
  const hasBatchim = (lastHangul.charCodeAt(0) - 0xac00) % 28 !== 0;
  return `${word}${hasBatchim ? withBatchim : withoutBatchim}`;
}

export function buildZoneFaqs(zone: VerifiedZone): ZoneFaqItem[] {
  const cutoffText = formatCutoffDate(zone.rights_cutoff_date);
  const toheojeText = formatToheojeLabel(zone.is_toheoje, zone.toheoje_scope, zone.toheoje_until);

  return [
    {
      question: `${zone.zone_name}의 권리산정기준일은 언제인가요?`,
      answer: `${zone.zone_name}의 검수된 권리산정기준일은 ${cutoffText}입니다. 근거 유형은 '${formatCutoffBasisLabel(zone.cutoff_basis_type)}'이며${zone.source_notice_no ? ` (${zone.source_notice_no})` : ''}, 착공일·필지분할일·전환일이 기준일 이후라면 현금청산 위험을 정밀 확인해야 합니다.`,
    },
    {
      question: `${withKoreanParticle(zone.zone_name, '은/는')} 토지거래허가구역(토허제)이 적용되나요?`,
      answer: `${toheojeText} 상태입니다. 토지거래허가구역 내 주거용 빌라는 계약 전 관할 ${zone.gu_name}청의 토지거래허가 및 2년 실거주 요건 적용 여부를 반드시 확인한 뒤 가계약금을 송금해야 합니다.`,
    },
    {
      question: `건축물대장에 '위반건축물 없음'이라고 나오면 입주권에 문제가 없나요?`,
      answer: `아닙니다. 건축물대장만으로는 등기부등본 속 소유권 변동일, 필지 분할, 다가구→다세대 전환, 토지·건물 분리 취득, 신탁·압류, 말소된 임차권등기명령 이력 및 매도인 다물권자 여부를 확인할 수 없습니다. 등기부등본 PDF 1장으로 17대 교차 검사를 진행하고 구청 주거정비과에 최종 확인하는 것이 안전합니다.`,
    },
    {
      question: `${zone.zone_name} 빌라 가계약 전 꼭 확인해야 할 사각지대는 무엇인가요?`,
      answer: `공부(건축물대장·등기부)로 확인되지 않는 3대 사각지대인 ① 매도인(및 세대원)의 동일 구역 내 다물권 보유 여부, ② 매수인 본인의 투기과열지구 5년 이내 재당첨 제한 여부, ③ 실거주 의무 충족 여부를 확인하고 계약서에 매도인 확인 특약을 반드시 기재해야 합니다.`,
    },
  ];
}

export function buildZoneJsonLd(zone: VerifiedZone, baseUrl: string = SITE_BASE_URL) {
  const pageUrl = `${baseUrl}/zones/${zone.slug}`;
  const faqs = buildZoneFaqs(zone);

  const webPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${zone.zone_name} 권리산정기준일 · 토허제 · 현금청산 확인`,
    url: pageUrl,
    dateModified: zone.updated_at,
    inLanguage: 'ko-KR',
    publisher: {
      '@type': 'Organization',
      name: '물딱지검사기 서울정비사업 리서치팀',
      url: baseUrl,
    },
    about: {
      '@type': 'Place',
      name: `서울특별시 ${zone.gu_name} ${zone.dong_name} ${zone.zone_name}`,
    },
  };

  const faqPage = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return { webPage, faqPage };
}
