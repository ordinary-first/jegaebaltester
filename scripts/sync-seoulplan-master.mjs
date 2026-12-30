#!/usr/bin/env node
/**
 * Layer 1 서울플랜+ 마스터 & 공간 경계 폴리곤 Bulk Sync 스크립트
 *
 * 데이터 원천 (2026.12 팩트체크 기준):
 *   1) OA-22712: 서울시 도시계획사업 현황(서울플랜+) 공간정보 SHP (.zip, EPSG:5174 → WGS84 EPSG:4326)
 *   2) OA-23112(vnBsnsNmtn), OA-23113(vnBsnsSmalNmtn), OA-23114(vnBsnsRrgnPrmt), OA-23115(vnBsnsSttAr)
 *      — SEOUL_OPEN_DATA_API_KEY 설정 시 법정동·공급세대수·정보몽땅 URL 메타데이터 추가 결합
 *
 * 설계 불변 원칙:
 *   - 기존 VERIFIED 구역의 Layer 2 판정 컬럼(rights_cutoff_date, base_date_compare_target,
 *     has_construction_start_exception, is_toheoje, source_notice_no 등)은 절대 덮어쓰지 않는다.
 *   - 신규 공간 구역은 verified_status='MASTER_SYNCED'로 적재되어 PostGIS 매칭에는 즉시 활용되되
 *     pSEO(/zones, /sitemap.xml)에는 노출되지 않는다.
 *
 * 사용법:
 *   node scripts/sync-seoulplan-master.mjs [--zip=/path/to/oa22712.zip] [--dry-run]
 */

import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import AdmZip from 'adm-zip';
import shapefile from 'shapefile';
import proj4 from 'proj4';

// 서울플랜+ OA-22712 공식 좌표계: EPSG:5174 (Korean 1985 Modified Central Belt, Bessel 1841)
const EPSG_5174 =
  '+proj=tmerc +lat_0=38 +lon_0=127.0028902777778 +k=1 +x_0=200000 +y_0=500000 +ellps=bessel +units=m +no_defs +towgs84=-115.80,474.99,674.11,1.16,-2.31,-1.63,6.43';

const GU_CODE_TO_NAME = {
  '11110': '종로구',
  '11140': '중구',
  '11170': '용산구',
  '11200': '성동구',
  '11215': '광진구',
  '11230': '동대문구',
  '11260': '중랑구',
  '11290': '성북구',
  '11305': '강북구',
  '11320': '도봉구',
  '11350': '노원구',
  '11380': '은평구',
  '11410': '서대문구',
  '11440': '마포구',
  '11470': '양천구',
  '11500': '강서구',
  '11530': '구로구',
  '11545': '금천구',
  '11560': '영등포구',
  '11590': '동작구',
  '11620': '관악구',
  '11650': '서초구',
  '11680': '강남구',
  '11710': '송파구',
  '11740': '강동구',
};

const SEOULPLAN_API_SERVICES = [
  { dataset: 'OA-23112', service: 'vnBsnsNmtn' },
  { dataset: 'OA-23113', service: 'vnBsnsSmalNmtn' },
  { dataset: 'OA-23114', service: 'vnBsnsRrgnPrmt' },
  { dataset: 'OA-23115', service: 'vnBsnsSttAr' },
];

/**
 * 공식 서울플랜+코드정의표(대민용) SCLAS_CL → 법률 엔진·세부유형 매핑
 */
