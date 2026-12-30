'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Scale,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  FUNNEL_EVENT_META,
  FUNNEL_EVENT_NAMES,
  type FunnelEventName,
} from '@/lib/analytics/funnelSchema';

interface FunnelWindowSummary {
  counts: Record<FunnelEventName, number>;
  lookupBreakdown: { direct: number; sampleChip: number };
  checkoutBreakdown: { single29k: number; pack3_59k: number };
  topSources: Array<{ source: string; count: number }>;
  totalEvents: number;
}

interface AdminFunnelSummary {
  last7Days: FunnelWindowSummary;
  last30Days: FunnelWindowSummary;
}

interface DraftZone {
  zone_id: string;
  gu_name: string;
  dong_name: string;
  zone_name: string;
  project_law:
    | 'URBAN_REDEV'
    | 'MOA_TOWN'
    | 'PUBLIC_COMPLEX'
    | 'PRIVATE_COMPLEX'
    | 'PROMOTION_DISTRICT'
    | 'NON_REDEV';
  current_stage:
    | 'PRE_CANDIDATE'
    | 'CANDIDATE'
    | 'ZONE_DESIGNATED'
    | 'UNION_OR_TRUST'
    | 'CONTRACTOR_SELECTED'
    | 'PROJECT_APPROVED'
    | 'MGMT_DISPOSAL';
  rights_cutoff_date: string | null;
  is_toheoje: boolean;
  toheoje_scope: 'ALL' | 'ROAD_ONLY' | 'NONE';
  toheoje_until: string | null;
  source_notice_no: string | null;
  source_notice_url: string | null;
  created_at: string;
}

