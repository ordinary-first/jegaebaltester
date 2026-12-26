'use client';

import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Check,
  CheckSquare,
  Copy,
  FileText,
  Home,
  Lock,
  MessageSquare,
  PhoneCall,
  Printer,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Square,
  UserCheck,
} from 'lucide-react';
import type {
  HumanDefenseChecklist,
  OverallGrade,
  RuleCounts,
} from '@/lib/rules/types';

interface OutcomeCounts {
  cashLiquidationCount: number;
  mergedAllocationCount: number;
  partialLiquidationCount: number;
}

interface DualShieldHeaderProps {
  reportId: string;
  address: string;
  unitName: string | null;
  guName: string;
  zoneName: string;
  lawSnapshotDate: string;
  ruleEngineVersion: string;
  overallGrade: OverallGrade;
  counts: RuleCounts;
  outcomeCounts: OutcomeCounts;
  initialChecklist: HumanDefenseChecklist;
  allClausesText: string;
  defaultKakaoText: string;
}

type ChecklistKey = keyof HumanDefenseChecklist;

const STAGE1_CONFIG: Record<
  OverallGrade,
  {
    badge: string;
    title: string;
    desc: string;
    borderClass: string;
    bgClass: string;
    textClass: string;
  }
> = {
  RED: {
    badge: '🔴 물건 위험 검출 (가계약 보류)',
    title: `치명적 청산·합산 위험 ${''}`,
    desc: '등기부·건축물대장·서울시보 기준 집 자체에서 치명적 위험 신호가 발견되었습니다.',
    borderClass: 'border-red-300',
    bgClass: 'bg-red-50/70',
    textClass: 'text-[#DC2626]',
  },
  ORANGE: {
    badge: '🟠 물건 예외·구청 확인 필요',
    title: '현장·구청 서류 검증 필수',
    desc: '구역 예외 요건이나 경계·서류 대조가 필요한 신호가 감지되었습니다.',
    borderClass: 'border-orange-300',
    bgClass: 'bg-orange-50/70',
    textClass: 'text-[#EA580C]',
  },
  YELLOW: {
    badge: '🟡 대출·하자 주의',
    title: '대출·감평·하자 조건 점검 필요',
    desc: '치명적 결격은 미검출이나 대출·위반·하자 주의 신호를 확인해야 합니다.',
    borderClass: 'border-yellow-300',
    bgClass: 'bg-yellow-50/70',
    textClass: 'text-yellow-800',
  },
  PROPERTY_CLEAR: {
    badge: '🔵 1단계 집 검사 통과 (2단계 집주인 확인 필수)',
    title: '공부상 17대 결격 신호 0건',
    desc: '등기부·건축물대장·서울시보 기준 집 자체의 청산 신호는 없습니다. 반드시 우측 2단계 집주인 확인을 완료하세요.',
    borderClass: 'border-blue-300',
    bgClass: 'bg-blue-50/70',
    textClass: 'text-[#1D4ED8]',
  },
};

