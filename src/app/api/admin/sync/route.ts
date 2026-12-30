import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ADMIN_SESSION_COOKIE,
  getAllowedAdminEmails,
  getAuthenticatedAdminEmail,
  signAdminEmail,
} from '@/lib/security/adminAuth';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { PLAN_CATALOG } from '@/lib/payment/adapter';
import {
  findOrderById,
  markOrderPaidAndUnlockReport,
} from '@/lib/store/reportStore';
import {
  getAdminFunnelSummary,
  recordServerFunnelEvent,
} from '@/lib/analytics/funnelServer';

const AdminLoginSchema = z.object({
  email: z.string().email('올바른 운영자 이메일을 입력해 주세요.'),
  adminKey: z.string().min(4, '운영자 인증 키를 입력해 주세요.'),
});

const AdminActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('VERIFY_ZONE'),
    zoneId: z.string().uuid(),
    zoneName: z.string().min(2),
    projectLaw: z.enum([
      'URBAN_REDEV',
      'MOA_TOWN',
      'PUBLIC_COMPLEX',
      'PRIVATE_COMPLEX',
      'PROMOTION_DISTRICT',
      'NON_REDEV',
    ]),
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
    baseDateCompareTarget: z
      .enum(['PRESERVATION_REG', 'CONSTRUCTION_START', 'SALE_ACQUISITION', 'UNKNOWN'])
      .optional(),
    hasConstructionStartException: z.boolean().optional(),
    exceptionClauseText: z.string().nullable().optional(),
    isToheoje: z.boolean(),
    toheojeScope: z.enum(['ALL', 'ROAD_ONLY', 'NONE']),
    toheojeUntil: z.string().nullable(),
    toheojeAreaThresholdM2: z.number().nullable().optional(),
    sourceNoticeNo: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal('DISMISS_ZONE'),
    zoneId: z.string().uuid(),
  }),
  z.object({
    action: z.literal('APPLY_PATCH_DRAFT'),
    patchId: z.string().uuid(),
  }),
  z.object({
    action: z.literal('DISMISS_PATCH_DRAFT'),
    patchId: z.string().uuid(),
  }),
  z.object({
    action: z.literal('RESOLVE_LOG'),
    logId: z.number().int(),
    status: z.enum(['APPROVED', 'DISMISSED']),
  }),
  z.object({
    action: z.literal('APPROVE_ORDER'),
    orderId: z.string().uuid(),
  }),
  z.object({
    action: z.literal('UNLOCK_REPORT'),
    reportQuery: z.string().min(6, '리포트 ID(앞 8자리 이상)를 입력해 주세요.').max(64),
    planType: z.enum(['SINGLE_29K', 'PACK3_59K', 'UPGRADE_30K']).default('SINGLE_29K'),
    buyerEmail: z.string().email().optional().or(z.literal('')),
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
      patchDrafts: [],
      syncLogs: [],
      verifiedZoneCount: 0,
      polygonZoneCount: 0,
      recentOrders: [],
      recentReports: [],
      funnelSummary: await getAdminFunnelSummary(),
    });
  }

  const [
    draftsRes,
    patchDraftsRes,
    logsRes,
    verifiedCountRes,
    polygonCountRes,
    ordersRes,
    reportsRes,
    funnelSummary,
  ] = await Promise.all([
    supabase
      .from('seoul_zones')
      .select('*')
      .eq('verified_status', 'AI_DRAFT')
      .order('created_at', { ascending: false }),
    supabase
      .from('zone_patch_drafts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('admin_sync_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('seoul_zones')
      .select('zone_id', { count: 'exact', head: true })
      .eq('verified_status', 'VERIFIED')
      .eq('zone_lifecycle_status', 'ACTIVE'),
    supabase
      .from('seoul_zones')
      .select('zone_id', { count: 'exact', head: true })
      .not('boundary_geom', 'is', null)
      .eq('zone_lifecycle_status', 'ACTIVE'),
    supabase
      .from('orders')
      .select('order_id, report_id, plan_type, amount_krw, status, redeem_code, total_credits, remaining_credits, buyer_email, paid_at, created_at')
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('audit_reports')
      .select('report_id, full_address, unit_name, overall_grade, is_unlocked, created_at')
      .order('created_at', { ascending: false })
      .limit(30),
    getAdminFunnelSummary(),
  ]);

  return NextResponse.json({
    adminEmail,
    draftZones: draftsRes.data ?? [],
    patchDrafts: patchDraftsRes.data ?? [],
    syncLogs: logsRes.data ?? [],
    verifiedZoneCount: verifiedCountRes.count ?? 0,
    polygonZoneCount: polygonCountRes.count ?? 0,
    recentOrders: ordersRes.data ?? [],
    recentReports: reportsRes.data ?? [],
    funnelSummary,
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
          ...(act.baseDateCompareTarget
            ? { base_date_compare_target: act.baseDateCompareTarget }
            : {}),
          ...(typeof act.hasConstructionStartException === 'boolean'
            ? { has_construction_start_exception: act.hasConstructionStartException }
            : {}),
          ...(act.exceptionClauseText !== undefined
            ? { exception_clause_text: act.exceptionClauseText || null }
            : {}),
          is_toheoje: act.isToheoje,
          toheoje_scope: act.toheojeScope,
          toheoje_until: act.toheojeUntil || null,
          ...(act.toheojeAreaThresholdM2 !== undefined
            ? { toheoje_area_threshold_m2: act.toheojeAreaThresholdM2 }
            : {}),
          source_notice_no: act.sourceNoticeNo ?? null,
          verified_status: 'VERIFIED',
          patch_updated_at: new Date().toISOString(),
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

    if (act.action === 'APPLY_PATCH_DRAFT') {
      const { data: draft, error: fetchErr } = await supabase
        .from('zone_patch_drafts')
        .select('*')
        .eq('patch_id', act.patchId)
        .maybeSingle();

      if (fetchErr || !draft) {
        return NextResponse.json(
          { error: 'PATCH_NOT_FOUND', message: '해당 고시 패치 초안을 찾을 수 없습니다.' },
          { status: 404 }
        );
      }

      const patch = (draft.proposed_patch_json ?? {}) as Record<string, unknown>;
      const nowIso = new Date().toISOString();
      let appliedZoneId: string | null = (draft.target_zone_id as string | null) ?? null;

      if (draft.patch_action === 'CANCEL_ZONE' && appliedZoneId) {
        const { error: cancelErr } = await supabase
          .from('seoul_zones')
          .update({
            zone_lifecycle_status: 'CANCELLED',
            verified_status: 'ARCHIVED',
            source_notice_no: String(draft.source_notice_no),
            source_notice_url: (draft.source_notice_url as string | null) ?? null,
            patch_updated_at: nowIso,
          })
          .eq('zone_id', appliedZoneId);

        if (cancelErr) {
          return NextResponse.json({ error: 'DB_ERROR', message: cancelErr.message }, { status: 500 });
        }
      } else if (draft.patch_action === 'UPDATE_META' && appliedZoneId) {
        const updatePayload: Record<string, unknown> = {
          verified_status: 'VERIFIED',
          source_notice_no: String(draft.source_notice_no),
          patch_updated_at: nowIso,
        };
        if (draft.source_notice_url) updatePayload.source_notice_url = draft.source_notice_url;
        const allowedFields = [
          'project_law',
          'current_stage',
          'rights_cutoff_date',
          'base_date_compare_target',
          'has_construction_start_exception',
          'exception_clause_text',
          'is_toheoje',
          'toheoje_scope',
          'toheoje_until',
          'toheoje_area_threshold_m2',
        ] as const;
        for (const key of allowedFields) {
          if (patch[key] !== undefined && patch[key] !== null) {
            updatePayload[key] = patch[key];
          }
        }
        if (patch.base_date_compare_target === 'CONSTRUCTION_START' || patch.has_construction_start_exception === true) {
          updatePayload.cutoff_trigger_type = 'CONSTRUCTION_START_EXEMPTION';
        } else if (patch.base_date_compare_target === 'PRESERVATION_REG') {
          updatePayload.cutoff_trigger_type = 'PRESERVATION_REG';
        }

        const { error: updErr } = await supabase
          .from('seoul_zones')
          .update(updatePayload)
          .eq('zone_id', appliedZoneId);

        if (updErr) {
          return NextResponse.json({ error: 'DB_ERROR', message: updErr.message }, { status: 500 });
        }
      } else {
        // CREATE_ZONE (신규 구역 생성 & VERIFIED 발행)
        const guCode = typeof patch.gu_code === 'string' ? patch.gu_code : null;
        const guName = typeof patch.gu_name === 'string' ? patch.gu_name : (draft.gu_name as string | null);
        const dongName = typeof patch.dong_name === 'string' ? patch.dong_name : (draft.dong_name as string | null);
        if (!guCode || !guName || !dongName) {
          return NextResponse.json(
            { error: 'INVALID_PATCH_PAYLOAD', message: '신규 구역 생성에 필요한 자치구·법정동 코드가 누락되었습니다.' },
            { status: 400 }
          );
        }

        const { data: created, error: insErr } = await supabase
          .from('seoul_zones')
          .insert({
            gu_code: guCode,
            gu_name: guName,
            dong_name: dongName,
            zone_name: String(patch.zone_name ?? draft.target_zone_name),
            project_law: String(patch.project_law ?? 'URBAN_REDEV'),
            current_stage: String(patch.current_stage ?? 'CANDIDATE'),
            rights_cutoff_date: (patch.rights_cutoff_date as string | null) ?? null,
            cutoff_basis_type: patch.rights_cutoff_date ? 'INDIVIDUAL_NOTICE' : null,
            base_date_compare_target: String(patch.base_date_compare_target ?? 'UNKNOWN'),
            has_construction_start_exception: Boolean(patch.has_construction_start_exception),
            exception_clause_text: (patch.exception_clause_text as string | null) ?? null,
            cutoff_trigger_type:
              patch.base_date_compare_target === 'CONSTRUCTION_START'
                ? 'CONSTRUCTION_START_EXEMPTION'
                : 'PRESERVATION_REG',
            is_toheoje: Boolean(patch.is_toheoje),
            toheoje_scope: String(patch.toheoje_scope ?? (patch.is_toheoje ? 'ALL' : 'NONE')),
            toheoje_until: (patch.toheoje_until as string | null) ?? null,
            toheoje_area_threshold_m2:
              typeof patch.toheoje_area_threshold_m2 === 'number'
                ? patch.toheoje_area_threshold_m2
                : patch.is_toheoje
                  ? 6.0
                  : null,
            is_speculative_zone: true,
            source_notice_no: String(draft.source_notice_no),
            source_notice_url: (draft.source_notice_url as string | null) ?? null,
            verified_status: 'VERIFIED',
            zone_lifecycle_status: 'ACTIVE',
            patch_updated_at: nowIso,
          })
          .select('zone_id')
          .single();

        if (insErr || !created) {
          return NextResponse.json(
            { error: 'DB_ERROR', message: insErr?.message ?? '신규 구역 생성에 실패했습니다.' },
            { status: 500 }
          );
        }
        appliedZoneId = created.zone_id as string;
      }

      await supabase
        .from('zone_patch_drafts')
        .update({
          review_status: 'APPLIED',
          target_zone_id: appliedZoneId,
          reviewed_by: adminEmail,
          reviewed_at: nowIso,
        })
        .eq('patch_id', act.patchId);

      await supabase
        .from('admin_sync_logs')
        .update({ status: 'APPROVED' })
        .eq('target_ref', String(draft.source_notice_no));

      return NextResponse.json({
        ok: true,
        status: 'APPLIED',
        patchAction: draft.patch_action,
        zoneId: appliedZoneId,
      });
    }

    if (act.action === 'DISMISS_PATCH_DRAFT') {
      const nowIso = new Date().toISOString();
      await supabase
        .from('zone_patch_drafts')
        .update({
          review_status: 'DISMISSED',
          reviewed_by: adminEmail,
          reviewed_at: nowIso,
        })
        .eq('patch_id', act.patchId);
      return NextResponse.json({ ok: true, status: 'DISMISSED' });
    }

    if (act.action === 'RESOLVE_LOG') {
      await supabase
        .from('admin_sync_logs')
        .update({ status: act.status })
        .eq('log_id', act.logId);
      return NextResponse.json({ ok: true, status: act.status });
    }

    if (act.action === 'APPROVE_ORDER') {
      const order = await findOrderById(act.orderId);
      if (!order) {
        return NextResponse.json(
          { error: 'ORDER_NOT_FOUND', message: '해당 주문을 찾을 수 없습니다.' },
          { status: 404 }
        );
      }

      const result = await markOrderPaidAndUnlockReport({
        externalTxId: order.external_tx_id ?? `MANUAL_${order.order_id}`,
        orderId: order.order_id,
        reportId: order.report_id ?? undefined,
        planType: order.plan_type,
        amountKrw: order.amount_krw,
        provider: 'LATPEED',
        buyerEmail: order.buyer_email ?? undefined,
      });

      if (!result.alreadyProcessed) {
        await recordServerFunnelEvent({
          eventName: 'payment_complete',
          path: '/api/admin/sync',
          meta: {
            provider: 'ADMIN_APPROVE',
            planType: order.plan_type,
            amountKrw: order.amount_krw,
          },
        });
      }

      return NextResponse.json({
        ok: true,
        orderId: result.order.order_id,
        unlockedReportId: result.unlockedReportId,
        redeemCode: result.order.redeem_code,
        remainingCredits: result.order.remaining_credits,
      });
    }

    if (act.action === 'UNLOCK_REPORT') {
      const cleaned = act.reportQuery.trim().replace(/^#/, '');
      const { data: candidates } = await supabase
        .from('audit_reports')
        .select('report_id, full_address, is_unlocked')
        .order('created_at', { ascending: false })
        .limit(100);

      const matched = (candidates ?? []).find(
        (r) =>
          String(r.report_id).toLowerCase() === cleaned.toLowerCase() ||
          String(r.report_id).toLowerCase().startsWith(cleaned.toLowerCase())
      );

      if (!matched) {
        return NextResponse.json(
          {
            error: 'REPORT_NOT_FOUND',
            message: `입력하신 ID(${cleaned})와 일치하는 리포트를 찾지 못했습니다.`,
          },
          { status: 404 }
        );
      }

      const plan = PLAN_CATALOG[act.planType];
      const result = await markOrderPaidAndUnlockReport({
        externalTxId: `MANUAL_${crypto.randomBytes(6).toString('hex')}`,
        reportId: String(matched.report_id),
        planType: act.planType,
        amountKrw: plan.amountKrw,
        provider: 'LATPEED',
        buyerEmail: act.buyerEmail || undefined,
      });

      if (!result.alreadyProcessed) {
        await recordServerFunnelEvent({
          eventName: 'payment_complete',
          path: '/api/admin/sync',
          meta: {
            provider: 'ADMIN_MANUAL_UNLOCK',
            planType: act.planType,
            amountKrw: plan.amountKrw,
          },
        });
      }

      return NextResponse.json({
        ok: true,
        unlockedReportId: result.unlockedReportId,
        redeemCode: result.order.redeem_code,
        remainingCredits: result.order.remaining_credits,
      });
    }

    return NextResponse.json({ error: 'UNKNOWN_ACTION' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'ADMIN_SYNC_ERROR', message: '어드민 요청 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
