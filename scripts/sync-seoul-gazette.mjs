#!/usr/bin/env node
/**
 * Layer 2 이벤트 기반 고시 패치 파이프라인 (Phase B)
 *
 * 3대 공식 수집 채널:
 *   1) OA-23063 (seoulCnMst): 서울 열린데이터광장 서울시보 일간 Open API → 공식 PDF 원문 파싱(pdfjs-dist)
 *   2) MOLIT_LH: 국토교통부 공지·고시 게시판(도심 공공주택 복합사업 후보지·예정지구·지구지정·해제 감시)
 *   3) LAND_SEOUL_TOHEOJE: 서울시 토지정보서비스 토지거래허가구역 지정현황·공고문 감시
 *
 * 핵심 동작:
 *   - 신규 구역(CREATE_ZONE)뿐 아니라 기존 구역 메타 패치(UPDATE_META: 기준일·착공단서·추진단계·토허제)와
 *     구역 지정 해제(CANCEL_ZONE: 예 미아16 예정지구 해제)를 모두 감지해 `zone_patch_drafts` 큐에 적재.
 *   - 기존 죽은 URL 침묵 실패(exit 0) 금지: 채널 오류 시 `admin_sync_logs(SYNC_ERROR)` + 텔레그램 경보,
 *     전체 채널 장애 시 non-zero 종료.
 *
 * 사용법:
 *   node scripts/sync-seoul-gazette.mjs [--days=14] [--dry-run]
 */

import { createClient } from '@supabase/supabase-js';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const TARGET_KEYWORDS = [
  '권리산정기준일',
  '우선공급기준일',
  '정비구역',
  '모아타운',
  '모아통합기획',
  '신속통합기획',
  '도심복합개발',
  '도심 공공주택 복합',
  '도심공공주택복합',
  '토지거래허가',
  '재정비촉진',
  '사업시행계획인가',
  '관리처분계획인가',
  '예정지구 해제',
  '지정 해제',
  '후보지 철회',
];

