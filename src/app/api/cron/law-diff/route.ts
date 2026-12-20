import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  fetchNationalLawSnapshot,
  MONITORED_SEOUL_LAWS,
} from '@/lib/external/nationalLaw';

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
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
  const checked: Array<{ lawCode: string; changed: boolean }> = [];

  for (const law of MONITORED_SEOUL_LAWS) {
    const snap = await fetchNationalLawSnapshot(law);
    if (!snap) continue;

    let changed = false;
    if (admin) {
      const { data: latest } = await admin
        .from('legal_provisions')
        .select('content_hash')
        .eq('law_code', law.lawCode)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!latest || latest.content_hash !== snap.hash) {
        changed = true;
        const today = new Date().toISOString().slice(0, 10);
        await admin.from('legal_provisions').upsert({
          law_code: law.lawCode,
          article_no: 'SUMMARY_SNAPSHOT',
          law_version: `${today}_auto`,
          effective_from: today,
          content_text: snap.text.slice(0, 20000),
          content_hash: snap.hash,
          source_url: law.sourceUrl,
          impact_rules: law.impactRules,
        });

        await admin.from('admin_sync_logs').insert({
          job_type: 'LAW_DIFF',
          target_ref: law.query,
          diff_summary: `${law.query}의 법령 스냅샷 해시가 변경되었습니다. 영향 가능 룰: ${law.impactRules.join(', ')}`,
          ai_impact_level: latest ? 'ACTION_REQUIRED' : 'NO_IMPACT',
          status: 'OPEN',
          raw_source_url: law.sourceUrl,
        });
      }
    }

    checked.push({ lawCode: law.lawCode, changed });
  }

  return NextResponse.json({
    ok: true,
    checkedCount: checked.length,
    changesDetected: checked.filter((c) => c.changed).length,
    checked,
  });
}
