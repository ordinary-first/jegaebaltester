'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  RefreshCw,
  Scale,
  XCircle,
} from 'lucide-react';

interface DraftZone {
  zone_id: string;
  gu_name: string;
  dong_name: string;
  zone_name: string;
  project_law: 'URBAN_REDEV' | 'MOA_TOWN' | 'PUBLIC_COMPLEX' | 'PRIVATE_COMPLEX';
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

interface SyncLog {
  log_id: number;
  job_type: 'LAW_DIFF' | 'SEOUL_GAZETTE';
  target_ref: string;
  diff_summary: string | null;
  ai_impact_level: 'NO_IMPACT' | 'ACTION_REQUIRED' | 'NEW_ZONE_DRAFT';
  status: 'OPEN' | 'APPROVED' | 'DISMISSED';
  raw_source_url: string | null;
  created_at: string;
}

export default function AdminSyncPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [verifiedCount, setVerifiedCount] = useState(0);
  const [draftZones, setDraftZones] = useState<DraftZone[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [activeTab, setActiveTab] = useState<'drafts' | 'logs'>('drafts');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<DraftZone | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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
        const drafts = (data.draftZones ?? []) as DraftZone[];
        setDraftZones(drafts);
        setSyncLogs((data.syncLogs ?? []) as SyncLog[]);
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
            서울시보 · 국가법령 1클릭 검수 대시보드
          </h1>
          <p className="text-xs text-slate-500 tabular-nums">
            운영자: {adminEmail} · 검증 발행 구역 {verifiedCount}곳 · 미검수 초안 {draftZones.length}건 · OPEN 경보{' '}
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
      <div className="flex gap-2 border-b border-slate-200">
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
          서울시보 AI_DRAFT 검수 ({draftZones.length})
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
