#!/usr/bin/env node
/**
 * Phase 2: 매주 목요일 서울시보 고시 크롤러 & AI_DRAFT 적재 스크립트.
 * GitHub Actions(.github/workflows/seoul-gazette-sync.yml)에서 실행된다.
 *
 * 필수 환경변수:
 * - NEXT_PUBLIC_SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * - GEMINI_API_KEY
 * 선택 환경변수:
 * - TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
 * - SEOUL_GAZETTE_FEED_URL (기본: 서울시보 최신 공고 페이지)
 */

import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';

const KEYWORDS = [
  '권리의 산정 기준일',
  '권리산정기준일',
  '토지거래허가구역',
  '신속통합기획',
  '모아타운',
  '모아통합기획',
  '정비구역 지정',
  '행위제한',
];

const SEOUL_GU_CODE_MAP = {
  종로구: '11110', 중구: '11140', 용산구: '11170', 성동구: '11200', 광진구: '11215',
  동대문구: '11230', 중랑구: '11260', 성북구: '11290', 강북구: '11305', 도봉구: '11320',
  노원구: '11350', 은평구: '11380', 서대문구: '11410', 마포구: '11440', 양천구: '11470',
  강서구: '11500', 구로구: '11530', 금천구: '11545', 영등포구: '11560', 동작구: '11590',
  관악구: '11620', 서초구: '11650', 강남구: '11680', 송파구: '11710', 강동구: '11740',
};

async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  } catch (err) {
    console.warn('[서울시보 크롤러] 텔레그램 발송 실패:', err?.message);
  }
}

async function fetchGazetteHtml(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'MulttakjiScannerBot/1.0 (+https://github.com/ordinary-first/jegaebaltester)' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function extractMatchingNoticeSnippets(html) {
  const plain = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/[ \t]+/g, ' ');

  const lines = plain
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 6);

  const matched = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (KEYWORDS.some((kw) => lines[i].includes(kw))) {
      matched.push(lines.slice(Math.max(0, i - 1), Math.min(lines.length, i + 4)).join(' '));
    }
  }
  return Array.from(new Set(matched)).slice(0, 20);
}

async function extractDraftZonesWithGemini(snippets, sourceUrl) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || snippets.length === 0) return [];

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `다음은 서울시보 고시·공고에서 추출한 정비사업/권리산정기준일/토지거래허가구역 스니펫입니다.
실제 구체적인 구역명과 자치구·법정동이 명시된 항목만 추려 JSON 배열로 추출하세요. 추측하지 말고 명시된 항목만 반환하세요.
각 항목 스키마:
{
  "gu_name": "영등포구",
  "dong_name": "신길동",
  "zone_name": "구역명",
  "project_law": "URBAN_REDEV" | "MOA_TOWN" | "PUBLIC_COMPLEX" | "PRIVATE_COMPLEX",
  "current_stage": "PRE_CANDIDATE" | "CANDIDATE" | "ZONE_DESIGNATED" | "UNION_OR_TRUST" | "CONTRACTOR_SELECTED" | "PROJECT_APPROVED" | "MGMT_DISPOSAL",
  "rights_cutoff_date": "YYYY-MM-DD" | null,
  "is_toheoje": boolean,
  "toheoje_scope": "ALL" | "ROAD_ONLY" | "NONE",
  "toheoje_until": "YYYY-MM-DD" | null,
  "source_notice_no": "서울시고시 제2026-OOO호" | null
}

스니펫:
${snippets.join('\n---\n')}
원본 URL: ${sourceUrl}`;

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { responseMimeType: 'application/json', temperature: 0.1 },
  });

  const parsed = JSON.parse(response.text ?? '[]');
  return Array.isArray(parsed) ? parsed : [];
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.log('[서울시보 크롤러] Supabase 환경변수가 없어 종료합니다.');
    return;
  }

  const targetUrl =
    process.env.SEOUL_GAZETTE_FEED_URL ||
    'https://event.seoul.go.kr/snews/data/CN_MST/list.do';

  console.log(`[서울시보 크롤러] 수집 시작: ${targetUrl}`);
  let html = '';
  try {
    html = await fetchGazetteHtml(targetUrl);
  } catch (err) {
    console.warn('[서울시보 크롤러] 서울시보 페이지 접근 실패:', err?.message);
    return;
  }

  const snippets = extractMatchingNoticeSnippets(html);
  console.log(`[서울시보 크롤러] 키워드 매칭 스니펫: ${snippets.length}건`);
  if (snippets.length === 0) return;

  const drafts = await extractDraftZonesWithGemini(snippets, targetUrl);
  console.log(`[서울시보 크롤러] AI_DRAFT 추출 구역: ${drafts.length}건`);
  if (drafts.length === 0) return;

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let insertedCount = 0;
  for (const d of drafts) {
    const guCode = SEOUL_GU_CODE_MAP[d.gu_name];
    if (!guCode || !d.dong_name || !d.zone_name) continue;

    const { data: existing } = await supabase
      .from('seoul_zones')
      .select('zone_id')
      .eq('zone_name', d.zone_name)
      .maybeSingle();

    if (existing) continue;

    const { data: created, error } = await supabase
      .from('seoul_zones')
      .insert({
        gu_code: guCode,
        gu_name: d.gu_name,
        dong_name: d.dong_name,
        zone_name: d.zone_name,
        project_law: d.project_law || 'URBAN_REDEV',
        current_stage: d.current_stage || 'CANDIDATE',
        rights_cutoff_date: d.rights_cutoff_date || null,
        cutoff_basis_type: d.rights_cutoff_date ? 'GU_RECOMMEND_RETRO' : null,
        is_toheoje: Boolean(d.is_toheoje),
        toheoje_scope: d.toheoje_scope || (d.is_toheoje ? 'ALL' : 'NONE'),
        toheoje_until: d.toheoje_until || null,
        is_speculative_zone: true,
        source_notice_no: d.source_notice_no || null,
        source_notice_url: targetUrl,
        verified_status: 'AI_DRAFT',
      })
      .select('zone_id')
      .single();

    if (!error && created) {
      insertedCount += 1;
      await supabase.from('admin_sync_logs').insert({
        job_type: 'SEOUL_GAZETTE',
        target_ref: d.source_notice_no || d.zone_name,
        diff_summary: `${d.gu_name} ${d.dong_name} ${d.zone_name} 신규 고시 초안 감지 (기준일: ${d.rights_cutoff_date || '미상'})`,
        ai_impact_level: 'NEW_ZONE_DRAFT',
        linked_zone_id: created.zone_id,
        status: 'OPEN',
        raw_source_url: targetUrl,
      });
    }
  }

  if (insertedCount > 0) {
    const today = new Date().toISOString().slice(0, 10);
    await sendTelegram(
      `📢 ${today} 서울시보 신규 고시 ${insertedCount}건 감지 — /admin/sync 에서 1클릭 검수하세요.`
    );
  }

  console.log(`[서울시보 크롤러] 완료 — 신규 AI_DRAFT ${insertedCount}건 적재`);
}

main().catch((err) => {
  console.error('[서울시보 크롤러] 치명적 오류:', err);
  process.exit(1);
});
