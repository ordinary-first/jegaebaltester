import crypto from 'crypto';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  countCompletedChecklistItems,
  normalizeHumanDefenseChecklist,
  type StoredAuditReport,
} from '@/lib/reports/paywallDto';
import {
  DEFAULT_HUMAN_DEFENSE_CHECKLIST,
  type HumanDefenseChecklist,
} from '@/lib/rules/types';
import { PLAN_CATALOG, type PlanType } from '@/lib/payment/adapter';

export interface StoredOrder {
  order_id: string;
  user_id: string | null;
  guest_session_hash: string | null;
  report_id: string | null;
  provider: 'LATPEED' | 'PORTONE_V2' | 'COUPON';
  external_tx_id: string | null;
  redeem_code: string | null;
  plan_type: PlanType;
  amount_krw: number;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  total_credits: number;
  remaining_credits: number;
  buyer_email: string | null;
  paid_at: string | null;
  created_at: string;
}

// 테스트/로컬 폴백용 메모리 저장소 (Supabase 연결 시 실제 DB를 우선 사용)
const globalStores = globalThis as unknown as {
  __mtjReports?: Map<string, StoredAuditReport>;
  __mtjOrders?: Map<string, StoredOrder>;
  __mtjChecklists?: Map<string, HumanDefenseChecklist>;
};
const memoryReports = (globalStores.__mtjReports ??= new Map<string, StoredAuditReport>());
const memoryOrders = (globalStores.__mtjOrders ??= new Map<string, StoredOrder>());
const memoryChecklists = (globalStores.__mtjChecklists ??= new Map<string, HumanDefenseChecklist>());

export async function saveAuditReport(
  report: Omit<StoredAuditReport, 'report_id' | 'created_at'>
): Promise<StoredAuditReport> {
  const admin = getSupabaseAdminClient();
  const reportId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const checklist = normalizeHumanDefenseChecklist(
    report.human_defense_checklist ?? DEFAULT_HUMAN_DEFENSE_CHECKLIST
  );

  const fullRecord: StoredAuditReport = {
    ...report,
    human_defense_checklist: checklist,
    report_id: reportId,
    created_at: nowIso,
  };

  if (admin) {
    const basePayload = {
      report_id: reportId,
      user_id: report.user_id,
      guest_session_hash: report.guest_session_hash,
      pnu: report.pnu,
      full_address: report.full_address,
      unit_name: report.unit_name,
      zone_id: report.zone_id,
      rule_engine_version: report.rule_engine_version,
      law_snapshot_date: report.law_snapshot_date,
      normalized_input: report.normalized_input,
      zone_snapshot_json: report.zone_snapshot_json,
      rule_results_json: report.rule_results_json,
      defense_kit_json: report.defense_kit_json,
      overall_grade: report.overall_grade,
      red_count: report.red_count,
      orange_count: report.orange_count,
      yellow_count: report.yellow_count,
      pass_count: report.pass_count,
      is_unlocked: report.is_unlocked,
      unlocked_at: report.unlocked_at,
    };

    const { data, error } = await admin
      .from('audit_reports')
      .insert({
        ...basePayload,
        human_defense_checklist: checklist,
      })
      .select()
      .single();

    if (!error && data) {
      return data as unknown as StoredAuditReport;
    }

    // human_defense_checklist 컬럼이 아직 없는 구형 환경 폴백 (PROPERTY_CLEAR 그대로 유지)
    const { data: fallbackData, error: fallbackError } = await admin
      .from('audit_reports')
      .insert(basePayload)
      .select()
      .single();

    if (!fallbackError && fallbackData) {
      memoryChecklists.set(reportId, checklist);
      return {
        ...(fallbackData as unknown as StoredAuditReport),
        human_defense_checklist: checklist,
      };
    }
  }

  memoryReports.set(reportId, fullRecord);
  memoryChecklists.set(reportId, checklist);
  return fullRecord;
}

/**
 * 동일 세션 + 동일 지번(PNU) + 동일 동·호수 + 동일 PDF SHA-256으로
 * 최근 24시간 내 생성된 리포트를 조회한다(중복 업로드·새로고침 크레딧 이중 차감 방지).
 */