const SEOUL_GU_CODE_MAP = {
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

const VALID_LAWS = new Set([
  'URBAN_REDEV',
  'MOA_TOWN',
  'PUBLIC_COMPLEX',
  'PRIVATE_COMPLEX',
  'PROMOTION_DISTRICT',
  'NON_REDEV',
]);

const VALID_STAGES = new Set([
  'PRE_CANDIDATE',
  'CANDIDATE',
  'ZONE_DESIGNATED',
  'UNION_OR_TRUST',
  'CONTRACTOR_SELECTED',
  'PROJECT_APPROVED',
  'MGMT_DISPOSAL',
]);

const VALID_COMPARE_TARGETS = new Set([
  'PRESERVATION_REG',
  'CONSTRUCTION_START',
  'SALE_ACQUISITION',
  'UNKNOWN',
]);

const VALID_ACTIONS = new Set(['CREATE_ZONE', 'UPDATE_META', 'CANCEL_ZONE']);

export function decodeHtmlEntities(input) {
  return String(input || '')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function normalizeZoneKey(str) {
  return String(str || '')
    .replace(/^舊/u, '')
    .replace(/\(.*?\)/g, ' ')
    .replace(/일대|일원|번지|구역|재개발|재건축|모아타운|신통기획|공공재개발|도심공공주택복합사업/g, '')
    .replace(/[\s·\-_,./]+/g, '')
    .toLowerCase();
}

export function buildPatchDedupKey(sourceProvider, sourceNoticeNo, targetZoneId, zoneName) {
  const noticePart = String(sourceNoticeNo || 'UNKNOWN')
    .replace(/\s+/g, '')
    .slice(0, 80);
  const targetPart = targetZoneId || normalizeZoneKey(zoneName).slice(0, 60) || 'unnamed';
  return `${sourceProvider}:${noticePart}:${targetPart}`.slice(0, 220);
}

/**
 * 서울시보 PDF에서 추출한 전체 텍스트를 `◈` 단위 고시 블록으로 분할하고
 * 정비사업·권리산정기준일·토허제 관련 블록만 추려낸다.
 */
export function extractGazetteNoticeBlocks(rawPdfText, issueLabel, issueDateIso, pdfUrl) {
  const compact = String(rawPdfText || '')
    .replace(/\s+/g, ' ')
    .replace(/제\s*(\d{4})\s*-\s*(\d+)\s*호/g, '제$1-$2호')
    .replace(/제\s*(\d+)\s*호/g, '제$1호');

  // 서울시보는 각 조례·고시·공고가 "◈" 기호로 시작한다.
  const rawSections = compact.split(/(?=◈\s*서울특별시)/);
  const matchedBlocks = [];

  for (const sec of rawSections) {
    const trimmed = sec.trim();
    if (trimmed.length < 40) continue;
    // 목차 영역 제외
    if (trimmed.includes('목 차') && trimmed.includes('· · ·')) continue;

    const headerMatch = trimmed.match(/◈\s*(서울특별시(?:고시|공고|조례|규칙)\s*제\d{4}-\d+호|서울특별시(?:고시|공고)\s*제\d+호)/);
    if (!headerMatch) continue;
    const noticeNo = headerMatch[1].replace(/\s+/g, ' ').trim();

    // 고시·공고만 대상 (일반 행정기구 조례·규칙 제외)
    if (noticeNo.includes('조례') || noticeNo.includes('규칙')) continue;

    const matchedKeywords = TARGET_KEYWORDS.filter((kw) => trimmed.includes(kw));
    if (matchedKeywords.length === 0) continue;

    matchedBlocks.push({
      sourceProvider: 'OA_23063_GAZETTE',
      sourceNoticeNo: `${noticeNo} (${issueLabel})`,
      sourceNoticeDate: issueDateIso,
      sourceNoticeUrl: pdfUrl,
      keywords: matchedKeywords,
      text: trimmed.slice(0, 3500),
    });
  }

  return matchedBlocks;
}

/**
 * 추출된 고시 패치를 기존 seoul_zones 행과 매칭한다 (VERIFIED 우선, 동일 구 + 핵심명/지번).
 */
export function matchExistingZone(existingZones, guCode, zoneName) {
  if (!guCode || !zoneName) return null;
  const sameGu = existingZones.filter((z) => z.gu_code === guCode);
  if (sameGu.length === 0) return null;

  const targetNorm = normalizeZoneKey(zoneName);
  const targetLots = String(zoneName).match(/\d{2,4}-\d{1,4}/g) || [];
  const targetDist = String(zoneName).match(/([가-힣]+\d+(?:-\d+)?)(?:구역)?/)?.[1] || '';

  let best = null;
  let bestScore = 0;

  for (const z of sameGu) {
    let score = 0;
    const zNorm = normalizeZoneKey(z.zone_name);
    if (targetNorm && zNorm) {
      if (targetNorm === zNorm) score += 150;
      else if (targetNorm.length >= 3 && (zNorm.includes(targetNorm) || targetNorm.includes(zNorm))) {
        score += 90;
      }
    }
    const zLots = String(z.zone_name).match(/\d{2,4}-\d{1,4}/g) || [];
    for (const lot of targetLots) {
      if (zLots.includes(lot)) score += 120;
    }
    const zDist = String(z.zone_name).match(/([가-힣]+\d+(?:-\d+)?)(?:구역)?/)?.[1] || '';
    if (targetDist && zDist && targetDist === zDist) {
      score += 110;
    }
    if (score > 0 && z.verified_status === 'VERIFIED') score += 15;

    if (score > bestScore) {
      bestScore = score;
      best = z;
    }
  }

  return bestScore >= 90 ? best : null;
}

async function sendTelegram(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        disable_web_page_preview: true,
      }),
    });
  } catch (err) {
    console.warn('[Layer 2] 텔레그램 발송 실패:', err?.message);
  }
}