export function mapSclasToLawMeta(sclas) {
  switch ((sclas || '').trim().toUpperCase()) {
    case 'BZ101':
      return { projectLaw: 'URBAN_REDEV', subType: 'SHINTONG', isRetention: false, dataset: 'OA-23112' };
    case 'BZ102':
      return { projectLaw: 'URBAN_REDEV', subType: 'URBAN_COMMERCIAL', isRetention: false, dataset: 'OA-23112' };
    case 'BZ103':
      return { projectLaw: 'URBAN_REDEV', subType: 'GENERAL', isRetention: false, dataset: 'OA-23112' };
    case 'BZ104':
      return { projectLaw: 'URBAN_REDEV', subType: 'RECON_DETACHED', isRetention: false, dataset: 'OA-23112' };
    case 'BZ105':
      return { projectLaw: 'URBAN_REDEV', subType: 'RECON_APT', isRetention: false, dataset: 'OA-23112' };
    case 'BZ107':
    case 'BZ108':
      return { projectLaw: 'URBAN_REDEV', subType: 'RESIDENTIAL_ENV', isRetention: false, dataset: 'OA-23112' };
    case 'BZ201':
      return { projectLaw: 'MOA_TOWN', subType: 'MOA_TOWN', isRetention: false, dataset: 'OA-23113' };
    case 'BZ202':
      return { projectLaw: 'MOA_TOWN', subType: 'GARO', isRetention: false, dataset: 'OA-23113' };
    case 'BZ203':
      return { projectLaw: 'MOA_TOWN', subType: 'JAYUL', isRetention: false, dataset: 'OA-23113' };
    case 'BZ204':
      return { projectLaw: 'MOA_TOWN', subType: 'SMALL_RECON', isRetention: false, dataset: 'OA-23113' };
    case 'BZ205':
      return { projectLaw: 'MOA_TOWN', subType: 'SMALL_REDEV', isRetention: false, dataset: 'OA-23113' };
    case 'BZ301':
      return { projectLaw: 'URBAN_REDEV', subType: 'STATION_LONG_TERM', isRetention: false, dataset: 'OA-23115' };
    case 'BZ302':
      return { projectLaw: 'NON_REDEV', subType: 'STATION_ACTIVATION', isRetention: false, dataset: 'OA-23115' };
    case 'BZ303':
      return { projectLaw: 'NON_REDEV', subType: 'YOUTH_HOUSING', isRetention: false, dataset: 'OA-23115' };
    case 'BZ306':
      return { projectLaw: 'NON_REDEV', subType: 'MIRINAEJIP', isRetention: false, dataset: 'OA-23115' };
    case 'BZ401':
      return { projectLaw: 'PROMOTION_DISTRICT', subType: 'PROMO_DISTRICT_OUTER', isRetention: false, dataset: 'OA-23114' };
    case 'BZ402':
      return { projectLaw: 'PROMOTION_DISTRICT', subType: 'PROMO_ZONE', isRetention: false, dataset: 'OA-23114' };
    case 'BZ403':
      return { projectLaw: 'PROMOTION_DISTRICT', subType: 'RETENTION_REDEV', isRetention: true, dataset: 'OA-23114' };
    case 'BZ404':
      return { projectLaw: 'PROMOTION_DISTRICT', subType: 'RETENTION_MGMT', isRetention: true, dataset: 'OA-23114' };
    case 'BZ501':
      return { projectLaw: 'NON_REDEV', subType: 'PUBLIC_HOUSING_DISTRICT', isRetention: false, dataset: 'OA-22712' };
    case 'BZ502':
      return { projectLaw: 'PUBLIC_COMPLEX', subType: 'PUBLIC_COMPLEX', isRetention: false, dataset: 'OA-22712' };
    case 'BZ601':
      return { projectLaw: 'NON_REDEV', subType: 'URBAN_DEV', isRetention: false, dataset: 'OA-22712' };
    case 'BZ602':
      return { projectLaw: 'NON_REDEV', subType: 'REMODELING', isRetention: false, dataset: 'OA-22712' };
    case 'BZ603':
      return { projectLaw: 'NON_REDEV', subType: 'MARKET_REDEV', isRetention: false, dataset: 'OA-22712' };
    case 'BZ604':
      return { projectLaw: 'NON_REDEV', subType: 'URBAN_REGEN_AREA', isRetention: false, dataset: 'OA-22712' };
    case 'BZ606':
      return { projectLaw: 'NON_REDEV', subType: 'PRE_NEGOTIATION', isRetention: false, dataset: 'OA-22712' };
    default:
      return { projectLaw: 'NON_REDEV', subType: 'OTHER', isRetention: false, dataset: 'OA-22712' };
  }
}