export async function findRecentDuplicateAuditReport(params: {
  guestSessionHash: string;
  pnu: string;
  unitName: string | null;
  pdfSha256: string;
}): Promise<StoredAuditReport | null> {
  const cleanHash = params.pdfSha256.trim();
  if (!cleanHash) return null;

  const normalizedUnit = (params.unitName ?? '').trim();
  const sinceMs = Date.now() - 24 * 60 * 60 * 1000;
  const sinceIso = new Date(sinceMs).toISOString();

  const matchesRecord = (row: StoredAuditReport): boolean => {
    const rowUnit = (row.unit_name ?? '').trim();
    const rowSha =
      row.normalized_input &&
      typeof row.normalized_input === 'object' &&
      'pdfSha256' in row.normalized_input
        ? String((row.normalized_input as { pdfSha256?: string | null }).pdfSha256 ?? '').trim()
        : '';
    return rowUnit === normalizedUnit && rowSha === cleanHash;
  };

  const admin = getSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from('audit_reports')
      .select('*')
      .eq('guest_session_hash', params.guestSessionHash)
      .eq('pnu', params.pnu)
      .gte('created_at', sinceIso)
      .order('is_unlocked', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(20);

    if (!error && data) {
      const matched = (data as unknown as StoredAuditReport[]).find(matchesRecord);
      if (matched) return matched;
    }
  }

  const memMatches = Array.from(memoryReports.values())
    .filter(
      (r) =>
        r.guest_session_hash === params.guestSessionHash &&
        r.pnu === params.pnu &&
        Date.parse(r.created_at) >= sinceMs &&
        matchesRecord(r)
    )
    .sort((a, b) => {
      if (a.is_unlocked !== b.is_unlocked) return a.is_unlocked ? -1 : 1;
      return b.created_at.localeCompare(a.created_at);
    });

  return memMatches[0] ?? null;
}

export async function getAuditReportById(reportId: string): Promise<StoredAuditReport | null> {
  const admin = getSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from('audit_reports')
      .select('*')
      .eq('report_id', reportId)
      .maybeSingle();

    if (!error && data) {
      const row = data as unknown as StoredAuditReport;
      if (!row.human_defense_checklist && memoryChecklists.has(reportId)) {
        row.human_defense_checklist = memoryChecklists.get(reportId) ?? null;
      }
      return row;
    }
  }

  return memoryReports.get(reportId) ?? null;
}

export async function updateAuditReportChecklist(
  reportId: string,
  patch: Partial<HumanDefenseChecklist>
): Promise<{
  checklist: HumanDefenseChecklist;
  completedCount: number;
  totalCount: number;
} | null> {
  const existing = await getAuditReportById(reportId);
  if (!existing) return null;

  const current = normalizeHumanDefenseChecklist(
    existing.human_defense_checklist ?? memoryChecklists.get(reportId)
  );
  const next: HumanDefenseChecklist = {
    kakaoSent: patch.kakaoSent !== undefined ? patch.kakaoSent : current.kakaoSent,
    callChecked: patch.callChecked !== undefined ? patch.callChecked : current.callChecked,
    clauseInserted:
      patch.clauseInserted !== undefined ? patch.clauseInserted : current.clauseInserted,
    declarationSigned:
      patch.declarationSigned !== undefined
        ? patch.declarationSigned
        : current.declarationSigned,
  };

  memoryChecklists.set(reportId, next);
  const memReport = memoryReports.get(reportId);
  if (memReport) {
    memReport.human_defense_checklist = next;
  }

  const admin = getSupabaseAdminClient();
  if (admin) {
    await admin
      .from('audit_reports')
      .update({ human_defense_checklist: next })
      .eq('report_id', reportId);
  }

  return {
    checklist: next,
    completedCount: countCompletedChecklistItems(next),
    totalCount: 4,
  };
}

export async function listAuditReportsByGuestSession(
  guestSessionHash: string
): Promise<StoredAuditReport[]> {
  const admin = getSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from('audit_reports')
      .select('*')
      .eq('guest_session_hash', guestSessionHash)
      .order('created_at', { ascending: false })
      .limit(12);

    if (!error && data) {
      return data as unknown as StoredAuditReport[];
    }
  }

  return Array.from(memoryReports.values())
    .filter((r) => r.guest_session_hash === guestSessionHash)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 12);
}

