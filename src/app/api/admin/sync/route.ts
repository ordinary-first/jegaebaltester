import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ADMIN_SESSION_COOKIE,
  getAllowedAdminEmails,
  getAuthenticatedAdminEmail,
  signAdminEmail,
} from '@/lib/security/adminAuth';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

const AdminLoginSchema = z.object({
  email: z.string().email('올바른 운영자 이메일을 입력해 주세요.'),
  adminKey: z.string().min(4, '운영자 인증 키를 입력해 주세요.'),
});

const AdminActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('VERIFY_ZONE'),
    zoneId: z.string().uuid(),
    zoneName: z.string().min(2),
    projectLaw: z.enum(['URBAN_REDEV', 'MOA_TOWN', 'PUBLIC_COMPLEX', 'PRIVATE_COMPLEX']),
    currentStage: z.enum([
      'PRE_CANDIDATE',
      'CANDIDATE',
      'ZONE_DESIGNATED',
      'UNION_OR_TRUST',
      'CONTRACTOR_SELECTED',
      'PROJECT_APPROVED',
      'MGMT_DISPOSAL',
    ]),
    rightsCutoffDate: z.string().nullable(),
    isToheoje: z.boolean(),
    toheojeScope: z.enum(['ALL', 'ROAD_ONLY', 'NONE']),
    toheojeUntil: z.string().nullable(),
    sourceNoticeNo: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal('DISMISS_ZONE'),
    zoneId: z.string().uuid(),
  }),
  z.object({
    action: z.literal('RESOLVE_LOG'),
    logId: z.number().int(),
    status: z.enum(['APPROVED', 'DISMISSED']),
  }),
]);

export async function GET() {
  const adminEmail = await getAuthenticatedAdminEmail();
  if (!adminEmail) {
    return NextResponse.json(
      { error: 'NOT_FOUND', message: '접근 권한이 없습니다.' },
      { status: 404 }
    );
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({
      adminEmail,
      draftZones: [],
      syncLogs: [],
      verifiedZoneCount: 0,
    });
  }

  const [draftsRes, logsRes, verifiedCountRes] = await Promise.all([
    supabase
      .from('seoul_zones')
      .select('*')
      .eq('verified_status', 'AI_DRAFT')
      .order('created_at', { ascending: false }),
    supabase
      .from('admin_sync_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('seoul_zones')
      .select('zone_id', { count: 'exact', head: true })
      .eq('verified_status', 'VERIFIED'),
  ]);

  return NextResponse.json({
    adminEmail,
    draftZones: draftsRes.data ?? [],
    syncLogs: logsRes.data ?? [],
    verifiedZoneCount: verifiedCountRes.count ?? 0,
  });
}

export async function POST(req: Request) {
  try {
    const raw = await req.json();

    // 1. 운영자 로그인 요청 처리
    if ('email' in raw && 'adminKey' in raw) {
      const parsed = AdminLoginSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? '입력 오류' },
          { status: 400 }
        );
      }
      const allowed = getAllowedAdminEmails();
      const email = parsed.data.email.trim().toLowerCase();
      const expectedKey = process.env.CRON_SECRET ?? '';

      if (
        (allowed.length > 0 && !allowed.includes(email)) ||
        !expectedKey ||
        parsed.data.adminKey.trim() !== expectedKey
      ) {
        return NextResponse.json(
          { error: 'FORBIDDEN', message: '운영자 이메일 또는 인증 키가 일치하지 않습니다.' },
          { status: 403 }
        );
      }

      const isHttps =
        req.url.startsWith('https://') ||
        req.headers.get('x-forwarded-proto') === 'https';
      const res = NextResponse.json({ ok: true, adminEmail: email });
      res.cookies.set(ADMIN_SESSION_COOKIE, signAdminEmail(email), {
        httpOnly: true,
        secure: isHttps,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // 2. 승인/무시 액션 처리 (인가된 운영자만 허용)
    const adminEmail = await getAuthenticatedAdminEmail();
    if (!adminEmail) {
      return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    }

    const parsedAction = AdminActionSchema.safeParse(raw);
    if (!parsedAction.success) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: '잘못된 어드민 요청입니다.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { error: 'DB_UNAVAILABLE', message: 'Supabase 연결이 설정되어 있지 않습니다.' },
        { status: 503 }
      );
    }

    const act = parsedAction.data;
    if (act.action === 'VERIFY_ZONE') {
      const { error } = await supabase
        .from('seoul_zones')
        .update({
          zone_name: act.zoneName,
          project_law: act.projectLaw,
          current_stage: act.currentStage,
          rights_cutoff_date: act.rightsCutoffDate || null,
          is_toheoje: act.isToheoje,
          toheoje_scope: act.toheojeScope,
          toheoje_until: act.toheojeUntil || null,
          source_notice_no: act.sourceNoticeNo ?? null,
          verified_status: 'VERIFIED',
        })
        .eq('zone_id', act.zoneId);

      if (error) {
        return NextResponse.json({ error: 'DB_ERROR', message: error.message }, { status: 500 });
      }

      await supabase
        .from('admin_sync_logs')
        .update({ status: 'APPROVED' })
        .eq('linked_zone_id', act.zoneId);

      return NextResponse.json({ ok: true, status: 'VERIFIED' });
    }

    if (act.action === 'DISMISS_ZONE') {
      await supabase
        .from('seoul_zones')
        .update({ verified_status: 'ARCHIVED' })
        .eq('zone_id', act.zoneId);
      await supabase
        .from('admin_sync_logs')
        .update({ status: 'DISMISSED' })
        .eq('linked_zone_id', act.zoneId);
      return NextResponse.json({ ok: true, status: 'ARCHIVED' });
    }

    if (act.action === 'RESOLVE_LOG') {
      await supabase
        .from('admin_sync_logs')
        .update({ status: act.status })
        .eq('log_id', act.logId);
      return NextResponse.json({ ok: true, status: act.status });
    }

    return NextResponse.json({ error: 'UNKNOWN_ACTION' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'ADMIN_SYNC_ERROR', message: '어드민 요청 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
