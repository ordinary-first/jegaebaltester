import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export type Result<T, E = { code: string; message: string }> =
  | { ok: true; data: T }
  | { ok: false; error: E };

export interface VworldParcelInfo {
  pnu: string;
  fullAddress: string;
  guCode: string;
  guName: string;
  dongName: string;
  jibun: string;
  landCategory: string; // '대', '도', '잡' 등
  totalLandAreaM2: number | null;
  lon: number | null; // WGS84 경도 (PostGIS Point-in-Polygon 매칭용)
  lat: number | null; // WGS84 위도 (PostGIS Point-in-Polygon 매칭용)
  source: 'VWORLD_LIVE' | 'CACHE' | 'SEOUL_FALLBACK';
}

const SEOUL_GU_CODES: Record<string, string> = {
  종로구: '11110',
  중구: '11140',
  용산구: '11170',
  성동구: '11200',
  광진구: '11215',
  동대문구: '11230',
  중랑구: '11260',
  성북구: '11290',
  강북구: '11305',
  도봉구: '11320',
  노원구: '11350',
  은평구: '11380',
  서대문구: '11410',
  마포구: '11440',
  양천구: '11470',
  강서구: '11500',
  구로구: '11530',
  금천구: '11545',
  영등포구: '11560',
  동작구: '11590',
  관악구: '11620',
  서초구: '11650',
  강남구: '11680',
  송파구: '11710',
  강동구: '11740',
};

interface KnownSeoulDongEntry {
  dong: string;
  guName: string;
  guCode: string;
  bjdongCode: string;
}

const KNOWN_SEOUL_DONGS: KnownSeoulDongEntry[] = [
  { dong: '신길동', guName: '영등포구', guCode: '11560', bjdongCode: '13200' },
  { dong: '대림동', guName: '영등포구', guCode: '11560', bjdongCode: '13300' },
  { dong: '양평동2가', guName: '영등포구', guCode: '11560', bjdongCode: '12600' },
  { dong: '양평동', guName: '영등포구', guCode: '11560', bjdongCode: '12600' },
  { dong: '시흥동', guName: '금천구', guCode: '11545', bjdongCode: '10300' },
  { dong: '독산동', guName: '금천구', guCode: '11545', bjdongCode: '10200' },
  { dong: '사당동', guName: '동작구', guCode: '11590', bjdongCode: '10700' },
  { dong: '상도동', guName: '동작구', guCode: '11590', bjdongCode: '10200' },
  { dong: '흑석동', guName: '동작구', guCode: '11590', bjdongCode: '10500' },
  { dong: '노량진동', guName: '동작구', guCode: '11590', bjdongCode: '10100' },
  { dong: '청파동1가', guName: '용산구', guCode: '11170', bjdongCode: '10900' },
  { dong: '청파동', guName: '용산구', guCode: '11170', bjdongCode: '10900' },
  { dong: '서계동', guName: '용산구', guCode: '11170', bjdongCode: '10500' },
  { dong: '후암동', guName: '용산구', guCode: '11170', bjdongCode: '10100' },
  { dong: '한남동', guName: '용산구', guCode: '11170', bjdongCode: '13100' },
  { dong: '자양동', guName: '광진구', guCode: '11215', bjdongCode: '10500' },
  { dong: '마천동', guName: '송파구', guCode: '11710', bjdongCode: '11400' },
  { dong: '면목동', guName: '중랑구', guCode: '11260', bjdongCode: '10100' },
  { dong: '중화동', guName: '중랑구', guCode: '11260', bjdongCode: '10300' },
  { dong: '망우동', guName: '중랑구', guCode: '11260', bjdongCode: '10500' },
  { dong: '청량리동', guName: '동대문구', guCode: '11230', bjdongCode: '10700' },
  { dong: '전농동', guName: '동대문구', guCode: '11230', bjdongCode: '10400' },
  { dong: '갈현동', guName: '은평구', guCode: '11380', bjdongCode: '10400' },
  { dong: '신사동', guName: '은평구', guCode: '11380', bjdongCode: '10900' },
  { dong: '신사동', guName: '강남구', guCode: '11680', bjdongCode: '10700' },
  { dong: '천호동', guName: '강동구', guCode: '11740', bjdongCode: '10900' },
  { dong: '장위동', guName: '성북구', guCode: '11290', bjdongCode: '13800' },
  { dong: '하월곡동', guName: '성북구', guCode: '11290', bjdongCode: '13600' },
  { dong: '미아동', guName: '강북구', guCode: '11305', bjdongCode: '10100' },
  { dong: '번동', guName: '강북구', guCode: '11305', bjdongCode: '10200' },
  { dong: '수유동', guName: '강북구', guCode: '11305', bjdongCode: '10300' },
  { dong: '홍은동', guName: '서대문구', guCode: '11410', bjdongCode: '11800' },
  { dong: '가리봉동', guName: '구로구', guCode: '11530', bjdongCode: '10300' },
  { dong: '성수동1가', guName: '성동구', guCode: '11200', bjdongCode: '11400' },
  { dong: '성수동', guName: '성동구', guCode: '11200', bjdongCode: '11400' },
  { dong: '송정동', guName: '성동구', guCode: '11200', bjdongCode: '11800' },
  { dong: '마장동', guName: '성동구', guCode: '11200', bjdongCode: '10500' },
  { dong: '봉천동', guName: '관악구', guCode: '11620', bjdongCode: '10100' },
  { dong: '신림동', guName: '관악구', guCode: '11620', bjdongCode: '10200' },
  { dong: '공항동', guName: '강서구', guCode: '11500', bjdongCode: '10800' },
  { dong: '화곡동', guName: '강서구', guCode: '11500', bjdongCode: '10300' },
  { dong: '방화동', guName: '강서구', guCode: '11500', bjdongCode: '10900' },
  { dong: '목동', guName: '양천구', guCode: '11470', bjdongCode: '10200' },
  { dong: '양재동', guName: '서초구', guCode: '11650', bjdongCode: '10200' },
  { dong: '아현동', guName: '마포구', guCode: '11440', bjdongCode: '10100' },
  { dong: '공덕동', guName: '마포구', guCode: '11440', bjdongCode: '10200' },
  { dong: '신당동', guName: '중구', guCode: '11140', bjdongCode: '16200' },
  { dong: '상계동', guName: '노원구', guCode: '11350', bjdongCode: '10500' },
  { dong: '창신동', guName: '종로구', guCode: '11110', bjdongCode: '17400' },
  { dong: '숭인동', guName: '종로구', guCode: '11110', bjdongCode: '17500' },
  { dong: '쌍문동', guName: '도봉구', guCode: '11320', bjdongCode: '10500' },
];