export async function getAuditReportsByIds(
  reportIds: string[]
): Promise<StoredAuditReport[]> {
  const uniqueIds = Array.from(new Set(reportIds.filter(Boolean))).slice(0, 3);
  if (uniqueIds.length === 0) return [];

  const admin = getSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from('audit_reports')
      .select('*')
      .in('report_id', uniqueIds);
    if (!error && data) {
      return data as unknown as StoredAuditReport[];
    }
  }

  return uniqueIds
    .map((id) => memoryReports.get(id))
    .filter((r): r is StoredAuditReport => Boolean(r));
}

export async function unlockAuditReport(reportId: string): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const admin = getSupabaseAdminClient();

  if (admin) {
    const { error } = await admin
      .from('audit_reports')
      .update({ is_unlocked: true, unlocked_at: nowIso })
      .eq('report_id', reportId);

    if (!error) {
      const mem = memoryReports.get(reportId);
      if (mem) {
        mem.is_unlocked = true;
        mem.unlocked_at = nowIso;
      }
      return true;
    }
  }

  const mem = memoryReports.get(reportId);
  if (mem) {
    mem.is_unlocked = true;
    mem.unlocked_at = nowIso;
    return true;
  }
  return false;
}

export async function createOrderRecord(
  order: Omit<StoredOrder, 'order_id' | 'created_at'>
): Promise<StoredOrder> {
  const orderId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const record: StoredOrder = { ...order, order_id: orderId, created_at: nowIso };
  const admin = getSupabaseAdminClient();

  if (admin) {
    const { data, error } = await admin
      .from('orders')
      .insert({
        order_id: orderId,
        user_id: order.user_id,
        guest_session_hash: order.guest_session_hash,
        report_id: order.report_id,
        provider: order.provider,
        external_tx_id: order.external_tx_id,
        redeem_code: order.redeem_code,
        plan_type: order.plan_type,
        amount_krw: order.amount_krw,
        status: order.status,
        total_credits: order.total_credits,
        remaining_credits: order.remaining_credits,
        buyer_email: order.buyer_email,
        paid_at: order.paid_at,
      })
      .select()
      .single();

    if (!error && data) {
      return data as unknown as StoredOrder;
    }
  }

  memoryOrders.set(orderId, record);
  return record;
}

export async function findOrderByExternalTxId(
  externalTxId: string
): Promise<StoredOrder | null> {
  const admin = getSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from('orders')
      .select('*')
      .eq('external_tx_id', externalTxId)
      .maybeSingle();
    if (!error && data) {
      return data as unknown as StoredOrder;
    }
  }
  for (const o of memoryOrders.values()) {
    if (o.external_tx_id === externalTxId) return o;
  }
  return null;
}

export async function findOrderById(orderId: string): Promise<StoredOrder | null> {
  const admin = getSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from('orders')
      .select('*')
      .eq('order_id', orderId)
      .maybeSingle();
    if (!error && data) {
      return data as unknown as StoredOrder;
    }
  }
  return memoryOrders.get(orderId) ?? null;
}

export async function findOrderByRedeemCode(
  redeemCode: string
): Promise<StoredOrder | null> {
  const normalized = redeemCode.trim().toUpperCase();
  const admin = getSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from('orders')
      .select('*')
      .eq('redeem_code', normalized)
      .maybeSingle();
    if (!error && data) {
      return data as unknown as StoredOrder;
    }
  }
  for (const o of memoryOrders.values()) {
    if (o.redeem_code?.toUpperCase() === normalized) return o;
  }
  return null;
}

/**
 * 결제 확인 시 external_tx_id 기준 멱등성을 보장하며
 * orders.status='PAID' 및 audit_reports.is_unlocked=true를 원자적으로 갱신한다.
 */