async function fetchWithCookies(url, headers = {}) {
  const reqHeaders = {
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
    ...headers,
  };
  let res = await fetch(url, {
    headers: reqHeaders,
    redirect: 'manual',
    signal: AbortSignal.timeout(20_000),
  });
  if (res.status >= 300 && res.status < 400) {
    const setCookies = typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : (res.headers.get('set-cookie') ? [res.headers.get('set-cookie')] : []);
    const cookieHeader = setCookies.map((c) => c.split(';')[0]).filter(Boolean).join('; ');
    const loc = res.headers.get('location');
    const nextUrl = loc ? new URL(loc, url).toString() : url;
    res = await fetch(nextUrl, {
      headers: { ...reqHeaders, ...(cookieHeader ? { Cookie: cookieHeader } : {}) },
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
    });
  }
  return res;
}

/**
 * 채널 1: OA-23063 (seoulCnMst) 서울시보 공식 Open API → 최신 PDF 파싱 (목차 사전 필터 포함)
 */
async function collectSeoulGazetteBlocks(lookbackDays) {
  const apiKey = process.env.SEOUL_OPEN_DATA_API_KEY || 'sample';
  const maxIssues = apiKey === 'sample' ? 5 : 15;
  const apiUrl = `http://openapi.seoul.go.kr:8088/${encodeURIComponent(apiKey)}/json/seoulCnMst/1/${maxIssues}/`;

  const res = await fetch(apiUrl, {
    headers: { 'User-Agent': 'MulttakjiLayer2Sync/2.0' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    throw new Error(`OA-23063(seoulCnMst) API 응답 오류: HTTP ${res.status}`);
  }
  const json = await res.json();
  const block = json?.seoulCnMst;
  if (block?.RESULT?.CODE && block.RESULT.CODE !== 'INFO-000') {
    throw new Error(`OA-23063 API 에러: ${block.RESULT.CODE} ${block.RESULT.MESSAGE || ''}`);
  }
  const issues = Array.isArray(block?.row) ? block.row : [];
  if (issues.length === 0) {
    throw new Error('OA-23063(seoulCnMst) 반환 회차가 0건입니다.');
  }

  const cutoffMs = Date.now() - lookbackDays * 24 * 60 * 60 * 1000;
  const allBlocks = [];
  let scannedIssues = 0;

  for (const issue of issues) {
    const rawDate = String(issue.CN_DATE || '').replace(/\D/g, '');
    if (rawDate.length !== 8) continue;
    const issueDateIso = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`;
    const issueMs = Date.parse(`${issueDateIso}T00:00:00Z`);
    if (Number.isFinite(issueMs) && issueMs < cutoffMs) continue;

    const pdfUrl = String(issue.FILE_DWON_URL || '').trim();
    if (!pdfUrl) continue;

    try {
      const pdfRes = await fetch(pdfUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(90_000),
      });
      if (!pdfRes.ok) {
        console.warn(`[Layer 2] 서울시보 PDF 다운로드 실패 (${issue.CN_SUBJECT}): HTTP ${pdfRes.status}`);
        continue;
      }

      const pdfBytes = new Uint8Array(await pdfRes.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: pdfBytes, verbosity: 0 }).promise;
      scannedIssues++;

      // 1단계: 앞 6페이지(목차 포함)만 우선 스캔해 정비사업·토허제 관련 키워드가 없으면 나머지 페이지 생략
      let tocText = '';
      const tocLimit = Math.min(doc.numPages, 6);
      for (let p = 1; p <= tocLimit; p++) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        tocText += '\n' + content.items.map((item) => item.str || '').join(' ');
      }
      const tocCompact = tocText.replace(/\s+/g, '');
      const hasRelevantInToc =
        tocCompact.includes('정비') ||
        tocCompact.includes('재개발') ||
        tocCompact.includes('모아') ||
        tocCompact.includes('권리산정') ||
        tocCompact.includes('토지거래허가') ||
        tocCompact.includes('촉진') ||
        tocCompact.includes('복합') ||
        tocCompact.includes('신속통합');

      let fullText = tocText;
      if (hasRelevantInToc) {
        const maxPages = Math.min(doc.numPages, 180);
        for (let p = tocLimit + 1; p <= maxPages; p++) {
          const page = await doc.getPage(p);
          const content = await page.getTextContent();
          fullText += '\n' + content.items.map((item) => item.str || '').join(' ');
        }
      }

      const blocks = extractGazetteNoticeBlocks(
        fullText,
        String(issue.CN_SUBJECT || `CN_${issue.CN_SEQ}`),
        issueDateIso,
        pdfUrl
      );
      allBlocks.push(...blocks);
    } catch (pdfErr) {
      console.warn(`[Layer 2] 서울시보 회차(${issue.CN_SUBJECT}) PDF 파싱 건너뜀:`, pdfErr?.message);
    }
  }

  return { scannedIssues, blocks: allBlocks };
}

/**
 * 채널 2: 국토교통부 공지/고시(도심 공공주택 복합사업 후보지·예정지구·해제 감시)
 */
async function collectMolitComplexBlocks() {
  const searchUrl =
    'https://www.molit.go.kr/USR/BORD0201/m_69/LST.jsp?search_section=p_sec_2&search=' +
    encodeURIComponent('도심 공공주택 복합');
  const res = await fetchWithCookies(searchUrl);
  if (!res.ok) {
    throw new Error(`국토부 게시판 조회 실패: HTTP ${res.status}`);
  }
  const html = await res.text();
  const linkRegex = /<a[^>]*href=["']([^"']*DTL\.jsp[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const blocks = [];
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    const href = decodeHtmlEntities(match[1]);
    const title = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    if (!title) continue;
    const relevant =
      title.includes('도심') ||
      title.includes('복합') ||
      title.includes('우선공급기준일') ||
      title.includes('예정지구');
    if (!relevant) continue;

    const fullUrl = new URL(href, 'https://www.molit.go.kr/USR/BORD0201/m_69/').toString();
    blocks.push({
      sourceProvider: 'MOLIT_LH',
      sourceNoticeNo: `국토부공고 ${title.slice(0, 60)}`,
      sourceNoticeDate: new Date().toISOString().slice(0, 10),
      sourceNoticeUrl: fullUrl,
      keywords: ['도심 공공주택 복합'],
      text: `제목: ${title} / 출처: ${fullUrl}`,
    });
    if (blocks.length >= 6) break;
  }
  return { blocks };
}

/**
 * 채널 3: 서울시 토지정보서비스(land.seoul.go.kr) 토지거래허가구역 지정현황 감시
 */
async function collectToheojeBlocks() {
  const url = 'https://land.seoul.go.kr/land/other/appointStatusSeoul.do';
  const res = await fetchWithCookies(url);
  if (!res.ok) {
    throw new Error(`서울시 토지거래허가구역 현황 조회 실패: HTTP ${res.status}`);
  }
  const html = await res.text();
  const rows = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
  const blocks = [];
  for (const rowHtml of rows) {
    const text = decodeHtmlEntities(rowHtml.replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
    if (
      text.length >= 25 &&
      (text.includes('공고') || text.includes('고시')) &&
      (text.includes('모아타운') || text.includes('신속통합') || text.includes('정비') || text.includes('공공'))
    ) {
      const noticeMatch = text.match(/제\s*20\d{2}\s*-\s*\d+\s*호/);
      blocks.push({
        sourceProvider: 'LAND_SEOUL_TOHEOJE',
        sourceNoticeNo: noticeMatch ? `서울시토허제 ${noticeMatch[0].replace(/\s+/g, '')}` : `서울시토허제_${blocks.length + 1}`,
        sourceNoticeDate: new Date().toISOString().slice(0, 10),
        sourceNoticeUrl: url,
        keywords: ['토지거래허가'],
        text: text.slice(0, 1500),
      });
      if (blocks.length >= 10) break;
    }
  }
  return { blocks };
}

/**
 * Gemini 2.5 Flash를 사용해 고시 원문에서 구조화된 Layer 2 패치 초안을 추출한다.
 */
async function extractStructuredPatchesWithGemini(noticeBlocks) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || noticeBlocks.length === 0) return [];

  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey });

  const condensed = noticeBlocks
    .slice(0, 12)
    .map(
      (b, idx) =>
        `[문서 #${idx + 1}] 출처=${b.sourceProvider} | 고시번호=${b.sourceNoticeNo} | 공고일=${b.sourceNoticeDate} | URL=${b.sourceNoticeUrl}\n${b.text.slice(0, 1800)}`
    )
    .join('\n\n---\n\n');

  const prompt = `당신은 대한민국 서울특별시 재개발·모아타운·도심공공복합·토지거래허가구역 고시문 전문 법률 파서입니다.
아래 공식 고시/공고 원문에서 서울특별시 정비사업·도심복합·토허제 관련 **신규 구역 지정(CREATE_ZONE)**, **기존 구역 핵심 메타 변경(UPDATE_META: 권리산정기준일·착공신고 예외 단서·추진단계 변경·토허제 지정/연장)**, **구역·예정지구 해제(CANCEL_ZONE)** 항목만 엄격하게 추출해 JSON 배열로 반환하세요.

규칙:
- 추측 금지. 원문에 명시된 사실만 기입하고 없는 값은 null.
- 서울 25개 자치구 관련 정비사업·복합사업·토허제 고시가 아니면 빈 배열 [] 반환.
- 기존 모아타운(2026.10 이전) 등 고시문에 "착공신고를 한 경우 예외" 문구가 있으면 has_construction_start_exception=true, base_date_compare_target="CONSTRUCTION_START", exception_clause_text에 해당 단서 원문 발췌.
- 일반 재개발·신속통합기획·촉진지구·2026.10 이후 신규 모아통합기획·민간 도심복합개발은 base_date_compare_target="PRESERVATION_REG".
- 도심 공공주택 복합사업(공공주택특별법)은 project_law="PUBLIC_COMPLEX", base_date_compare_target="SALE_ACQUISITION".
- 토허제 기준면적(주거 6㎡, 상업/공업 15㎡)이 언급되면 toheoje_area_threshold_m2에 숫자로 기록.

JSON 배열 원소 스키마:
[{
  "doc_index": 1,
  "patch_action": "CREATE_ZONE" | "UPDATE_META" | "CANCEL_ZONE",
  "source_notice_no": "서울특별시고시 제2026-OOO호",
  "source_notice_date": "YYYY-MM-DD" | null,
  "gu_name": "영등포구",
  "dong_name": "신길동",
  "zone_name": "구역 공식 명칭",
  "project_law": "URBAN_REDEV" | "MOA_TOWN" | "PUBLIC_COMPLEX" | "PRIVATE_COMPLEX" | "PROMOTION_DISTRICT" | "NON_REDEV" | null,
  "current_stage": "PRE_CANDIDATE" | "CANDIDATE" | "ZONE_DESIGNATED" | "UNION_OR_TRUST" | "CONTRACTOR_SELECTED" | "PROJECT_APPROVED" | "MGMT_DISPOSAL" | null,
  "rights_cutoff_date": "YYYY-MM-DD" | null,
  "base_date_compare_target": "PRESERVATION_REG" | "CONSTRUCTION_START" | "SALE_ACQUISITION" | "UNKNOWN" | null,
  "has_construction_start_exception": boolean | null,
  "exception_clause_text": string | null,
  "is_toheoje": boolean | null,
  "toheoje_scope": "ALL" | "ROAD_ONLY" | "NONE" | null,
  "toheoje_until": "YYYY-MM-DD" | null,
  "toheoje_area_threshold_m2": number | null,
  "raw_excerpt": "원문 핵심 1~2문장 발췌"
}]

고시 원문:
${condensed}`;

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { temperature: 0, responseMimeType: 'application/json' },
  });

  const text = (response.text || '').trim();
  const parsed = JSON.parse(text);
  return Array.isArray(parsed) ? parsed : [];
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const daysArg = args.find((a) => a.startsWith('--days='))?.slice(7);
  const lookbackDays = Number(daysArg) > 0 ? Number(daysArg) : 14;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!dryRun && (!supabaseUrl || !serviceKey)) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL 및 SUPABASE_SERVICE_ROLE_KEY 환경변수가 필요합니다.');
  }

  const supabase =
    supabaseUrl && serviceKey
      ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
      : null;

  console.log(`[Layer 2] 이벤트 기반 고시 패치 수집 시작 (최근 ${lookbackDays}일, dryRun=${dryRun})`);

  const channelErrors = [];
  const collectedBlocks = [];

  // 채널 1: 서울시보 OA-23063 (seoulCnMst)
  try {
    const res1 = await collectSeoulGazetteBlocks(lookbackDays);
    console.log(
      `[Layer 2] 채널1 서울시보(OA-23063): ${res1.scannedIssues}개 회차 PDF 스캔 → 관련 고시 ${res1.blocks.length}건`
    );
    collectedBlocks.push(...res1.blocks);
  } catch (err) {
    const msg = `서울시보(OA-23063) 수집 실패: ${err?.message || err}`;
    console.error(`[Layer 2] ${msg}`);
    channelErrors.push({ jobType: 'SEOUL_GAZETTE', targetRef: 'OA-23063:seoulCnMst', message: msg });
  }

  // 채널 2: 국토부 도심 공공주택 복합사업 고시·공고
  try {
    const res2 = await collectMolitComplexBlocks();
    console.log(`[Layer 2] 채널2 국토부 도심공공복합 공고: ${res2.blocks.length}건`);
    collectedBlocks.push(...res2.blocks);
  } catch (err) {
    const msg = `국토부 도심공공복합 수집 실패: ${err?.message || err}`;
    console.error(`[Layer 2] ${msg}`);
    channelErrors.push({ jobType: 'MOLIT_NOTICE', targetRef: 'molit.go.kr', message: msg });
  }

  // 채널 3: 서울시 토지거래허가구역 현황
  try {
    const res3 = await collectToheojeBlocks();
    console.log(`[Layer 2] 채널3 서울시 토허제 현황: ${res3.blocks.length}건`);
    collectedBlocks.push(...res3.blocks);
  } catch (err) {
    const msg = `서울시 토허제 현황 수집 실패: ${err?.message || err}`;
    console.error(`[Layer 2] ${msg}`);
    channelErrors.push({ jobType: 'TOHEOJE_SYNC', targetRef: 'land.seoul.go.kr', message: msg });
  }

  // 채널 오류 로깅 (침묵 실패 금지)
  if (!dryRun && supabase && channelErrors.length > 0) {
    for (const ce of channelErrors) {
      await supabase.from('admin_sync_logs').insert({
        job_type: ce.jobType,
        target_ref: ce.targetRef,
        diff_summary: ce.message,
        ai_impact_level: 'SYNC_ERROR',
        status: 'OPEN',
      });
    }
    await sendTelegram(
      `⚠️ [물딱지검사기 Layer 2 장애] ${channelErrors.length}개 고시 수집 채널 오류:\n` +
        channelErrors.map((e) => `- ${e.message}`).join('\n')
    );
  }

  // 3개 채널 모두 실패하면 비정상 종료(GitHub Actions 빨간불)
  if (channelErrors.length === 3) {
    throw new Error('Layer 2 고시 수집 채널 3곳 모두 실패했습니다.');
  }

  if (collectedBlocks.length === 0) {
    console.log('[Layer 2] 신규 관련 고시 블록 0건 — 정상 종료.');
    return;
  }

  // Gemini 구조화 패치 추출
  let extracted = [];
  try {
    extracted = await extractStructuredPatchesWithGemini(collectedBlocks);
    console.log(`[Layer 2] Gemini 구조화 패치 초안 추출: ${extracted.length}건`);
  } catch (err) {
    const msg = `Gemini 패치 파싱 실패: ${err?.message || err}`;
    console.error(`[Layer 2] ${msg}`);
    if (!dryRun && supabase) {
      await supabase.from('admin_sync_logs').insert({
        job_type: 'SEOUL_GAZETTE',
        target_ref: 'GEMINI_PARSER',
        diff_summary: msg,
        ai_impact_level: 'SYNC_ERROR',
        status: 'OPEN',
      });
      await sendTelegram(`⚠️ [물딱지검사기 Layer 2 파싱 오류] ${msg}`);
    }
    throw err;
  }

  if (extracted.length === 0) {
    console.log('[Layer 2] 정비사업·토허제 반영 대상 패치 0건 — 정상 종료.');
    return;
  }

  // 기존 구역 전체 로드 (PostgREST 1,000행 페이지 상한 대응, 기존 구역 PATCH/CANCEL 자동 매칭용)
  const existingZones = [];
  if (supabase) {
    for (let from = 0; from < 5000; from += 1000) {
      const { data } = await supabase
        .from('seoul_zones')
        .select('zone_id, gu_code, gu_name, dong_name, zone_name, verified_status, zone_lifecycle_status')
        .in('verified_status', ['VERIFIED', 'MASTER_SYNCED'])
        .eq('zone_lifecycle_status', 'ACTIVE')
        .range(from, from + 999);
      if (!data || data.length === 0) break;
      existingZones.push(...data);
      if (data.length < 1000) break;
    }
  }

  let createdDrafts = 0;
  let updateDrafts = 0;
  let cancelDrafts = 0;

  for (const item of extracted) {
    const guCode = SEOUL_GU_CODE_MAP[item.gu_name];
    if (!guCode || !item.zone_name) continue;

    const srcBlock = collectedBlocks[(Number(item.doc_index) || 1) - 1] || collectedBlocks[0];
    const sourceProvider = srcBlock?.sourceProvider || 'OA_23063_GAZETTE';
    const sourceNoticeNo = String(item.source_notice_no || srcBlock?.sourceNoticeNo || '미상').slice(0, 120);
    const sourceNoticeDate = item.source_notice_date || srcBlock?.sourceNoticeDate || null;
    const sourceNoticeUrl = srcBlock?.sourceNoticeUrl || null;

    const matched = matchExistingZone(existingZones, guCode, item.zone_name);
    let patchAction = VALID_ACTIONS.has(item.patch_action) ? item.patch_action : 'UPDATE_META';
    if (matched && patchAction === 'CREATE_ZONE') {
      patchAction = 'UPDATE_META';
    }
    if (!matched && patchAction !== 'CANCEL_ZONE') {
      patchAction = 'CREATE_ZONE';
    }

    const proposedPatch = {
      gu_code: guCode,
      gu_name: item.gu_name,
      dong_name: item.dong_name || matched?.dong_name || item.gu_name,
      zone_name: item.zone_name,
      ...(VALID_LAWS.has(item.project_law) ? { project_law: item.project_law } : {}),
      ...(VALID_STAGES.has(item.current_stage) ? { current_stage: item.current_stage } : {}),
      ...(item.rights_cutoff_date ? { rights_cutoff_date: item.rights_cutoff_date } : {}),
      ...(VALID_COMPARE_TARGETS.has(item.base_date_compare_target)
        ? { base_date_compare_target: item.base_date_compare_target }
        : {}),
      ...(typeof item.has_construction_start_exception === 'boolean'
        ? { has_construction_start_exception: item.has_construction_start_exception }
        : {}),
      ...(item.exception_clause_text ? { exception_clause_text: item.exception_clause_text } : {}),
      ...(typeof item.is_toheoje === 'boolean' ? { is_toheoje: item.is_toheoje } : {}),
      ...(item.toheoje_scope && ['ALL', 'ROAD_ONLY', 'NONE'].includes(item.toheoje_scope)
        ? { toheoje_scope: item.toheoje_scope }
        : {}),
      ...(item.toheoje_until ? { toheoje_until: item.toheoje_until } : {}),
      ...(typeof item.toheoje_area_threshold_m2 === 'number' && item.toheoje_area_threshold_m2 > 0
        ? { toheoje_area_threshold_m2: item.toheoje_area_threshold_m2 }
        : {}),
      ...(patchAction === 'CANCEL_ZONE' ? { zone_lifecycle_status: 'CANCELLED' } : {}),
      source_notice_no: sourceNoticeNo,
      source_notice_url: sourceNoticeUrl,
    };

    const dedupKey = buildPatchDedupKey(sourceProvider, sourceNoticeNo, matched?.zone_id || null, item.zone_name);

    if (dryRun) {
      console.log(`  [DRY-RUN] ${patchAction} | ${item.gu_name} ${item.zone_name} -> target=${matched?.zone_name || 'NEW'} | ${sourceNoticeNo}`);
      continue;
    }

    const { data: inserted, error: insertErr } = await supabase
      .from('zone_patch_drafts')
      .upsert(
        {
          dedup_key: dedupKey,
          target_zone_id: matched?.zone_id || null,
          target_zone_name: matched?.zone_name || item.zone_name,
          gu_name: item.gu_name,
          dong_name: item.dong_name || matched?.dong_name || null,
          patch_action: patchAction,
          source_provider: sourceProvider,
          source_notice_no: sourceNoticeNo,
          source_notice_date: sourceNoticeDate,
          source_notice_url: sourceNoticeUrl,
          raw_excerpt: item.raw_excerpt || srcBlock?.text?.slice(0, 600) || null,
          proposed_patch_json: proposedPatch,
          review_status: 'PENDING',
        },
        { onConflict: 'dedup_key', ignoreDuplicates: true }
      )
      .select('patch_id');

    if (insertErr) {
      console.warn(`[Layer 2] zone_patch_drafts 적재 경고 (${dedupKey}):`, insertErr.message);
      continue;
    }

    if (inserted && inserted.length > 0) {
      if (patchAction === 'CREATE_ZONE') createdDrafts++;
      else if (patchAction === 'CANCEL_ZONE') cancelDrafts++;
      else updateDrafts++;

      const jobType =
        sourceProvider === 'MOLIT_LH'
          ? 'MOLIT_NOTICE'
          : sourceProvider === 'LAND_SEOUL_TOHEOJE'
            ? 'TOHEOJE_SYNC'
            : 'SEOUL_GAZETTE';
      const impact =
        patchAction === 'CANCEL_ZONE'
          ? 'ZONE_CANCEL_DRAFT'
          : patchAction === 'CREATE_ZONE'
            ? 'NEW_ZONE_DRAFT'
            : 'ZONE_PATCH_DRAFT';

      await supabase.from('admin_sync_logs').insert({
        job_type: jobType,
        target_ref: sourceNoticeNo,
        diff_summary: `[${patchAction}] ${item.gu_name} ${item.zone_name} (${item.raw_excerpt?.slice(0, 120) || '세부 변경 확인 필요'})`,
        ai_impact_level: impact,
        linked_zone_id: matched?.zone_id || null,
        status: 'OPEN',
        raw_source_url: sourceNoticeUrl,
      });
    }
  }

  const totalNew = createdDrafts + updateDrafts + cancelDrafts;
  console.log(
    `[Layer 2] 완료 — 신규 생성 ${createdDrafts}건 · 메타 패치 ${updateDrafts}건 · 구역 해제 ${cancelDrafts}건`
  );

  if (!dryRun && totalNew > 0) {
    const today = new Date().toISOString().slice(0, 10);
    await sendTelegram(
      `📢 ${today} 물딱지검사기 Layer 2 고시 패치 ${totalNew}건 감지\n` +
        `· 신규 구역: ${createdDrafts}건 / 메타 패치: ${updateDrafts}건 / 구역 해제: ${cancelDrafts}건\n` +
        `👉 /admin/sync [고시 패치·해제 승인] 탭에서 1클릭 반영하세요.`
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('[Layer 2] 치명적 오류:', err);
    process.exit(1);
  });
}