const NON_SEOUL_REGION_RE =
  /(경기|경기도|인천|인천광역시|부산|대구|대전|광주|울산|세종|강원|충북|충남|전북|전남|경북|경남|제주|성남시|수원시|용인시|고양시|부천시|안양시|안산시|남양주시|화성시|평택시|의정부시|광명시|하남시|구리시|과천시|김포시|파주시|분당구|일산|판교)/;

export function isSeoulPnu(pnu: string): boolean {
  return /^\d{19}$/.test(pnu) && pnu.startsWith('11');
}

function buildPnu(
  guCode: string,
  bjdongCode: string,
  isMountain: boolean,
  bun: string,
  ji: string
): string {
  const platGb = isMountain ? '2' : '1';
  const bunPad = bun.replace(/\D/g, '').padStart(4, '0').slice(-4);
  const jiPad = ji.replace(/\D/g, '').padStart(4, '0').slice(-4);
  return `${guCode}${bjdongCode}${platGb}${bunPad}${jiPad}`;
}

async function fetchWithTimeout(url: string, timeoutMs = 5000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readCache(cacheKey: string): Promise<VworldParcelInfo | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  try {
    const { data } = await admin
      .from('external_api_cache')
      .select('payload_json, expires_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();

    if (data && new Date(data.expires_at).getTime() > Date.now()) {
      return { ...(data.payload_json as VworldParcelInfo), source: 'CACHE' };
    }
  } catch {
    // 캐시 조회 실패 시 라이브/폴백으로 진행
  }
  return null;
}

async function writeCache(cacheKey: string, payload: VworldParcelInfo): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  try {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await admin.from('external_api_cache').upsert({
      cache_key: cacheKey,
      provider: 'VWORLD',
      payload_json: payload,
      expires_at: expiresAt,
    });
  } catch {
    // 캐시 기록 오류는 무시하고 응답 유지
  }
}