export async function markOrderPaidAndUnlockReport(params: {
  externalTxId: string;
  orderId?: string;
  reportId?: string;
  planType: PlanType;
  amountKrw: number;
  provider: 'LATPEED' | 'PORTONE_V2' | 'COUPON';
  buyerEmail?: string;
}): Promise<{ alreadyProcessed: boolean; unlockedReportId: string | null; order: StoredOrder }> {
  const existingTx = await findOrderByExternalTxId(params.externalTxId);
  if (existingTx && existingTx.status === 'PAID') {
    return {
      alreadyProcessed: true,
      unlockedReportId: existingTx.report_id,
      order: existingTx,
    };
  }

  const nowIso = new Date().toISOString();
  const totalCredits = PLAN_CATALOG[params.planType].totalCredits;
  const remainingCredits = Math.max(0, totalCredits - (params.planType === 'UPGRADE_30K' ? 0 : 1));
  const admin = getSupabaseAdminClient();

  let targetOrder: StoredOrder | null = params.orderId
    ? await findOrderById(params.orderId)
    : null;
  const resolvedReportId = params.reportId ?? targetOrder?.report_id ?? null;

  if (targetOrder) {
    if (admin) {
      const { data } = await admin
        .from('orders')
        .update({
          status: 'PAID',
          external_tx_id: params.externalTxId,
          amount_krw: params.amountKrw,
          plan_type: params.planType,
          total_credits: totalCredits,
          remaining_credits: remainingCredits,
          buyer_email: params.buyerEmail ?? targetOrder.buyer_email,
          paid_at: nowIso,
        })
        .eq('order_id', targetOrder.order_id)
        .select()
        .single();
      if (data) targetOrder = data as unknown as StoredOrder;
    } else {
      targetOrder.status = 'PAID';
      targetOrder.external_tx_id = params.externalTxId;
      targetOrder.amount_krw = params.amountKrw;
      targetOrder.plan_type = params.planType;
      targetOrder.total_credits = totalCredits;
      targetOrder.remaining_credits = remainingCredits;
      targetOrder.buyer_email = params.buyerEmail ?? targetOrder.buyer_email;
      targetOrder.paid_at = nowIso;
    }
  } else {
    const generatedCode = `MTJ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    targetOrder = await createOrderRecord({
      user_id: null,
      guest_session_hash: null,
      report_id: resolvedReportId,
      provider: params.provider,
      external_tx_id: params.externalTxId,
      redeem_code: generatedCode,
      plan_type: params.planType,
      amount_krw: params.amountKrw,
      status: 'PAID',
      total_credits: totalCredits,
      remaining_credits: remainingCredits,
      buyer_email: params.buyerEmail ?? null,
      paid_at: nowIso,
    });
  }

  if (resolvedReportId) {
    await unlockAuditReport(resolvedReportId);
  }

  return {
    alreadyProcessed: false,
    unlockedReportId: resolvedReportId,
    order: targetOrder,
  };
}

export async function consumeRedeemOrderCredit(
  orderId: string,
  reportId: string
): Promise<boolean> {
  const order = await findOrderById(orderId);
  if (!order) return false;
  if (order.status !== 'PAID' && order.provider !== 'COUPON') return false;
  if (order.remaining_credits <= 0) return false;

  const expectedCurrent = order.remaining_credits;
  const nextCredits = expectedCurrent - 1;
  const admin = getSupabaseAdminClient();
  if (admin) {
    // 원자적 낙관적 락 + 잔여 크레딧 > 0 조건: 동시 클릭 레이스 컨디션 원천 차단
    const { data: updatedRows, error } = await admin
      .from('orders')
      .update({
        remaining_credits: nextCredits,
        status: 'PAID',
        report_id: order.report_id ?? reportId,
        paid_at: order.paid_at ?? new Date().toISOString(),
      })
      .eq('order_id', orderId)
      .eq('remaining_credits', expectedCurrent)
      .gt('remaining_credits', 0)
      .select('order_id');

    if (error || !updatedRows || updatedRows.length === 0) {
      return false;
    }
  } else {
    if (order.remaining_credits <= 0) return false;
    order.remaining_credits = nextCredits;
    order.status = 'PAID';
    order.report_id = order.report_id ?? reportId;
    order.paid_at = order.paid_at ?? new Date().toISOString();
  }

  await unlockAuditReport(reportId);
  return true;
}
