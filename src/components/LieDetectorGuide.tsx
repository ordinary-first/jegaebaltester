'use client';

import { useState } from 'react';
import { Check, ChevronDown, Copy, Radar } from 'lucide-react';

interface LieDetectorGuideProps {
  guName: string;
  dongName: string;
}

interface ReactionItem {
  id: string;
  quote: string;
  gradeLabel: string;
  gradeClass: string;
  hiddenMeaning: string;
  counterScript: string;
}

export default function LieDetectorGuide({ guName, dongName }: LieDetectorGuideProps) {
  const gu = guName || '해당 자치구';
  const dong = dongName || '해당 법정동';

  const items: ReactionItem[] = [
    {
      id: 'walkaway',
      quote: '"뭘 그렇게 까다롭게 굴어? 싫으면 딴 사람한테 팔게"',
      gradeLabel: '🔴 즉시 손절',
      gradeClass: 'border-red-200 bg-red-50 text-[#DC2626]',
      hiddenMeaning:
        '떳떳한 1물권자(집 1채 보유자)는 정부24에서 1분이면 떼는 서류와 안전 특약 1줄 때문에 수억 원 매도를 포기하지 않습니다. 화를 내며 재촉한다면 숨기는 집이 있거나 무책임한 중개일 가능성이 매우 높습니다.',
      counterScript:
        '네, 알겠습니다. 서로 찝찝한 거래는 안 하는 게 맞으니 이 물건은 진행하지 않겠습니다.',
    },
    {
      id: 'privacy',
      quote: '"개인정보라 과세증명서는 못 떼준대요"',
      gradeLabel: '🟠 대안 압박',
      gradeClass: 'border-orange-200 bg-orange-50 text-[#EA580C]',
      hiddenMeaning:
        '다른 지역의 재산이 노출되는 것이 싫거나, 실제로 같은 구역 안에 숨은 집(다물권)이 있을 가능성이 있습니다. 전국 재산이 아닌 해당 구청 한정 발급으로 대안을 제시하고 특약을 못 박아야 합니다.',
      counterScript: `전국 말고 '${gu} 한정'으로만 떼주시고, 주민번호와 다른 동네 주소는 가리고 '${dong}' 보유 건수만 보여주세요. 서류 확인이 어렵다면 다물권 귀책 시 계약 해제 특약은 필수입니다.`,
    },
    {
      id: 'pre-union',
      quote: '"여긴 아직 조합설립 전이라 다물권자 상관없어요"',
      gradeLabel: '🟡 조건부 주의',
      gradeClass: 'border-yellow-200 bg-yellow-50 text-yellow-800',
      hiddenMeaning:
        '잔금 치르기 전에 조합설립인가가 나버리거나, 도심공공주택복합사업·권리산정기준일 분할 규정이 겹치면 단독 입주권이 꼬일 수 있습니다.',
      counterScript:
        '말씀대로 조합설립 전이라도, 잔금 전 인가 변수를 방어하기 위해 계약서에 안전 특약 1줄만 장치로 넣어두겠습니다.',
    },
    {
      id: 'trust-me',
      quote: '"내가 20년 중개했는데 문제없어, 나만 믿어"',
      gradeLabel: '🟠 이해충돌',
      gradeClass: 'border-orange-200 bg-orange-50 text-[#EA580C]',
      hiddenMeaning:
        '개인정보보호법상 공인중개사는 집주인이나 배우자가 같은 구역에 다른 집을 갖고 있는지 조회할 법적 권한 자체가 없습니다. 구두 약속은 사고 시 법적 효력이 없습니다.',
      counterScript:
        '소장님 믿고 진행하는 거니까, 나중에 소장님 보호 차원에서도 집주인이 직접 도장 찍는 매도인 확인서(도시정비법 제122조) 한 장만 받아두시죠.',
    },
  ];

  const [openId, setOpenId] = useState<string | null>('walkaway');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyCounter(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // 클립보드 미지원 환경 무시
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs print-break-inside-avoid">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 space-y-0.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
          <Radar className="h-3 w-3" />
          2단계 집주인 방어 · 무기 2
        </span>
        <h2 className="text-base font-extrabold text-slate-900">
          상대방 반응별 &lsquo;거짓말 탐지기&rsquo; 판독기
        </h2>
        <p className="text-xs text-slate-600">
          재산세 서류나 안전 특약을 요청했을 때 중개사·집주인이 자주 하는 4가지 멘트를 눌러 숨은 의미와 즉시 대처 멘트를 확인하세요.
        </p>
      </div>

      <div className="divide-y divide-slate-200">
        {items.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold shrink-0 ${item.gradeClass}`}
                  >
                    {item.gradeLabel}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900">
                    {item.quote}
                  </span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-4 pt-1 bg-slate-50/70 space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
                    <p className="text-[11px] font-extrabold text-slate-500">숨은 의미</p>
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                      {item.hiddenMeaning}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-extrabold text-[#1D4ED8]">
                        계약 현장 즉시 대처 멘트
                      </p>
                      <button
                        type="button"
                        onClick={() => void copyCounter(item.id, item.counterScript)}
                        className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-blue-50 cursor-pointer no-print"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="h-3 w-3 text-[#059669]" />
                            복사됨
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            멘트 복사
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed">
                      &ldquo;{item.counterScript}&rdquo;
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
