'use client';

import { useState } from 'react';
import { Check, Copy, FileText, PhoneCall, Shield } from 'lucide-react';
import type { DefenseKit } from '@/lib/ai/defenseKit';

type TabKey = 'clauses' | 'script' | 'declaration';

export default function DefenseKitCard({ kit }: { kit: DefenseKit }) {
  const [activeTab, setActiveTab] = useState<TabKey>('clauses');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // 클립보드 미지원 환경 무시
    }
  }

  const allClausesText = kit.contractClauses
    .map((c, idx) => `${idx + 1}. ${c.title}\n${c.body}`)
    .join('\n\n');

  const fullScriptText = `[대상 부서] ${kit.districtOfficeScript.targetDept}\n\n${kit.districtOfficeScript.scriptSteps
    .map((s, idx) => `${idx + 1}) ${s}`)
    .join('\n\n')}`;

  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden print-break-inside-avoid">
      <div className="border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
        <h2 className="text-base font-bold">실전 계약 방어 키트 (Stage 3)</h2>
        <p className="mt-0.5 text-xs text-slate-300">
          가계약서 특약 복붙, 관할 구청 30초 녹취 대본, 매도인 다물권자 미보유 확인서를 바로 활용하세요.
        </p>
      </div>

      {/* 3개 탭 바 */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold no-print">
        {(
          [
            { key: 'clauses', label: '계약서 방어 특약', icon: Shield },
            { key: 'script', label: '구청 30초 전화 대본', icon: PhoneCall },
            { key: 'declaration', label: '매도인 확인서 양식', icon: FileText },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center justify-center gap-1.5 py-3 px-2 border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-slate-900 bg-white text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-5 sm:p-6">
        {activeTab === 'clauses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-slate-500">
                위험 신호 조합에 맞춰 생성된 특약 조항입니다. 계약서에 그대로 복사해 넣으세요.
              </p>
              <button
                type="button"
                onClick={() => void copyText('all-clauses', allClausesText)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 shrink-0 cursor-pointer no-print"
              >
                {copiedId === 'all-clauses' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    전체 복사됨
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    특약 전체 복사
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              {kit.contractClauses.map((clause, idx) => {
                const key = `clause-${idx}`;
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{clause.title}</h3>
                      <button
                        type="button"
                        onClick={() => void copyText(key, `${clause.title}\n${clause.body}`)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer no-print"
                      >
                        {copiedId === key ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            복사됨
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            복사
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {clause.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'script' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3">
              <div className="text-xs sm:text-sm text-orange-900">
                <span className="font-semibold">권장 문의 부서: </span>
                <strong>{kit.districtOfficeScript.targetDept}</strong>
              </div>
              <button
                type="button"
                onClick={() => void copyText('script', fullScriptText)}
                className="inline-flex items-center gap-1 rounded-md bg-orange-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-800 cursor-pointer no-print"
              >
                {copiedId === 'script' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    복사됨
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    대본 복사
                  </>
                )}
              </button>
            </div>

            <ol className="space-y-2.5">
              {kit.districtOfficeScript.scriptSteps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {activeTab === 'declaration' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-slate-500">
                매도인 서명·날인을 받아 매매계약서 별첨으로 보관하세요.
              </p>
              <button
                type="button"
                onClick={() => void copyText('declaration', kit.sellerDeclarationText)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer no-print"
              >
                {copiedId === 'declaration' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    양식 복사됨
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    확인서 전문 복사
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
              {kit.sellerDeclarationText}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