const COMPLETED_PROPEL_CODES = new Set([
  'PP0211', 'PP0308', 'PP0505', 'PP0605', 'PP0706', 'PP0810',
  'PP0911', 'PP0912', 'PP1113', 'PP1207', 'PP1208', 'PP1306',
  'PP1407', 'PP1507', 'PP1604', 'PP1810', 'PP1901', 'PP1902',
  'PP2007', 'PP2210',
]);

const CANCELLED_PROPEL_CODES = new Set(['PP1209']);

/**
 * 공식 서울플랜+코드정의표 PROPEL_CD → current_stage 및 lifecycle 매핑
 */
export function mapPropelCodeToStage(propelCode) {
  const code = (propelCode || '').trim().toUpperCase();
  const lifecycle = COMPLETED_PROPEL_CODES.has(code)
    ? 'COMPLETED'
    : CANCELLED_PROPEL_CODES.has(code)
      ? 'CANCELLED'
      : 'ACTIVE';

  if (['PP0209', 'PP0210', 'PP0211', 'PP1111', 'PP1112', 'PP1113', 'PP1505', 'PP1506', 'PP1507'].includes(code)) {
    return { currentStage: 'MGMT_DISPOSAL', lifecycle };
  }
  if (
    [
      'PP0208', 'PP0305', 'PP0306', 'PP0307', 'PP0308', 'PP0503', 'PP0504', 'PP0505',
      'PP0603', 'PP0604', 'PP0605', 'PP0704', 'PP0705', 'PP0706', 'PP0808', 'PP0809',
      'PP0810', 'PP0908', 'PP0909', 'PP0910', 'PP1110', 'PP1205', 'PP1206', 'PP1207',
      'PP1208', 'PP1305', 'PP1404', 'PP1405', 'PP1406', 'PP1504', 'PP1808', 'PP1809',
      'PP2005', 'PP2006', 'PP2208', 'PP2209',
    ].includes(code)
  ) {
    return { currentStage: 'PROJECT_APPROVED', lifecycle };
  }
  if (
    [
      'PP0206', 'PP0207', 'PP0501', 'PP0502', 'PP0601', 'PP0602', 'PP0702', 'PP0703',
      'PP0807', 'PP0907', 'PP1108', 'PP1109', 'PP1204', 'PP1401', 'PP1402', 'PP1403',
      'PP1503', 'PP1807',
    ].includes(code)
  ) {
    return { currentStage: 'UNION_OR_TRUST', lifecycle };
  }
  if (
    [
      'PP0103', 'PP0204', 'PP0205', 'PP0304', 'PP0403', 'PP0406', 'PP0500', 'PP0701',
      'PP0806', 'PP0906', 'PP1001', 'PP1002', 'PP1105', 'PP1107', 'PP1203', 'PP1304',
      'PP1502', 'PP1806', 'PP2004', 'PP2101', 'PP2102', 'PP2207',
    ].includes(code)
  ) {
    return { currentStage: 'ZONE_DESIGNATED', lifecycle };
  }
  if (
    [
      'PP0101', 'PP0102', 'PP0201', 'PP0202', 'PP0203', 'PP0301', 'PP0302', 'PP0303',
      'PP0402', 'PP0404', 'PP0405', 'PP0801', 'PP0803', 'PP0804', 'PP0805', 'PP0901',
      'PP0903', 'PP0904', 'PP0905', 'PP1101', 'PP1102', 'PP1103', 'PP1104', 'PP1201',
      'PP1202', 'PP1301', 'PP1302', 'PP1303', 'PP1501', 'PP1601', 'PP1602', 'PP1801',
      'PP1803', 'PP1804', 'PP1805', 'PP2001', 'PP2002', 'PP2003', 'PP2201', 'PP2204',
      'PP2205', 'PP2206',
    ].includes(code)
  ) {
    return { currentStage: 'CANDIDATE', lifecycle };
  }
  return { currentStage: 'PRE_CANDIDATE', lifecycle };
}