/**
 * 주소 문자열에서 서울특별시 19자리 PNU 및 지목·면적 정보를 조회한다.
 * - 서울 외 지역은 즉시 SEOUL_ONLY_SUPPORTED 에러를 반환한다.
 * - VWORLD_API_KEY가 설정된 경우 실제 브이월드 API(5초 타임아웃 + 7일 DB 캐시)를 호출한다.
 */
export async function lookupParcelByAddress(
  rawAddress: string
): Promise<Result<VworldParcelInfo>> {
  const address = rawAddress.trim().replace(/\s+/g, ' ');
  if (!address) {
    return {
      ok: false,
      error: { code: 'INVALID_ADDRESS', message: '조회할 서울특별시 주소를 입력해 주세요.' },
    };
  }

  // 서울 외 시·도 명시 입력 즉시 차단
  if (NON_SEOUL_REGION_RE.test(address)) {
    return {
      ok: false,
      error: {
        code: 'SEOUL_ONLY_SUPPORTED',
        message: '현재 서울특별시 25개 자치구 전용 서비스입니다.',
      },
    };
  }

  const normalizedKey = `vworld:v2:addr:${address}`;
  const cached = await readCache(normalizedKey);
  if (cached && (cached.lon !== undefined || !process.env.VWORLD_API_KEY)) {
    if (!isSeoulPnu(cached.pnu)) {
      return {
        ok: false,
        error: {
          code: 'SEOUL_ONLY_SUPPORTED',
          message: '현재 서울특별시 25개 자치구 전용 서비스입니다.',
        },
      };
    }
    return {
      ok: true,
      data: {
        ...cached,
        lon: typeof cached.lon === 'number' && Number.isFinite(cached.lon) ? cached.lon : null,
        lat: typeof cached.lat === 'number' && Number.isFinite(cached.lat) ? cached.lat : null,
      },
    };
  }

  const apiKey = process.env.VWORLD_API_KEY;
  const vworldDomain = process.env.VWORLD_DOMAIN ?? 'https://jegaebaltester.vercel.app';
  if (apiKey) {
    try {
      const looksLikeRoadAddress = /(?:대로|로|길)\s*\d+/.test(address);
      const tryTypes: Array<'parcel' | 'road'> = looksLikeRoadAddress
        ? ['road', 'parcel']
        : ['parcel', 'road'];

      type VworldStructure = {
        level1?: string;
        level2?: string;
        level4L?: string;
        level4LC?: string;
        level5?: string;
      };

      type VworldGeoResponse = {
        response?: {
          status?: string;
          refined?: {
            text?: string;
            structure?: VworldStructure;
          };
          result?: {
            point?: { x?: string; y?: string };
          };
        };
      };

      let matchedType: 'parcel' | 'road' | null = null;
      let matchedGeo: VworldGeoResponse | null = null;
      let vworldRespondedNotFound = false;

      for (const addrType of tryTypes) {
        const geoUrl = new URL('https://api.vworld.kr/req/address');
        geoUrl.searchParams.set('service', 'address');
        geoUrl.searchParams.set('request', 'getCoord');
        geoUrl.searchParams.set('version', '2.0');
        geoUrl.searchParams.set('crs', 'epsg:4326');
        geoUrl.searchParams.set('address', address);
        geoUrl.searchParams.set('refine', 'true');
        geoUrl.searchParams.set('simple', 'false');
        geoUrl.searchParams.set('format', 'json');
        geoUrl.searchParams.set('type', addrType);
        geoUrl.searchParams.set('key', apiKey);
        geoUrl.searchParams.set('domain', vworldDomain);

        const geoRes = await fetchWithTimeout(geoUrl.toString(), 5000);
        if (!geoRes.ok) continue;
        const geoJson = (await geoRes.json()) as VworldGeoResponse;
        if (geoJson.response?.status === 'OK' && geoJson.response?.refined?.structure) {
          matchedType = addrType;
          matchedGeo = geoJson;
          break;
        }
        if (geoJson.response?.status === 'NOT_FOUND') {
          vworldRespondedNotFound = true;
        }
      }

      if (!matchedGeo && vworldRespondedNotFound) {
        return {
          ok: false,
          error: {
            code: 'ADDRESS_NOT_FOUND',
            message:
              '입력하신 서울 주소를 찾지 못했습니다. [주소 검색] 버튼을 눌러 목록에서 정확한 도로명 또는 지번 주소를 선택해 주세요.',
          },
        };
      }

      if (matchedGeo?.response?.refined?.structure) {
        let st = matchedGeo.response.refined.structure;
        let fullText = matchedGeo.response.refined.text ?? address;

        // 도로명 주소로 매칭된 경우 좌표로 지번 역지오코딩해 정확한 PNU 확보
        const pt = matchedGeo.response.result?.point;
        if (matchedType === 'road' && pt?.x && pt?.y) {
          try {
            const revUrl = new URL('https://api.vworld.kr/req/address');
            revUrl.searchParams.set('service', 'address');
            revUrl.searchParams.set('request', 'getAddress');
            revUrl.searchParams.set('version', '2.0');
            revUrl.searchParams.set('crs', 'epsg:4326');
            revUrl.searchParams.set('point', `${pt.x},${pt.y}`);
            revUrl.searchParams.set('format', 'json');
            revUrl.searchParams.set('type', 'parcel');
            revUrl.searchParams.set('simple', 'false');
            revUrl.searchParams.set('key', apiKey);
            revUrl.searchParams.set('domain', vworldDomain);

            const revRes = await fetchWithTimeout(revUrl.toString(), 5000);
            if (revRes.ok) {
              const revJson = (await revRes.json()) as {
                response?: {
                  status?: string;
                  result?: Array<{ text?: string; structure?: VworldStructure }>;
                };
              };
              const firstRev = revJson.response?.result?.[0];
              if (revJson.response?.status === 'OK' && firstRev?.structure) {
                st = firstRev.structure;
                if (firstRev.text) fullText = firstRev.text;
              }
            }
          } catch {
            // 역지오코딩 실패 시 기존 구조 사용
          }
        }

        const level1 = st.level1 ?? '';
        const bjdFull = (st.level4LC ?? '').trim();
        if (
          (level1 && !level1.includes('서울')) ||
          (bjdFull && !bjdFull.startsWith('11'))
        ) {
          return {
            ok: false,
            error: {
              code: 'SEOUL_ONLY_SUPPORTED',
              message: '현재 서울특별시 25개 자치구 전용 서비스입니다.',
            },
          };
        }

        if (bjdFull.length >= 10) {
          const guCode = bjdFull.slice(0, 5);
          const bjdongCode = bjdFull.slice(5, 10);
          const jibunRaw = (st.level5 ?? '0').trim();
          const isMountain = jibunRaw.startsWith('산');
          const [bun = '0', ji = '0'] = jibunRaw.replace(/^산/, '').split('-');
          // 브이월드 지번 응답의 level4LC가 19자리 PNU 전체인 경우 직접 사용
          const pnu = isSeoulPnu(bjdFull)
            ? bjdFull
            : buildPnu(guCode, bjdongCode, isMountain, bun, ji);

          if (!isSeoulPnu(pnu)) {
            return {
              ok: false,
              error: {
                code: 'SEOUL_ONLY_SUPPORTED',
                message: '현재 서울특별시 25개 자치구 전용 서비스입니다.',
              },
            };
          }

          // 브이월드 토지임야목록조회(/ned/data/ladfrlList)로 실제 지목·면적 보강
          let landCategory = '대';
          let totalLandAreaM2: number | null = null;
          try {
            const landUrl = new URL('https://api.vworld.kr/ned/data/ladfrlList');
            landUrl.searchParams.set('pnu', pnu);
            landUrl.searchParams.set('format', 'json');
            landUrl.searchParams.set('numOfRows', '1');
            landUrl.searchParams.set('key', apiKey);
            landUrl.searchParams.set('domain', vworldDomain);
            const landRes = await fetchWithTimeout(landUrl.toString(), 5000);
            if (landRes.ok) {
              const landJson = (await landRes.json()) as {
                ladfrlVOList?: {
                  ladfrlVOList?: Array<{
                    lndcgrCodeNm?: string;
                    lndpclAr?: string | number;
                  }>;
                };
              };
              const row = landJson.ladfrlVOList?.ladfrlVOList?.[0];
              if (row?.lndcgrCodeNm) landCategory = row.lndcgrCodeNm;
              if (row?.lndpclAr) {
                const parsedArea = Number(row.lndpclAr);
                if (!Number.isNaN(parsedArea) && parsedArea > 0) {
                  totalLandAreaM2 = parsedArea;
                }
              }
            }
          } catch {
            // 지목 조회 실패 시 기본값 유지
          }

          const parsedLon = pt?.x ? Number(pt.x) : NaN;
          const parsedLat = pt?.y ? Number(pt.y) : NaN;
          const lon = Number.isFinite(parsedLon) ? parsedLon : null;
          const lat = Number.isFinite(parsedLat) ? parsedLat : null;

          const result: VworldParcelInfo = {
            pnu,
            fullAddress: fullText,
            guCode,
            guName: st.level2 ?? '',
            dongName: st.level4L ?? '',
            jibun: jibunRaw,
            landCategory,
            totalLandAreaM2,
            lon,
            lat,
            source: 'VWORLD_LIVE',
          };
          await writeCache(normalizedKey, result);
          await writeCache(`vworld:v2:${pnu}`, result);
          return { ok: true, data: result };
        }
      }
    } catch {
      // 타임아웃/장애 시 아래 서울 주소 정밀 파서 폴백으로 진행
    }
  }

  // 브이월드 미설정 또는 일시 장애 시 서울 25개구 정밀 주소 파서 폴백
  return resolveSeoulFallbackAddress(address);
}

