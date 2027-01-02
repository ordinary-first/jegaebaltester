import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  fetchNationalLawSnapshot,
  MONITORED_SEOUL_LAWS,
} from '@/lib/external/nationalLaw';
import { sendTelegramAlert } from '@/lib/external/telegram';

async function classifyLawDiffWithGemini(
  lawQuery: string,
  prevText: string,
  nextText: string
): Promise<{ impactLevel: 'NO_IMPACT' | 'ACTION_REQUIRED'; summary: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      impactLevel: 'ACTION_REQUIRED',
      summary: `${lawQuery}의 조문 스냅샷이 변경되었습니다. 운영자 직접 대조가 필요합니다.`,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `법령명: ${lawQuery}\n[변경 전 발췌]\n${prevText.slice(0, 3500)}\n\n[변경 후 발췌]\n${nextText.slice(0, 3500)}\n\n기준일·면적·양도제한·분양자격 조건이 바뀌었으면 ACTION_REQUIRED, 단순 오탈자·인용 조문 정리면 NO_IMPACT로 판단하고 한국어 3줄 이내 요약을 JSON({"impactLevel":"NO_IMPACT"|"ACTION_REQUIRED","summary":"..."})으로 반환하세요.`,
            },
          ],
        },
      ],
      config: { responseMimeType: 'application/json', temperature: 0.1 },
    });
    const raw = JSON.parse(response.text ?? '{}') as {
      impactLevel?: string;
      summary?: string;
    };
    return {
      impactLevel:
        raw.impactLevel === 'NO_IMPACT' ? 'NO_IMPACT' : 'ACTION_REQUIRED',
      summary:
        raw.summary ?? `${lawQuery}의 개정 사항이 감지되었습니다. 어드민 대시보드에서 확인하세요.`,
    };
  } catch {
    return {
      impactLevel: 'ACTION_REQUIRED',
      summary: `${lawQuery}의 조문 해시 변경이 감지되었습니다. 어드민 대시보드에서 원문을 확인하세요.`,
    };
  }
}

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');

  // Fail-closed 보안 원칙: CRON_SECRET 미설정 시에도 외부 무단 실행을 차단한다.
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: 'UNAUTHORIZED', message: '유효하지 않은 Cron 인증 토큰입니다.' },
      { status: 401 }
    );
  }

  if (!process.env.NATIONAL_LAW_OC) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      message: 'NATIONAL_LAW_OC 환경변수가 미설정되어 법령 Diff 배치를 건너뛰었습니다.',
    });
  }

  const admin = getSupabaseAdminClient();
  const checked: Array<{ lawCode: string; changed: boolean; impactLevel?: string }> = [];
  const failedLaws: string[] = [];

  for (const law of MONITORED_SEOUL_LAWS) {
    const snap = await fetchNationalLawSnapshot(law);
    if (!snap) {
      failedLaws.push(law.lawCode);
      continue;
    }

    let changed = false;
    let impactLevel: 'NO_IMPACT' | 'ACTION_REQUIRED' = 'NO_IMPACT';

    if (admin) {
      const { data: latest } = await admin
        .from('legal_provisions')
        .select('content_hash, content_text')
        .eq('law_code', law.lawCode)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!latest || latest.content_hash !== snap.hash) {
        changed = true;
        const classified = latest
          ? await classifyLawDiffWithGemini(
              law.query,
              String(latest.content_text ?? ''),
              snap.text
            )
          : {
              impactLevel: 'NO_IMPACT' as const,
              summary: `${law.query} 초기 법령 스냅샷이 적재되었습니다.`,
            };

        impactLevel = classified.impactLevel;
        const today = new Date().toISOString().slice(0, 10);

        const { error: upsertErr } = await admin.from('legal_provisions').upsert(
          {
            law_code: law.lawCode,
            article_no: 'SUMMARY_SNAPSHOT',
            law_version: `${today}_auto`,
            effective_from: today,
            content_text: snap.text.slice(0, 20000),
            content_hash: snap.hash,
            source_url: law.sourceUrl,
            impact_rules: law.impactRules,
          },
          { onConflict: 'law_code,article_no,effective_from' }
        );
        if (upsertErr) {
          failedLaws.push(`${law.lawCode}:UPSERT_ERROR`);
          continue;
        }

        await admin.from('admin_sync_logs').insert({
          job_type: 'LAW_DIFF',
          target_ref: law.query,
          diff_summary: classified.summary,
          ai_impact_level: impactLevel,
          status: impactLevel === 'ACTION_REQUIRED' ? 'OPEN' : 'APPROVED',
          raw_source_url: law.sourceUrl,
        });

        if (impactLevel === 'ACTION_REQUIRED') {
          await sendTelegramAlert(
            `🚨 [물딱지검사기 법령 Diff 경보]\n대상: ${law.query}\n영향 룰: ${law.impactRules.join(', ')}\n요약: ${classified.summary}\n/admin/sync 에서 검수해 주세요.`
          );
        }
      }
    }

    checked.push({ lawCode: law.lawCode, changed, impactLevel });
  }

  if (failedLaws.length > 0) {
    await sendTelegramAlert(
      `⚠️ [물딱지검사기 법령 Diff 조회 일부 실패]\n실패 목록(${failedLaws.length}건): ${failedLaws.join(', ')}`
    );
  }

  return NextResponse.json({
    ok: failedLaws.length < MONITORED_SEOUL_LAWS.length,
    checkedCount: checked.length,
    failedCount: failedLaws.length,
    failedLaws,
    changesDetected: checked.filter((c) => c.changed).length,
    checked,
  });
}