function normalizeName(str) {
  return (str || '')
    .replace(/^舊/u, '')
    .replace(/\(.*?\)/g, ' ')
    .replace(/일대|일원|번지|구역|재개발|재건축|모아타운|신통기획|공공재개발|가로주택정비사업|도심공공주택복합사업|관리지역|시범구역/g, '')
    .replace(/[\s·\-_,./]+/g, '')
    .toLowerCase();
}

function extractDongFromName(name, fallbackGuName) {
  const m = (name || '').match(/([가-힣0-9]+동(?:[0-9]+가)?|[가-힣]+가)/);
  if (m) return m[1].replace(/[0-9]+동$/, '동');
  return fallbackGuName || '미상';
}

function ringToWkt(ring) {
  const pts = ring.map(([x, y]) => {
    const [lon, lat] = proj4(EPSG_5174, 'EPSG:4326', [x, y]);
    return `${lon.toFixed(7)} ${lat.toFixed(7)}`;
  });
  if (pts.length > 0 && pts[0] !== pts[pts.length - 1]) {
    pts.push(pts[0]);
  }
  return `(${pts.join(',')})`;
}

function geometryToMultiPolygonWkt(geom) {
  if (!geom || !geom.coordinates) return null;
  if (geom.type === 'Polygon') {
    const rings = geom.coordinates.filter((r) => r && r.length >= 4).map(ringToWkt);
    if (rings.length === 0) return null;
    return `MULTIPOLYGON((${rings.join(',')}))`;
  }
  if (geom.type === 'MultiPolygon') {
    const polys = geom.coordinates
      .map((poly) => {
        const rings = poly.filter((r) => r && r.length >= 4).map(ringToWkt);
        return rings.length > 0 ? `(${rings.join(',')})` : null;
      })
      .filter(Boolean);
    if (polys.length === 0) return null;
    return `MULTIPOLYGON(${polys.join(',')})`;
  }
  return null;
}

/**
 * 기존 VERIFIED 구역과 OA-22712 폴리곤 간 고정밀 매칭 점수 계산
 */