export default function DualShieldHeader({
  reportId,
  address,
  unitName,
  guName,
  zoneName,
  lawSnapshotDate,
  ruleEngineVersion,
  overallGrade,
  counts,
  outcomeCounts,
  initialChecklist,
  allClausesText,
  defaultKakaoText,
}: DualShieldHeaderProps) {
  const storageKey = `mtj_checklist_${reportId}`;
  const [checklist, setChecklist] = useState<HumanDefenseChecklist>(initialChecklist);
  const [savingKey, setSavingKey] = useState<ChecklistKey | null>(null);
  const [copiedAction, setCopiedAction] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // 원격 DB 0004 적용 전에도 같은 브라우저에서 체크 상태를 유지하기 위한 로컬 복원 보조
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<HumanDefenseChecklist>;
      setChecklist((prev) => ({
        kakaoSent: Boolean(prev.kakaoSent || parsed.kakaoSent),
        callChecked: Boolean(prev.callChecked || parsed.callChecked),
        clauseInserted: Boolean(prev.clauseInserted || parsed.clauseInserted),
        declarationSigned: Boolean(prev.declarationSigned || parsed.declarationSigned),
      }));
    } catch {
      // localStorage 미지원 환경 무시
    }
  }, [storageKey]);

  const completedCount =
    (checklist.kakaoSent ? 1 : 0) +
    (checklist.callChecked ? 1 : 0) +
    (checklist.clauseInserted ? 1 : 0) +
    (checklist.declarationSigned ? 1 : 0);
  const progressPercent = Math.round((completedCount / 4) * 100);
  const isRedBlocked = overallGrade === 'RED';
  const stage1 = STAGE1_CONFIG[overallGrade];

  async function toggleChecklist(key: ChecklistKey) {
    if (isRedBlocked) return;
    const nextValue = !checklist[key];
    const nextChecklist: HumanDefenseChecklist = { ...checklist, [key]: nextValue };

    setChecklist(nextChecklist);
    setSavingKey(key);
    setStatusNotice(null);

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextChecklist));
    } catch {
      // 무시
    }

    try {
      const res = await fetch(`/api/reports/${reportId}/checklist`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: nextValue }),
      });
      if (res.ok) {
        const data = (await res.json()) as { checklist?: HumanDefenseChecklist };
        if (data.checklist) {
          setChecklist(data.checklist);
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(data.checklist));
          } catch {
            // 무시
          }
        }
      }
    } catch {
      setStatusNotice('네트워크가 불안정해 브라우저에 임시 저장되었습니다.');
    } finally {
      setSavingKey(null);
    }
  }

  async function copyQuickText(actionId: string, text: string, scrollTargetId?: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAction(actionId);
      setTimeout(() => setCopiedAction(null), 2000);
    } catch {
      if (scrollTargetId) {
        document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }

  const checklistRows: Array<{
    key: ChecklistKey;
    index: number;
    label: string;
    subLabel: string;
    actionLabel: string;
    actionId: string;
    icon: typeof MessageSquare;
    onAction: () => void;
  }> = [
    {
      key: 'kakaoSent',
      index: 1,
      label: "중개사에게 '재산세 서류' 요청 카톡 보내기",
      subLabel: `${guName} 과세증명서·등본 확인 요청`,
      actionLabel: copiedAction === 'kakao' ? '복사됨' : '카톡 복사',
      actionId: 'kakao',
      icon: MessageSquare,
      onAction: () => {
        void copyQuickText('kakao', defaultKakaoText, 'kakao-request-kit');
        document.getElementById('kakao-request-kit')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      key: 'callChecked',
      index: 2,
      label: '조합/구청 30초 전화 확인 (분양신청·다물권)',
      subLabel: `${guName}청 주거정비과·조합 사무실 확인`,
      actionLabel: '대본 열기',
      actionId: 'script',
      icon: PhoneCall,
      onAction: () => {
        document.getElementById('defense-kit-section')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      key: 'clauseInserted',
      index: 3,
      label: "계약서 '거짓말 탐지기' 안전 특약 넣기",
      subLabel: '숨은 집 귀책 시 계약 해제·전액 반환 특약',
      actionLabel: copiedAction === 'clause' ? '복사됨' : '특약 복사',
      actionId: 'clause',
      icon: Shield,
      onAction: () => {
        void copyQuickText('clause', allClausesText, 'defense-kit-section');
      },
    },
    {
      key: 'declarationSigned',
      index: 4,
      label: '집주인 직접 도장 찍는 확인서(도시정비법 제122조)',
      subLabel: '"이 동네에 집 1채뿐" 매도인·중개사 날인',
      actionLabel: 'PDF 인쇄',
      actionId: 'print',
      icon: Printer,
      onAction: () => {
        window.print();
      },
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden print-break-inside-avoid">
      {/* 최상단 물건 식별 바 */}
      <div className="bg-[#0B1220] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold text-slate-300">
            [물딱지검사기 듀얼 실드 리포트] {zoneName}
          </p>
          <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-white">
            {address} {unitName ?? ''}
          </h1>
        </div>
        <div className="text-[11px] text-slate-300 font-mono-num">
          기준 스냅샷: {lawSnapshotDate} 서울시보 · Rule Engine {ruleEngineVersion}
        </div>
      </div>

      {/* RED 검출 시 최우선 경고 배너 (명세서 4절 예외 UI) */}
      {isRedBlocked && (
        <div className="border-b border-red-300 bg-[#DC2626] px-5 py-3.5 text-white flex items-start gap-2.5">
          <AlertOctagon className="h-5 w-5 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-extrabold leading-snug">
            🔴 1단계 집 자체에서 치명적 위험({counts.red}건)이 발견되었습니다 — 2단계 집주인 확인을 할 필요도 없이 가계약을 즉시 보류하세요.
          </p>
        </div>
      )}

      {/* 50:50 듀얼 실드 헤더 (좌: 1단계 집 X-ray / 우: 2단계 집주인 방어) */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        {/* 좌측: 1단계 집(물건) X-ray */}
        <div className={`p-5 space-y-3.5 ${stage1.bgClass}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Home className="h-4 w-4 text-slate-700" />
              1단계: 집(물건) X-ray (완료)
            </span>
            <span className="rounded-full bg-white/90 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
              100% 자동 판독
            </span>
          </div>

          <div className="space-y-1">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border bg-white px-2.5 py-1 text-xs font-extrabold ${stage1.borderClass} ${stage1.textClass}`}
            >
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              {stage1.badge}
            </span>
            <h2 className={`pt-1 text-base sm:text-lg font-extrabold ${stage1.textClass}`}>
              {overallGrade === 'RED'
                ? `치명적 위험(RED) ${counts.red}건 포함 총 ${counts.red + counts.orange + counts.yellow}건 감지`
                : stage1.title}
            </h2>
            <p className="text-xs text-slate-700 leading-relaxed">{stage1.desc}</p>
          </div>

          {/* 4칸 카운터 */}
          <div className="grid grid-cols-4 gap-2 font-mono-num">
            <div className="rounded-lg border border-red-200 bg-white py-2 text-center">
              <p className="text-[10px] font-bold text-[#DC2626]">RED</p>
              <p className="text-lg font-extrabold text-[#DC2626]">{counts.red}</p>
            </div>
            <div className="rounded-lg border border-orange-200 bg-white py-2 text-center">
              <p className="text-[10px] font-bold text-[#EA580C]">ORANGE</p>
              <p className="text-lg font-extrabold text-[#EA580C]">{counts.orange}</p>
            </div>
            <div className="rounded-lg border border-yellow-200 bg-white py-2 text-center">
              <p className="text-[10px] font-bold text-yellow-800">YELLOW</p>
              <p className="text-lg font-extrabold text-yellow-600">{counts.yellow}</p>
            </div>
            <div className="rounded-lg border border-blue-200 bg-white py-2 text-center">
              <p className="text-[10px] font-bold text-[#1D4ED8]">미검출</p>
              <p className="text-lg font-extrabold text-[#1D4ED8]">{counts.pass}</p>
            </div>
          </div>
        </div>

        {/* 우측: 2단계 집주인 방어 (현장 필수) */}
        <div
          className={`p-5 space-y-3.5 ${
            isRedBlocked
              ? 'bg-slate-100/90 opacity-70'
              : completedCount === 4
                ? 'bg-emerald-50/70'
                : 'bg-amber-50/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <UserCheck className="h-4 w-4 text-slate-700" />
              2단계: 집주인 방어 (현장 필수)
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                isRedBlocked
                  ? 'bg-slate-300 text-slate-700'
                  : completedCount === 4
                    ? 'bg-[#059669] text-white'
                    : 'bg-amber-200 text-amber-950'
              }`}
            >
              {isRedBlocked
                ? '🔒 1단계 RED로 잠김'
                : completedCount === 4
                  ? '🛡️ 2단계 방어 완료 (4/4)'
                  : `🛡️ 방어 진행 중 (${completedCount}/4)`}
            </span>
          </div>

          {isRedBlocked ? (
            <div className="rounded-xl border border-slate-300 bg-white/80 p-4 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <Lock className="h-4 w-4 text-[#DC2626]" />
                1단계 집 자체 위험으로 2단계 현장 체크 비활성화됨
              </div>
              <p className="leading-relaxed">
                집 자체에서 치명적 위험 신호가 감지된 상태에서는 집주인 서류를 확인하더라도 입주권 자격이 회복되지 않는 경우가 많습니다. 아래 17대 상세 판정과 구청 대본부터 먼저 확인하세요.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className={completedCount === 4 ? 'text-[#059669]' : 'text-amber-900'}>
                    {completedCount === 4
                      ? '계약 현장 4단계 집주인 방어를 모두 마쳤습니다'
                      : `방어 체크 진행률: ${completedCount} / 4 완료`}
                  </span>
                  <span className="font-mono-num text-slate-700">{progressPercent}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      completedCount === 4 ? 'bg-[#059669]' : 'bg-[#1D4ED8]'
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed">
                <strong>등기부에 안 나오는 &lsquo;집주인의 숨은 집(다물권자)&rsquo;</strong>은 전산 조회가 불가능하므로, 계약금 송금 전 아래 4단계 현장 무기를 반드시 순서대로 실행하세요.
              </p>

              {completedCount === 4 && (
                <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2 flex items-center gap-2 text-xs font-bold text-emerald-800">
                  <ShieldCheck className="h-4 w-4 text-[#059669] shrink-0" />
                  1단계 집 X-ray + 2단계 집주인 방어 프로토콜 4/4 완료!
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* v2.0 결과 유형 3분화 배지 스트립 (쉬운 말 병기) */}
      <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div
          className={`rounded-lg border px-3 py-2 flex items-center justify-between ${
            outcomeCounts.cashLiquidationCount > 0
              ? 'border-red-300 bg-red-50 text-red-900'
              : 'border-slate-200 bg-white text-slate-500'
          }`}
        >
          <span className="font-bold">현금만 받고 끝나는 위험 (현금청산)</span>
          <span className="font-extrabold font-mono-num">
            {outcomeCounts.cashLiquidationCount}건
          </span>
        </div>
        <div
          className={`rounded-lg border px-3 py-2 flex items-center justify-between ${
            outcomeCounts.mergedAllocationCount > 0
              ? 'border-purple-300 bg-purple-50 text-purple-900'
              : 'border-slate-200 bg-white text-slate-500'
          }`}
        >
          <span className="font-bold">집주인과 1채 나눠 쓰는 위험 (합산 분양)</span>
          <span className="font-extrabold font-mono-num">
            {outcomeCounts.mergedAllocationCount}건
          </span>
        </div>
        <div
          className={`rounded-lg border px-3 py-2 flex items-center justify-between ${
            outcomeCounts.partialLiquidationCount > 0
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-white text-slate-500'
          }`}
        >
          <span className="font-bold">일부 지분 청산 위험</span>
          <span className="font-extrabold font-mono-num">
            {outcomeCounts.partialLiquidationCount}건
          </span>
        </div>
      </div>

      {/* 하단 계약 당일 4단계 체크모드 바 */}
      {!isRedBlocked && (
        <div className="border-t border-slate-200 bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-extrabold text-slate-900">
              👇 계약금 송금 전, 아래 4개 버튼만 순서대로 눌러 완료 체크하세요
            </p>
            {statusNotice && (
              <span className="text-[11px] font-medium text-amber-700">{statusNotice}</span>
            )}
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
            {checklistRows.map((row) => {
              const checked = checklist[row.key];
              const ActionIcon = row.icon;
              return (
                <div
                  key={row.key}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-3 transition-colors ${
                    checked ? 'bg-emerald-50/40' : ''
                  }`}
                >
                  <button
                    type="button"
                    disabled={savingKey === row.key}
                    onClick={() => void toggleChecklist(row.key)}
                    className="flex items-start gap-2.5 text-left cursor-pointer min-w-0"
                  >
                    {checked ? (
                      <CheckSquare className="h-5 w-5 text-[#059669] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-xs sm:text-sm font-bold ${
                          checked ? 'line-through text-slate-500' : 'text-slate-900'
                        }`}
                      >
                        {row.index}. {row.label}
                      </p>
                      <p className="text-[11px] text-slate-500">{row.subLabel}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={row.onAction}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-slate-900 hover:bg-slate-50 shrink-0 cursor-pointer no-print"
                  >
                    {copiedAction === row.actionId ? (
                      <Check className="h-3.5 w-3.5 text-[#059669]" />
                    ) : row.actionId === 'kakao' || row.actionId === 'clause' ? (
                      <Copy className="h-3.5 w-3.5 text-slate-600" />
                    ) : (
                      <ActionIcon className="h-3.5 w-3.5 text-slate-600" />
                    )}
                    {row.actionLabel}
                  </button>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            체크한 진행 상태는 현재 리포트에 자동 저장되어 계약 당일 스마트폰에서도 그대로 이어서 확인할 수 있습니다.
          </p>
        </div>
      )}
    </section>
  );
}