interface ZonePatchDraft {
  patch_id: string;
  target_zone_id: string | null;
  target_zone_name: string;
  gu_name: string | null;
  dong_name: string | null;
  patch_action: 'CREATE_ZONE' | 'UPDATE_META' | 'CANCEL_ZONE';
  source_provider: 'OA_23063_GAZETTE' | 'MOLIT_LH' | 'LAND_SEOUL_TOHEOJE' | 'MANUAL';
  source_notice_no: string;
  source_notice_date: string | null;
  source_notice_url: string | null;
  raw_excerpt: string | null;
  proposed_patch_json: Record<string, unknown>;
  review_status: 'PENDING' | 'APPLIED' | 'DISMISSED';
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface SyncLog {
  log_id: number;
  job_type: 'LAW_DIFF' | 'SEOUL_GAZETTE' | 'MOLIT_NOTICE' | 'TOHEOJE_SYNC' | 'LAYER1_MASTER_SYNC';
  target_ref: string;
  diff_summary: string | null;
  ai_impact_level:
    | 'NO_IMPACT'
    | 'ACTION_REQUIRED'
    | 'NEW_ZONE_DRAFT'
    | 'ZONE_PATCH_DRAFT'
    | 'ZONE_CANCEL_DRAFT'
    | 'SYNC_ERROR';
  status: 'OPEN' | 'APPROVED' | 'DISMISSED';
  raw_source_url: string | null;
  created_at: string;
}

interface AdminOrderRow {
  order_id: string;
  report_id: string | null;
  plan_type: string;
  amount_krw: number;
  status: string;
  redeem_code: string | null;
  total_credits: number;
  remaining_credits: number;
  buyer_email: string | null;
  paid_at: string | null;
  created_at: string;
}

interface AdminReportRow {
  report_id: string;
  full_address: string;
  unit_name: string | null;
  overall_grade: string;
  is_unlocked: boolean;
  created_at: string;
}

export default function AdminSyncPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [verifiedCount, setVerifiedCount] = useState(0);
  const [polygonCount, setPolygonCount] = useState(0);
  const [draftZones, setDraftZones] = useState<DraftZone[]>([]);
  const [patchDrafts, setPatchDrafts] = useState<ZonePatchDraft[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [recentOrders, setRecentOrders] = useState<AdminOrderRow[]>([]);
  const [recentReports, setRecentReports] = useState<AdminReportRow[]>([]);
  const [funnelSummary, setFunnelSummary] = useState<AdminFunnelSummary | null>(null);
  const [funnelRange, setFunnelRange] = useState<'7d' | '30d'>('7d');
  const [activeTab, setActiveTab] = useState<'orders' | 'funnel' | 'patches' | 'drafts' | 'logs'>('orders');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<DraftZone | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [manualReportId, setManualReportId] = useState('');
  const [manualPlanType, setManualPlanType] = useState<'SINGLE_29K' | 'PACK3_59K' | 'UPGRADE_30K'>('SINGLE_29K');
  const [manualBuyerEmail, setManualBuyerEmail] = useState('');

  // 운영자 로그인 폼 상태
  const [loginEmail, setLoginEmail] = useState('');
  const [loginKey, setLoginKey] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/sync');
      if (res.status === 404 || res.status === 401 || res.status === 403) {
        setAuthorized(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setAuthorized(true);
        setAdminEmail(data.adminEmail ?? '');
        setVerifiedCount(data.verifiedZoneCount ?? 0);
        setPolygonCount(data.polygonZoneCount ?? 0);
        const drafts = (data.draftZones ?? []) as DraftZone[];
        setDraftZones(drafts);
        setPatchDrafts((data.patchDrafts ?? []) as ZonePatchDraft[]);
        setSyncLogs((data.syncLogs ?? []) as SyncLog[]);
        setRecentOrders((data.recentOrders ?? []) as AdminOrderRow[]);
        setRecentReports((data.recentReports ?? []) as AdminReportRow[]);
        setFunnelSummary((data.funnelSummary ?? null) as AdminFunnelSummary | null);
        if (drafts[0]) {
          setSelectedZoneId(drafts[0].zone_id);
          setEditForm(drafts[0]);
        } else {
          setSelectedZoneId(null);
          setEditForm(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch('/api/admin/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: loginEmail, adminKey: loginKey }),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoginError(data.message ?? '운영자 인증에 실패했습니다.');
      return;
    }
    void loadDashboard();
  }

  async function handleVerifyZone() {
    if (!editForm) return;
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'VERIFY_ZONE',
          zoneId: editForm.zone_id,
          zoneName: editForm.zone_name,
          projectLaw: editForm.project_law,
          currentStage: editForm.current_stage,
          rightsCutoffDate: editForm.rights_cutoff_date || null,
          isToheoje: editForm.is_toheoje,
          toheojeScope: editForm.toheoje_scope,
          toheojeUntil: editForm.toheoje_until || null,
          sourceNoticeNo: editForm.source_notice_no || null,
        }),
      });
      if (res.ok) {
        setToast(`'${editForm.zone_name}' 구역이 VERIFIED로 발행되었습니다.`);
        await loadDashboard();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDismissZone(zoneId: string) {
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DISMISS_ZONE', zoneId }),
      });
      if (res.ok) {
        setToast('해당 초안을 무시(ARCHIVED) 처리했습니다.');
        await loadDashboard();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApplyPatchDraft(patch: ZonePatchDraft) {
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPLY_PATCH_DRAFT', patchId: patch.patch_id }),
      });
      const data = await res.json();
      if (res.ok) {
        const actionLabel =
          patch.patch_action === 'CANCEL_ZONE'
            ? '구역 해제 반영'
            : patch.patch_action === 'CREATE_ZONE'
              ? '신규 구역 발행'
              : '메타 패치 반영';
        setToast(`'${patch.target_zone_name}' ${actionLabel}이 완료되었습니다.`);
        await loadDashboard();
      } else {
        setToast(data.message ?? '패치 반영에 실패했습니다.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDismissPatchDraft(patchId: string) {
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DISMISS_PATCH_DRAFT', patchId }),
      });
      if (res.ok) {
        setToast('해당 고시 패치 제안을 반려 처리했습니다.');
        await loadDashboard();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResolveLog(logId: number, status: 'APPROVED' | 'DISMISSED') {
    const res = await fetch('/api/admin/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'RESOLVE_LOG', logId, status }),
    });
    if (res.ok) {
      setToast(`로그 #${logId} 상태를 ${status}로 업데이트했습니다.`);
      await loadDashboard();
    }
  }

  async function handleApproveOrder(orderId: string) {
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPROVE_ORDER', orderId }),
      });
      const data = await res.json();
      if (res.ok) {
        setToast(
          `결제 승인 및 리포트 잠금 해제 완료! 전용 리딤 코드: ${data.redeemCode ?? '없음'} (잔여 ${data.remainingCredits ?? 0}건)`
        );
        await loadDashboard();
      } else {
        setToast(data.message ?? '승인 처리에 실패했습니다.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleManualUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!manualReportId.trim()) return;
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'UNLOCK_REPORT',
          reportQuery: manualReportId.trim(),
          planType: manualPlanType,
          buyerEmail: manualBuyerEmail.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setToast(
          `리포트 #${String(data.unlockedReportId ?? '').slice(0, 8)} 잠금 해제 완료! 발급된 열쇠 코드: ${data.redeemCode ?? '없음'} (잔여 ${data.remainingCredits ?? 0}건)`
        );
        setManualReportId('');
        setManualBuyerEmail('');
        await loadDashboard();
      } else {
        setToast(data.message ?? '잠금 해제에 실패했습니다.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${label} 복사 완료: ${text}`);
    } catch {
      setToast(`${label}: ${text}`);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        운영자 동기화 대시보드를 확인하는 중...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                운영자 1클릭 동기화 대시보드
              </h1>
              <p className="text-xs text-slate-500">
                허용된 운영자 이메일(`ADMIN_EMAIL_ALLOWLIST`)과 인증 키로 접속하세요.
              </p>
            </div>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                운영자 이메일
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                운영자 인증 키 (`CRON_SECRET`)
              </label>
              <input
                type="password"
                required
                value={loginKey}
                onChange={(e) => setLoginKey(e.target.value)}
                placeholder="인증 키 입력"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {loginError && (
              <p className="text-xs font-semibold text-red-600">{loginError}</p>
            )}
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              운영자 인증하기
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {/* 상단 요약 바 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">
            하이브리드 구역 DB · 서울시보 · 국가법령 1클릭 검수 대시보드
          </h1>
          <p className="text-xs text-slate-500 tabular-nums">
            운영자: {adminEmail} · 검증 발행(Layer 2) {verifiedCount}곳 · 공간 폴리곤(Layer 1) {polygonCount.toLocaleString()}곳 · 대기 패치{' '}
            {patchDrafts.filter((p) => p.review_status === 'PENDING').length}건 · OPEN 경보{' '}
            {syncLogs.filter((l) => l.status === 'OPEN').length}건
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          새로고침
        </button>
      </div>

      {toast && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {toast}
        </div>
      )}

      {/* 탭 선택 */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-bold cursor-pointer ${
            activeTab === 'orders'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500'
          }`}
        >
          <CreditCard className="h-4 w-4" />
          결제 · 1클릭 잠금 해제 ({recentOrders.filter((o) => o.status === 'PENDING').length} 대기)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('funnel')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-bold cursor-pointer ${
            activeTab === 'funnel'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          전환 퍼널 (8대 지표 · 7일 {funnelSummary?.last7Days.totalEvents ?? 0}건)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('patches')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-bold cursor-pointer ${
            activeTab === 'patches'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500'
          }`}
        >
          <FileText className="h-4 w-4" />
          고시 패치·해제 승인 ({patchDrafts.filter((p) => p.review_status === 'PENDING').length} 대기)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('drafts')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-bold cursor-pointer ${
            activeTab === 'drafts'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500'
          }`}
        >
          <FileText className="h-4 w-4" />
          레거시 초안 ({draftZones.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-bold cursor-pointer ${
            activeTab === 'logs'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500'
          }`}
        >
          <Scale className="h-4 w-4" />
          국가법령 Diff &amp; 동기화 로그 ({syncLogs.length})
        </button>
      </div>

      {/* Tab Patches: Layer 2 고시 패치·해제 1클릭 승인 큐 */}
      {activeTab === 'patches' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-extrabold text-slate-900">
              Layer 2 이벤트 고시 패치 큐 (서울시보 OA-23063 · 국토부 도심공공복합 · 서울시 토허제)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              신규 구역 생성(CREATE_ZONE), 기존 구역 기준일·착공단서·단계·토허제 패치(UPDATE_META), 지정 해제(CANCEL_ZONE) 제안을 원문 발췌와 함께 1클릭으로 반영합니다.
            </p>
          </div>

          {patchDrafts.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 space-y-2">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="font-semibold text-slate-800">
                현재 접수된 Layer 2 고시 패치·해제 제안이 없습니다.
              </p>
              <p className="text-xs">
                평일 18:00 KST · 목요일 14:00 KST 자동 배치 실행 시 신규·변경·해제 고시가 이곳에 적재됩니다.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {patchDrafts.map((p) => {
                const actionBadge =
                  p.patch_action === 'CANCEL_ZONE'
                    ? { label: '구역 지정 해제', cls: 'bg-red-100 text-red-700' }
                    : p.patch_action === 'CREATE_ZONE'
                      ? { label: '신규 구역 생성', cls: 'bg-blue-100 text-blue-800' }
                      : { label: '메타 패치(UPDATE)', cls: 'bg-amber-100 text-amber-800' };
                const providerLabel =
                  p.source_provider === 'OA_23063_GAZETTE'
                    ? '서울시보 OA-23063'
                    : p.source_provider === 'MOLIT_LH'
                      ? '국토부/LH'
                      : p.source_provider === 'LAND_SEOUL_TOHEOJE'
                        ? '서울시 토허제'
                        : '수동 등록';
                const statusBadge =
                  p.review_status === 'APPLIED'
                    ? 'bg-emerald-100 text-emerald-700'
                    : p.review_status === 'DISMISSED'
                      ? 'bg-slate-200 text-slate-600'
                      : 'bg-slate-900 text-white';

                const diffEntries = Object.entries(p.proposed_patch_json ?? {}).filter(
                  ([k, v]) =>
                    v !== null &&
                    v !== undefined &&
                    !['gu_code', 'gu_name', 'dong_name', 'zone_name', 'source_notice_no', 'source_notice_url'].includes(k)
                );

                return (
                  <div
                    key={p.patch_id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`rounded px-2 py-0.5 font-bold ${actionBadge.cls}`}>
                            {actionBadge.label}
                          </span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            {providerLabel}
                          </span>
                          <span className={`rounded px-2 py-0.5 font-bold ${statusBadge}`}>
                            {p.review_status === 'PENDING'
                              ? '승인 대기'
                              : p.review_status === 'APPLIED'
                                ? '반영 완료'
                                : '반려됨'}
                          </span>
                          <span className="text-slate-400 tabular-nums">
                            {p.source_notice_date ?? p.created_at.slice(0, 10)}
                          </span>
                        </div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {p.gu_name ?? ''} {p.dong_name ?? ''} · {p.target_zone_name}
                        </p>
                        <p className="text-xs font-medium text-slate-600">
                          근거 고시: {p.source_notice_no}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {p.source_notice_url && (
                          <a
                            href={p.source_notice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            원문 고시
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {p.review_status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => void handleApplyPatchDraft(p)}
                              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer ${
                                p.patch_action === 'CANCEL_ZONE'
                                  ? 'bg-red-600 hover:bg-red-700'
                                  : 'bg-emerald-600 hover:bg-emerald-700'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {p.patch_action === 'CANCEL_ZONE'
                                ? '해제 반영'
                                : '1클릭 승인·반영'}
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => void handleDismissPatchDraft(p.patch_id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              반려
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {p.raw_excerpt && (
                      <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-700 leading-relaxed">
                        <span className="font-bold text-slate-900">고시 원문 발췌: </span>
                        {p.raw_excerpt}
                      </div>
                    )}

                    {diffEntries.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {diffEntries.map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-slate-700"
                          >
                            <strong>{k}</strong>: {String(v)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab Funnel: Zero-PII 8대 전환 퍼널 요약 */}
      {activeTab === 'funnel' && (() => {
        const win = funnelRange === '7d' ? funnelSummary?.last7Days : funnelSummary?.last30Days;
        const landing = win?.counts.landing_view ?? 0;
        const lookup = win?.counts.free_lookup_submit ?? 0;
        const inspect = win?.counts.inspect_start_view ?? 0;
        const masked = win?.counts.pdf_upload_masked ?? 0;
        const checkout = win?.counts.checkout_click ?? 0;
        const paid = win?.counts.payment_complete ?? 0;
        const pct = (num: number, den: number) =>
          den > 0 ? `${((num / den) * 100).toFixed(1)}%` : '0.0%';

        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Zero-PII 8대 전환 퍼널 계측 요약 (Stage 1: 첫 50건 달성 트래커)
                </h2>
                <p className="text-xs text-slate-500">
                  개인정보·주소 원문 없이 익명 이벤트 건수와 단계별 전환율만 집계합니다.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFunnelRange('7d')}
                  className={`rounded-md px-3 py-1 cursor-pointer ${
                    funnelRange === '7d' ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  최근 7일
                </button>
                <button
                  type="button"
                  onClick={() => setFunnelRange('30d')}
                  className={`rounded-md px-3 py-1 cursor-pointer ${
                    funnelRange === '30d' ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  최근 30일
                </button>
              </div>
            </div>

            {/* 핵심 전환율 KPI 4칸 */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-[11px] font-semibold text-slate-500">방문 → 무료 1차 조회</p>
                <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                  {pct(lookup, landing)}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {lookup} / {landing} (목표 30%+)
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-[11px] font-semibold text-slate-500">정밀 검사 → PDF 마스킹</p>
                <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                  {pct(masked, inspect)}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {masked} / {inspect}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-[11px] font-semibold text-slate-500">결제 클릭 → 결제 완료</p>
                <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                  {pct(paid, checkout)}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {paid} / {checkout}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-[11px] font-semibold text-slate-500">누적 결제 완료 ({funnelRange})</p>
                <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                  {paid}건
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  Stage 1 목표 50건 대비 {Math.min(100, Math.round((paid / 50) * 100))}%
                </p>
              </div>
            </div>

            {/* 8대 이벤트 상세 표 */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 font-bold">단계</th>
                    <th className="px-4 py-2.5 font-bold">지표명</th>
                    <th className="px-4 py-2.5 font-bold text-right">건수</th>
                    <th className="px-4 py-2.5 font-bold text-right">방문 대비</th>
                    <th className="px-4 py-2.5 font-bold">정상 목표 신호</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FUNNEL_EVENT_NAMES.map((name) => {
                    const meta = FUNNEL_EVENT_META[name];
                    const count = win?.counts[name] ?? 0;
                    return (
                      <tr key={name}>
                        <td className="px-4 py-2.5 font-mono text-slate-500">{meta.step}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {meta.label}{' '}
                          <span className="text-[11px] font-normal text-slate-400">({name})</span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-slate-900 tabular-nums">
                          {count.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-600 tabular-nums">
                          {pct(count, landing)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">{meta.targetSignal}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 세부 비중 (조회 방식 · 플랜 선택 · 유입 채널) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h3 className="font-bold text-slate-900">무료 조회 방식 비중</h3>
                <div className="flex justify-between text-slate-600">
                  <span>직접 지번 입력</span>
                  <strong className="text-slate-900 tabular-nums">
                    {win?.lookupBreakdown.direct ?? 0}건
                  </strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>샘플 칩 클릭</span>
                  <strong className="text-slate-900 tabular-nums">
                    {win?.lookupBreakdown.sampleChip ?? 0}건
                  </strong>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h3 className="font-bold text-slate-900">결제 버튼 플랜 선택 비중</h3>
                <div className="flex justify-between text-slate-600">
                  <span>단건 29,000원</span>
                  <strong className="text-slate-900 tabular-nums">
                    {win?.checkoutBreakdown.single29k ?? 0}건
                  </strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>3건 패스 59,000원</span>
                  <strong className="text-slate-900 tabular-nums">
                    {win?.checkoutBreakdown.pack3_59k ?? 0}건
                  </strong>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h3 className="font-bold text-slate-900">상위 유입 채널 (landing_view)</h3>
                {(win?.topSources.length ?? 0) === 0 ? (
                  <p className="text-slate-400">아직 집계된 유입 데이터가 없습니다.</p>
                ) : (
                  win?.topSources.map((src) => (
                    <div key={src.source} className="flex justify-between text-slate-600 gap-2">
                      <span className="truncate">{src.source}</span>
                      <strong className="text-slate-900 tabular-nums shrink-0">
                        {src.count}건
                      </strong>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Tab 0: 결제 주문 1클릭 승인 & 리포트 직접 잠금 해제 (선택 B 모드) */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* 리포트 ID 직접 잠금 해제 & 열쇠 발급 폼 */}
          <form
            onSubmit={handleManualUnlock}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-900" />
              <h2 className="text-sm font-bold text-slate-900">
                손님 리포트 1클릭 직접 잠금 해제 &amp; 3건 패스 열쇠(리딤 코드) 발급
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              래피드 결제 알림을 확인한 뒤 손님이 적은 리포트 ID(앞 8자리만 입력해도 됩니다)를 넣고 버튼을 누르면 즉시 자물쇠가 열립니다.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                required
                value={manualReportId}
                onChange={(e) => setManualReportId(e.target.value)}
                placeholder="리포트 ID (예: 59fd96d7)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <select
                value={manualPlanType}
                onChange={(e) =>
                  setManualPlanType(
                    e.target.value as 'SINGLE_29K' | 'PACK3_59K' | 'UPGRADE_30K'
                  )
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="SINGLE_29K">단건 (29,000원 · 1건)</option>
                <option value="PACK3_59K">3건 60일 패스 (59,000원 · +2건 열쇠)</option>
                <option value="UPGRADE_30K">차액 업그레이드 (30,000원 · +2건 열쇠)</option>
              </select>
              <input
                type="email"
                value={manualBuyerEmail}
                onChange={(e) => setManualBuyerEmail(e.target.value)}
                placeholder="구매자 이메일 (선택)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                <Unlock className="h-3.5 w-3.5" />
                즉시 자물쇠 열기
              </button>
            </div>
          </form>

          {/* 최근 결제 주문 목록 */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              최근 결제 주문 ({recentOrders.length}건)
            </h2>
            {recentOrders.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                아직 생성된 결제 주문이 없습니다.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentOrders.map((o) => (
                  <div
                    key={o.order_id}
                    className="rounded-lg border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 font-bold ${
                            o.status === 'PAID'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {o.status === 'PAID' ? '결제 완료' : '결제 대기'}
                        </span>
                        <span className="font-bold text-slate-900">
                          {o.plan_type} ({o.amount_krw.toLocaleString()}원)
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          잔여 {o.remaining_credits}/{o.total_credits}건
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {o.created_at.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                      <p className="text-slate-600 tabular-nums">
                        리포트: {o.report_id ? `#${o.report_id.slice(0, 8)}` : '미지정'}
                        {o.buyer_email ? ` · 구매자: ${o.buyer_email}` : ''}
                        {o.redeem_code ? ` · 열쇠 코드: ${o.redeem_code}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {o.redeem_code && (
                        <button
                          type="button"
                          onClick={() => void copyText(o.redeem_code!, '열쇠 코드')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          열쇠 복사
                        </button>
                      )}
                      {o.report_id && (
                        <a
                          href={`/report/${o.report_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          리포트 보기
                        </a>
                      )}
                      {o.status !== 'PAID' && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleApproveOrder(o.order_id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Unlock className="h-3.5 w-3.5" />
                          1클릭 승인·열기
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 최근 생성된 리포트 목록 */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              최근 검사 리포트 ({recentReports.length}건)
            </h2>
            <div className="space-y-2">
              {recentReports.map((r) => (
                <div
                  key={r.report_id}
                  className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-bold ${
                          r.is_unlocked
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {r.is_unlocked ? '열림' : '잠김'}
                      </span>
                      <span className="font-bold text-slate-900">
                        {r.full_address} {r.unit_name ?? ''}
                      </span>
                      <span className="text-slate-500">({r.overall_grade})</span>
                    </div>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      ID: #{r.report_id.slice(0, 8)} ({r.report_id}) · {r.created_at.slice(0, 16).replace('T', ' ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/report/${r.report_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      열어보기
                    </a>
                    {!r.is_unlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualReportId(r.report_id);
                          setToast(`리포트 #${r.report_id.slice(0, 8)}이 위 입력창에 채워졌습니다. 플랜 선택 후 [즉시 자물쇠 열기]를 눌러주세요.`);
                        }}
                        className="rounded bg-slate-900 px-2.5 py-1 font-bold text-white hover:bg-slate-800 cursor-pointer"
                      >
                        선택하기
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 1: 데스크탑 50:50 스플릿 뷰 (좌측 원문 PDF/고시 + 우측 편집 폼) */}
      {activeTab === 'drafts' && (
        <>
          {draftZones.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 space-y-2">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="font-semibold text-slate-800">
                현재 미검수 상태(AI_DRAFT)의 서울시보 고시 초안이 없습니다.
              </p>
              <p className="text-xs">
                매주 목요일 14:00 KST 서울시보 크롤러 실행 시 신규 고시가 이곳에 자동 적재됩니다.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* 초안 선택 칩 */}
              <div className="flex flex-wrap gap-2">
                {draftZones.map((z) => (
                  <button
                    key={z.zone_id}
                    type="button"
                    onClick={() => {
                      setSelectedZoneId(z.zone_id);
                      setEditForm(z);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      selectedZoneId === z.zone_id
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {z.gu_name} {z.dong_name} · {z.zone_name}
                  </button>
                ))}
              </div>

              {editForm && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* 좌측 50%: 원문 고시/PDF 뷰어 */}
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col min-h-[540px]">
                    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700">
                      <span>원문 서울시보 고시 뷰어</span>
                      {editForm.source_notice_url && (
                        <a
                          href={editForm.source_notice_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-slate-900 hover:underline"
                        >
                          새 창에서 열기
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    {editForm.source_notice_url ? (
                      <iframe
                        src={editForm.source_notice_url}
                        title="서울시보 고시 원문"
                        className="w-full flex-1 border-0"
                      />
                    ) : (
                      <div className="flex-1 flex items-center justify-center p-6 text-xs text-slate-400">
                        연결된 원문 PDF URL이 없습니다.
                      </div>
                    )}
                  </div>

                  {/* 우측 50%: seoul_zones 검수·편집 폼 */}
                  <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-900">
                      AI 추출 필드 검수 및 VERIFIED 발행
                    </h2>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">구역명</label>
                        <input
                          type="text"
                          value={editForm.zone_name}
                          onChange={(e) =>
                            setEditForm({ ...editForm, zone_name: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            적용 법률
                          </label>
                          <select
                            value={editForm.project_law}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                project_law: e.target.value as DraftZone['project_law'],
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                          >
                            <option value="URBAN_REDEV">URBAN_REDEV (재개발·신통)</option>
                            <option value="MOA_TOWN">MOA_TOWN (모아타운·가로주택)</option>
                            <option value="PUBLIC_COMPLEX">PUBLIC_COMPLEX (도심공공복합)</option>
                            <option value="PRIVATE_COMPLEX">PRIVATE_COMPLEX (민간복합)</option>
                            <option value="PROMOTION_DISTRICT">PROMOTION_DISTRICT (재정비촉진지구)</option>
                            <option value="NON_REDEV">NON_REDEV (비정비사업 · 입주권 비대상)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            현재 사업 단계
                          </label>
                          <select
                            value={editForm.current_stage}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                current_stage: e.target.value as DraftZone['current_stage'],
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                          >
                            <option value="PRE_CANDIDATE">사전검토</option>
                            <option value="CANDIDATE">후보지 선정</option>
                            <option value="ZONE_DESIGNATED">정비구역 지정</option>
                            <option value="UNION_OR_TRUST">조합설립·신탁</option>
                            <option value="CONTRACTOR_SELECTED">시공사 선정</option>
                            <option value="PROJECT_APPROVED">사업시행인가</option>
                            <option value="MGMT_DISPOSAL">관리처분인가</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            권리산정기준일 (YYYY-MM-DD)
                          </label>
                          <input
                            type="text"
                            value={editForm.rights_cutoff_date ?? ''}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                rights_cutoff_date: e.target.value || null,
                              })
                            }
                            placeholder="예: 2026-04-24"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            고시 번호
                          </label>
                          <input
                            type="text"
                            value={editForm.source_notice_no ?? ''}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                source_notice_no: e.target.value || null,
                              })
                            }
                            placeholder="서울시고시 제2026-OOO호"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 items-end">
                        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editForm.is_toheoje}
                            onChange={(e) =>
                              setEditForm({ ...editForm, is_toheoje: e.target.checked })
                            }
                          />
                          <span className="font-semibold">토허제 지정</span>
                        </label>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            토허제 범위
                          </label>
                          <select
                            value={editForm.toheoje_scope}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                toheoje_scope: e.target.value as DraftZone['toheoje_scope'],
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
                          >
                            <option value="ALL">전면(ALL)</option>
                            <option value="ROAD_ONLY">사도한정(ROAD_ONLY)</option>
                            <option value="NONE">없음(NONE)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            만료일
                          </label>
                          <input
                            type="text"
                            value={editForm.toheoje_until ?? ''}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                toheoje_until: e.target.value || null,
                              })
                            }
                            placeholder="2027-06-30"
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleVerifyZone()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        검수 완료 &amp; VERIFIED 발행
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleDismissZone(editForm.zone_id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                      >
                        <XCircle className="h-4 w-4" />
                        무시
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Tab 2: 국가법령 Diff 경보 로그 */}
      {activeTab === 'logs' && (
        <div className="space-y-3">
          {syncLogs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              아직 기록된 법령 Diff 또는 고시 동기화 로그가 없습니다.
            </div>
          ) : (
            syncLogs.map((log) => (
              <div
                key={log.log_id}
                className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-slate-900 px-2 py-0.5 font-bold text-white">
                      {log.job_type}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-bold ${
                        log.ai_impact_level === 'ACTION_REQUIRED'
                          ? 'bg-red-100 text-red-700'
                          : log.ai_impact_level === 'NEW_ZONE_DRAFT'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {log.ai_impact_level}
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {log.created_at.slice(0, 10)} · 상태: {log.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{log.target_ref}</p>
                  {log.diff_summary && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {log.diff_summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {log.raw_source_url && (
                    <a
                      href={log.raw_source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      원문 보기
                    </a>
                  )}
                  {log.status === 'OPEN' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleResolveLog(log.log_id, 'APPROVED')}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                      >
                        확인 완료
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleResolveLog(log.log_id, 'DISMISSED')}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        무시
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
