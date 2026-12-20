'use client';

import { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import type { OutcomeType, RuleResult, Severity } from '@/lib/rules/types';

const OUTCOME_BADGE_META: Record<
  Exclude<OutcomeType, 'NONE'>,
  { label: string; className: string }
> = {
  CASH_LIQUIDATION: {
    label: '현금청산 위험 (권리 0)',
    className: 'border-red-300 bg-red-100 text-red-800',
  },
  MERGED_ALLOCATION: {
    label: '합산 분양 위험 (N명→1채 공유)',
    className: 'border-purple-300 bg-purple-100 text-purple-800',
  },
  PARTIAL_LIQUIDATION: {
    label: '일부 지분 청산 위험',
    className: 'border-amber-300 bg-amber-100 text-amber-900',
  },
  CASH_OR_MERGED: {
    label: '현금청산·합산 분양 위험',
    className: 'border-red-300 bg-rose-100 text-rose-800',
  },
  PROJECT_RISK: {
    label: '구역·조건 주의',
    className: 'border-yellow-300 bg-yellow-100 text-yellow-900',
  },
  CHECK_REQUIRED: {
    label: '구청·조합 확인 필수',
    className: 'border-orange-300 bg-orange-100 text-orange-800',
  },
};

const SEVERITY_STYLE: Record<
  Severity,
  { badgeBg: string; cardBorder: string; cardBg: string; text: string; label: string }
> = {
  RED: {
    badgeBg: 'bg-red-600 text-white',
    cardBorder: 'border-red-300',
    cardBg: 'bg-red-50/60',
    text: 'text-red-700',
    label: 'RED · 치명적 위험',
  },
  ORANGE: {
    badgeBg: 'bg-orange-600 text-white',
    cardBorder: 'border-orange-300',
    cardBg: 'bg-orange-50/60',
    text: 'text-orange-700',
    label: 'ORANGE · 구청 확인 필수',
  },
  YELLOW: {
    badgeBg: 'bg-yellow-600 text-white',
    cardBorder: 'border-yellow-300',
    cardBg: 'bg-yellow-50/60',
    text: 'text-yellow-800',
    label: 'YELLOW · 조건·하자 주의',
  },
  PASS: {
    badgeBg: 'bg-emerald-600 text-white',
    cardBorder: 'border-slate-200',
    cardBg: 'bg-white',
    text: 'text-emerald-700',
    label: 'PASS · 위험 미검출',
  },
};

export default function RuleResultAccordion({ results }: { results: RuleResult[] }) {
  // 스펙: RED와 ORANGE는 기본 펼침, YELLOW·PASS는 기본 접힘
  const [openIds, setOpenIds] = useState<Set<string>>(
    () =>
      new Set(
        results
          .filter((r) => r.severity === 'RED' || r.severity === 'ORANGE')
          .map((r) => r.ruleId)
      )
  );

  function toggle(ruleId: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(ruleId)) next.delete(ruleId);
      else next.add(ruleId);
      return next;
    });
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">
          {results.length}대 결정론적 물딱지 판정표 (심각도순)
        </h2>
        <div className="flex gap-2 no-print">
          <button
            type="button"
            onClick={() => setOpenIds(new Set(results.map((r) => r.ruleId)))}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            전체 펼치기
          </button>
          <span className="text-slate-300">|</span>
          <button
            type="button"
            onClick={() => setOpenIds(new Set())}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            전체 접기
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {results.map((rule) => {
          const style = SEVERITY_STYLE[rule.severity];
          const isOpen = openIds.has(rule.ruleId);
          const outcomeMeta =
            rule.severity !== 'PASS' && rule.outcomeType && rule.outcomeType !== 'NONE'
              ? OUTCOME_BADGE_META[rule.outcomeType]
              : null;

          return (
            <article
              key={rule.ruleId}
              className={`rounded-xl border ${style.cardBorder} ${style.cardBg} overflow-hidden print-break-inside-avoid`}
            >
              <button
                type="button"
                onClick={() => toggle(rule.ruleId)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums shrink-0 ${style.badgeBg}`}
                  >
                    {rule.ruleId} · {rule.severity}
                  </span>
                  {outcomeMeta && (
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-extrabold shrink-0 ${outcomeMeta.className}`}
                    >
                      {outcomeMeta.label}
                    </span>
                  )}
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {rule.title}
                  </h3>
                </div>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="border-t border-slate-200/70 bg-white px-4 py-4 space-y-3 text-xs sm:text-sm">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-slate-500">판정 팩트 요약</p>
                    <p className="text-slate-800 leading-relaxed">{rule.summary}</p>
                  </div>

                  {rule.subFlags && rule.subFlags.length > 0 && (
                    <ul className="space-y-1.5 rounded-lg bg-slate-50 p-3 border border-slate-200">
                      {rule.subFlags.map((sf) => (
                        <li key={sf.code} className="text-xs text-slate-700">
                          <span className="font-bold mr-1.5">[{sf.severity}]</span>
                          {sf.message}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                    <p className="text-[11px] font-bold text-slate-600">필수 조치 가이드</p>
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                      {rule.actionGuide}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="text-slate-500 font-medium">
                      근거 법령: {rule.lawRef}
                    </span>
                    <a
                      href={rule.lawUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:underline"
                    >
                      근거 법령 원문 보기
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