function scoreVerifiedMatch(verifiedZone, shpRow) {
  if (verifiedZone.gu_code !== shpRow.guCode) return 0;
  if (shpRow.subType === 'PROMO_DISTRICT_OUTER' || shpRow.subType === 'URBAN_REGEN_AREA') return 0;
  if (shpRow.lifecycle === 'COMPLETED' || shpRow.lifecycle === 'CANCELLED') return 0;

  // 법률군 호환성 검증 (오매칭 절대 차단)
  const vLaw = verifiedZone.project_law;
  const sLaw = shpRow.projectLaw;
  const compatible =
    (vLaw === 'PUBLIC_COMPLEX' && sLaw === 'PUBLIC_COMPLEX') ||
    (vLaw === 'MOA_TOWN' && sLaw === 'MOA_TOWN') ||
    (vLaw === 'URBAN_REDEV' && (sLaw === 'URBAN_REDEV' || sLaw === 'PROMOTION_DISTRICT')) ||
    (vLaw === 'PROMOTION_DISTRICT' && (sLaw === 'PROMOTION_DISTRICT' || sLaw === 'URBAN_REDEV')) ||
    (vLaw === 'PRIVATE_COMPLEX' && (sLaw === 'URBAN_REDEV' || sLaw === 'PROMOTION_DISTRICT' || sLaw === 'PRIVATE_COMPLEX'));
  if (!compatible) return 0;

  const vRaw = verifiedZone.zone_name;
  const sRaw = shpRow.dgmNm.replace(/^舊/u, '');
  let score = 0;

  // 1) "상도15구역" ↔ "상도15", "신길16-2구역" ↔ "신길16-2", "신길15구역" ↔ "舊신길15구역"
  const vDistrictMatch = vRaw.match(/^([가-힣]+\d+(?:-\d+)?(?:[A-Za-z])?)(?:구역|동A구역)?/);
  const sDistrictMatch = sRaw.match(/^([가-힣]+\d+(?:-\d+)?(?:[A-Za-z])?)/);
  if (vDistrictMatch && sDistrictMatch) {
    const vDist = vDistrictMatch[1].replace(/동$/, '');
    const sDist = sDistrictMatch[1].replace(/동$/, '');
    if (vDist === sDist) score += 120;
  }

  // 2) 대표 지번 일치 (예: "113-5", "314-14", "90-31", "791-2882", "55-327", "86-3")
  const vLots = vRaw.match(/\d{2,4}-\d{1,4}/g) || [];
  const sLots = sRaw.match(/\d{2,4}-\d{1,4}/g) || [];
  for (const lot of vLots) {
    if (sLots.includes(lot)) score += 140;
  }

  // 3) 동명 + 대표 본번 일치 (예: "창신동 23", "마장동 382", "청량리동 19", "쌍문동 724", "화곡1동 1087")
  const vDongLot = vRaw.match(/([가-힣]+)(?:\d+)?동(?:[0-9]+가)?\s+(\d{2,4})(?:\s|일대|번지|$)/);
  const sDongLot = sRaw.match(/([가-힣]+)(?:\d+)?동(?:[0-9]+가)?\s*(\d{2,4})(?:\s|일대|번지|$)/);
  if (vDongLot && sDongLot && vDongLot[1] === sDongLot[1] && vDongLot[2] === sDongLot[2]) {
    score += 110;
  }

  // 4) 핵심 한글명 완전/포함 일치 (예: "서계통합" ↔ "서계동", "산새마을" ↔ "산새마을", "독산시흥" ↔ "시흥1동 871")
  const vNorm = normalizeName(vRaw);
  const sNorm = normalizeName(sRaw);
  if (vNorm && sNorm) {
    if (vNorm === sNorm) score += 130;
    else if (sNorm.length >= 3 && (vNorm.includes(sNorm) || sNorm.includes(vNorm))) score += 65;
  }

  // 5) 모아타운(BZ201)은 개별 가로주택(BZ202)보다 본 관리지역 폴리곤을 강하게 우선
  if (vLaw === 'MOA_TOWN' && shpRow.sclas === 'BZ201' && score > 0) score += 60;
  if (vLaw === 'PROMOTION_DISTRICT' && shpRow.sclas === 'BZ402' && score > 0) score += 20;
  if (vLaw === 'URBAN_REDEV' && ['BZ101', 'BZ103'].includes(shpRow.sclas) && score > 0) score += 15;

  return score;
}