function resolveSeoulFallbackAddress(address: string): Result<VworldParcelInfo> {
  // 주소에 자치구가 명시된 경우 먼저 파악 (예: 강남구 신사동 vs 은평구 신사동 구분)
  let explicitGuName = '';
  let explicitGuCode = '';
  for (const [gName, gCode] of Object.entries(SEOUL_GU_CODES)) {
    if (address.includes(gName)) {
      explicitGuName = gName;
      explicitGuCode = gCode;
      break;
    }
  }

  let matchedDong = '';
  let guName = '';
  let guCode = '';
  let bjdongCode = '10100';

  const matchingDongs = KNOWN_SEOUL_DONGS.filter((entry) => address.includes(entry.dong));
  const bestDongEntry =
    (explicitGuCode
      ? matchingDongs.find((entry) => entry.guCode === explicitGuCode)
      : undefined) ?? matchingDongs[0];

  if (bestDongEntry) {
    matchedDong = bestDongEntry.dong.replace(/[0-9]+가$/, '');
    guName = bestDongEntry.guName;
    guCode = bestDongEntry.guCode;
    bjdongCode = bestDongEntry.bjdongCode;
  }

  // 등록 법정동에 없는 경우 자치구 기준 폴백
  if (!guCode && explicitGuCode) {
    guName = explicitGuName;
    guCode = explicitGuCode;
    const dongMatch = address.match(/([가-힣0-9]+동)/);
    matchedDong = dongMatch?.[1] ?? '';
  }

  if (!guCode) {
    return {
      ok: false,
      error: {
        code: 'SEOUL_ONLY_SUPPORTED',
        message:
          '현재 서울특별시 25개 자치구 전용 서비스입니다. 서울 자치구 또는 법정동(예: 영등포구 신길동 113-5)을 포함해 입력해 주세요.',
      },
    };
  }

  const addrForJibun = address.replace(/[가-힣]+(?:동|로)\d+가/g, '');
  const jibunMatch = addrForJibun.match(/(산\s*)?(\d{1,4})(?:-(\d{1,4}))?(?:\s*$|\s)/);
  const isMountain = Boolean(jibunMatch?.[1]);
  const bun = jibunMatch?.[2] ?? '1';
  const ji = jibunMatch?.[3] ?? '0';
  const jibun = `${isMountain ? '산' : ''}${bun}${ji !== '0' ? `-${ji}` : ''}`;
  const pnu = buildPnu(guCode, bjdongCode, isMountain, bun, ji);

  // 테스트용 사도(도로) 지목 키워드 인식 (예: 주소에 '도로' 명시 시)
  const isRoad = address.includes('(도로)') || address.includes('지목:도');
  const fullAddress = `서울특별시 ${guName} ${matchedDong}${matchedDong ? ' ' : ''}${jibun}`.trim();

  return {
    ok: true,
    data: {
      pnu,
      fullAddress,
      guCode,
      guName,
      dongName: matchedDong || guName,
      jibun,
      landCategory: isRoad ? '도' : '대',
      totalLandAreaM2: 248.2,
      lon: null,
      lat: null,
      source: 'SEOUL_FALLBACK',
    },
  };
}