async function downloadLatestOa22712Zip() {
  const viewUrl = 'https://data.seoul.go.kr/dataList/OA-22712/F/1/datasetView.do';
  const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; MulttakjiLayer1Sync/1.0)' };
  const htmlRes = await fetch(viewUrl, { headers });
  if (!htmlRes.ok) {
    throw new Error(`OA-22712 메타페이지 조회 실패: HTTP ${htmlRes.status}`);
  }
  const html = await htmlRes.text();
  const seqMatch = html.match(/532_UQ120[^"'<>]*\.zip["'][^>]*onclick=["']javascript:downloadFile\('(\d+)'\)/i)
    || html.match(/onclick=["']javascript:downloadFile\('(\d+)'\)/i);
  const seq = seqMatch?.[1] || '5';
  const fileMatch = html.match(/([\w가-힣()+_-]+\.zip)/i);
  const fileLabel = fileMatch?.[1] || `OA-22712_seq${seq}.zip`;

  const body = new URLSearchParams({ infId: 'OA-22712', seqNo: '', seq, infSeq: '1' });
  const zipRes = await fetch('https://datafile.seoul.go.kr/bigfile/iot/inf/nio_download.do?&useCache=false', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!zipRes.ok) {
    throw new Error(`OA-22712 ZIP 다운로드 실패: HTTP ${zipRes.status}`);
  }
  const buf = Buffer.from(await zipRes.arrayBuffer());
  const dateTag = fileLabel.match(/(20\d{4})/)?.[1] || new Date().toISOString().slice(0, 7).replace('-', '');
  return { buffer: buf, boundarySource: `OA-22712_${dateTag}`, fileLabel };
}

/**
 * 선택적 OA-23112~23115 Open API 메타데이터(법정동·공급세대수·정보몽땅 URL) 수집
 */
async function fetchSeoulPlanApiMetaMap(apiKey) {
  const map = new Map();
  if (!apiKey) return map;

  for (const { dataset, service } of SEOULPLAN_API_SERVICES) {
    let start = 1;
    const pageSize = 1000;
    while (start <= 5000) {
      const end = start + pageSize - 1;
      const url = `http://openapi.seoul.go.kr:8088/${encodeURIComponent(apiKey)}/json/${service}/${start}/${end}/`;
      try {
        const res = await fetch(url);
        if (!res.ok) break;
        const json = await res.json();
        const block = json?.[service];
        const rows = block?.row;
        if (!Array.isArray(rows) || rows.length === 0) break;

        for (const r of rows) {
          const guCode = String(r.SITE_CODE || '').trim();
          const sclas = String(r.CLASSIFY_L || '').trim();
          const normName = normalizeName(r.BSNS_NAME);
          if (!guCode || !normName) continue;
          const dongMatch = String(r.BSNS_ADDR || '').match(/([가-힣0-9]+동(?:[0-9]+가)?|[가-힣]+가)/);
          const units = Number(r.SUPLY_HSHLD);
          map.set(`${guCode}:${sclas}:${normName}`, {
            dataset,
            dongName: dongMatch ? dongMatch[1] : null,
            estTotalUnits: Number.isFinite(units) && units > 0 ? Math.round(units) : null,
            cleanupUrl: r.CLEANUP_BSNS_URL ? String(r.CLEANUP_BSNS_URL).trim() : null,
          });
        }

        const total = Number(block?.list_total_count || 0);
        if (end >= total) break;
        start += pageSize;
      } catch (err) {
        console.warn(`[Layer 1] ${dataset}(${service}) API 조회 경고:`, err?.message);
        break;
      }
    }
  }
  return map;
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  let okCount = 0;
  let errCount = 0;
  const errors = [];

  async function next() {
    while (idx < items.length) {
      const current = items[idx++];
      try {
        await worker(current);
        okCount++;
      } catch (err) {
        errCount++;
        if (errors.length < 10) {
          errors.push(`${current.externalSourceKey}: ${err?.message || String(err)}`);
        }
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
  return { okCount, errCount, errors };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const zipArg = args.find((a) => a.startsWith('--zip='))?.slice(6);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!dryRun && (!supabaseUrl || !serviceKey)) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL 및 SUPABASE_SERVICE_ROLE_KEY 환경변수가 필요합니다.');
  }

  // 1. OA-22712 ZIP 로드 (로컬 인자 또는 실시간 다운로드)
  let zipBuf;
  let boundarySource;
  if (zipArg) {
    zipBuf = fs.readFileSync(zipArg);
    boundarySource = 'OA-22712_202609';
    console.log(`[Layer 1] 로컬 SHP ZIP 로드: ${zipArg} (${zipBuf.length} bytes)`);
  } else {
    const dl = await downloadLatestOa22712Zip();
    zipBuf = dl.buffer;
    boundarySource = dl.boundarySource;
    console.log(`[Layer 1] OA-22712 최신 SHP 다운로드 완료: ${dl.fileLabel} (${zipBuf.length} bytes)`);
  }

  // 2. 선택적 OA-23112~23115 Open API 메타 결합
  const seoulApiKey = process.env.SEOUL_OPEN_DATA_API_KEY || '';
  const apiMetaMap = await fetchSeoulPlanApiMetaMap(seoulApiKey);
  console.log(`[Layer 1] OA-23112~23115 메타 보강 레코드: ${apiMetaMap.size}건`);

  // 3. SHP/DBF 파싱 및 EPSG:5174 → WGS84 변환
  const zip = new AdmZip(zipBuf);
  const shpEntry = zip.getEntries().find((e) => e.entryName.toLowerCase().endsWith('.shp'));
  const dbfEntry = zip.getEntries().find((e) => e.entryName.toLowerCase().endsWith('.dbf'));
  if (!shpEntry || !dbfEntry) {
    throw new Error('OA-22712 ZIP 내부에서 .shp/.dbf 파일을 찾을 수 없습니다.');
  }

  const src = await shapefile.open(shpEntry.getData(), dbfEntry.getData(), { encoding: 'euc-kr' });
  const parsedRows = [];
  const seenKeys = new Set();

  while (true) {
    const res = await src.read();
    if (res.done) break;
    const p = res.value?.properties || {};
    const guCode = String(p.SIGNGU_SE || '').trim();
    const guName = GU_CODE_TO_NAME[guCode];
    const dgmNm = String(p.DGM_NM || '').trim();
    const presentSn = String(p.PRESENT_SN || '').trim();
    if (!guName || !dgmNm || !presentSn) continue;

    const sclas = String(p.SCLAS_CL || '').trim();
    const propel = String(p.PROPEL_CD || '').trim();
    const lawMeta = mapSclasToLawMeta(sclas);
    const stageMeta = mapPropelCodeToStage(propel);
    const wkt = geometryToMultiPolygonWkt(res.value.geometry);
    if (!wkt) continue;

    const externalSourceKey = `SEOULPLAN:${presentSn}`;
    if (seenKeys.has(externalSourceKey)) continue;
    seenKeys.add(externalSourceKey);

    const apiMeta = apiMetaMap.get(`${guCode}:${sclas}:${normalizeName(dgmNm)}`);
    const dongName = apiMeta?.dongName || extractDongFromName(dgmNm, guName);

    parsedRows.push({
      externalSourceKey,
      externalSourceDataset: apiMeta?.dataset || lawMeta.dataset,
      guCode,
      guName,
      dongName,
      dgmNm,
      zoneName: dgmNm.slice(0, 120),
      projectLaw: lawMeta.projectLaw,
      subType: lawMeta.subType,
      isRetention: lawMeta.isRetention,
      sclas,
      propel,
      currentStage: stageMeta.currentStage,
      lifecycle: stageMeta.lifecycle,
      estTotalUnits: apiMeta?.estTotalUnits ?? null,
      cleanupUrl: apiMeta?.cleanupUrl ?? null,
      boundarySource,
      wkt,
    });
  }

  console.log(`[Layer 1] 유효 서울 폴리곤 파싱 완료: ${parsedRows.length}건`);

  const supabase =
    supabaseUrl && serviceKey
      ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
      : null;

  // 4. 기존 VERIFIED 구역 조회 및 1:1 고정밀 폴리곤 매칭 (Layer 2 보존)
  let verifiedZones = [];
  if (supabase) {
    const { data, error } = await supabase
      .from('seoul_zones')
      .select('zone_id, gu_code, gu_name, dong_name, zone_name, project_law, sub_type, external_source_key')
      .eq('verified_status', 'VERIFIED');
    if (error) throw new Error(`기존 VERIFIED 구역 조회 실패: ${error.message}`);
    verifiedZones = data || [];
  }

  const matchedVerifiedByShpKey = new Map();
  const claimedVerifiedIds = new Set();

  // 이미 external_source_key가 연결된 구역 우선 매칭
  for (const vz of verifiedZones) {
    if (vz.external_source_key) {
      const exactRow = parsedRows.find((r) => r.externalSourceKey === vz.external_source_key);
      if (exactRow) {
        matchedVerifiedByShpKey.set(exactRow.externalSourceKey, vz);
        claimedVerifiedIds.add(vz.zone_id);
      }
    }
  }

  // 나머지 VERIFIED 구역은 최고 점수(>= 90) 1:1 매칭
  const candidatePairs = [];
  for (const vz of verifiedZones) {
    if (claimedVerifiedIds.has(vz.zone_id)) continue;
    for (const row of parsedRows) {
      if (matchedVerifiedByShpKey.has(row.externalSourceKey)) continue;
      const score = scoreVerifiedMatch(vz, row);
      if (score >= 90) {
        candidatePairs.push({ vz, row, score });
      }
    }
  }
  candidatePairs.sort((a, b) => b.score - a.score);
  for (const pair of candidatePairs) {
    if (claimedVerifiedIds.has(pair.vz.zone_id)) continue;
    if (matchedVerifiedByShpKey.has(pair.row.externalSourceKey)) continue;
    matchedVerifiedByShpKey.set(pair.row.externalSourceKey, pair.vz);
    claimedVerifiedIds.add(pair.vz.zone_id);
  }

  console.log(
    `[Layer 1] 기존 VERIFIED ${verifiedZones.length}곳 중 폴리곤 자동 결합: ${claimedVerifiedIds.size}곳`
  );

  if (dryRun) {
    for (const [key, vz] of matchedVerifiedByShpKey.entries()) {
      const row = parsedRows.find((r) => r.externalSourceKey === key);
      console.log(`  MATCH: ${vz.zone_name}  <==>  ${row.sclas}:${row.dgmNm} (${row.propel})`);
    }
    const unmatched = verifiedZones.filter((v) => !claimedVerifiedIds.has(v.zone_id));
    console.log(`  UNMATCHED VERIFIED (${unmatched.length}):`, unmatched.map((u) => u.zone_name));
    return;
  }

  // 5. PostGIS RPC 병렬 배치 Upsert
  const result = await runPool(parsedRows, 15, async (row) => {
    const matchedVerified = matchedVerifiedByShpKey.get(row.externalSourceKey);
    const { error } = await supabase.rpc('upsert_seoul_zone_layer1', {
      p_external_source_key: row.externalSourceKey,
      p_external_source_dataset: row.externalSourceDataset,
      p_gu_code: row.guCode,
      p_gu_name: row.guName,
      p_dong_name: row.dongName,
      p_zone_name: row.zoneName,
      p_project_law: row.projectLaw,
      p_sub_type: row.subType,
      p_current_stage: row.currentStage,
      p_source_sclas_code: row.sclas,
      p_source_propel_code: row.propel,
      p_zone_lifecycle_status: row.lifecycle,
      p_is_retention_zone: row.isRetention,
      p_est_total_units: row.estTotalUnits,
      p_cleanup_url: row.cleanupUrl,
      p_boundary_source: row.boundarySource,
      p_wkt: row.wkt,
      p_existing_zone_id: matchedVerified?.zone_id ?? null,
    });
    if (error) {
      throw new Error(error.message);
    }
  });

  console.log(
    `[Layer 1] PostGIS Bulk Sync 완료: 성공 ${result.okCount}건 / 실패 ${result.errCount}건 (VERIFIED 결합 ${claimedVerifiedIds.size}/${verifiedZones.length})`
  );
  if (result.errors.length > 0) {
    console.error('[Layer 1] 일부 오류 샘플:', result.errors);
  }

  // 6. admin_sync_logs 실행 기록 적재
  await supabase.from('admin_sync_logs').insert({
    job_type: 'LAYER1_MASTER_SYNC',
    target_ref: boundarySource,
    diff_summary: `서울플랜+ 공간 폴리곤 ${result.okCount}건 동기화 완료 (실패 ${result.errCount}건, 기존 VERIFIED ${claimedVerifiedIds.size}/${verifiedZones.length}곳 폴리곤 결합)`,
    ai_impact_level: result.errCount > 0 ? 'ACTION_REQUIRED' : 'NO_IMPACT',
    status: result.errCount > 0 ? 'OPEN' : 'APPROVED',
    raw_source_url: 'https://data.seoul.go.kr/dataList/OA-22712/F/1/datasetView.do',
  });

  if (result.errCount > parsedRows.length * 0.05) {
    throw new Error(`실패율이 5%를 초과했습니다 (${result.errCount}/${parsedRows.length})`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('[Layer 1] 치명적 오류:', err);
    process.exit(1);
  });
}
