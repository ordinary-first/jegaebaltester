'use client';

import { useState } from 'react';
import { ChevronDown, HelpCircle, ShieldAlert } from 'lucide-react';

interface MultiOwnerStoryCardProps {
  defaultOpen?: boolean;
  compact?: boolean;
}

const STORY_STEPS = [
  {
    step: '1',
    text: '집주인 김 씨가 같은 재개발 구역에 빌라 2채(A, B)를 갖고 있습니다.',
  },
  {
    step: '2',
    text: "재개발 법상 집주인 김 씨(배우자·가족 포함)에게 나오는 새 아파트 티켓은 '딱 1장'뿐입니다.",
  },
  {
    step: '3',
    text: '조합이 생긴 뒤, 내가 김 씨에게 멀쩡해 보이는 빌라 A를 4억 주고 매수했습니다.',
  },
  {
    step: '4',
    text: '결과: 빌라 A는 멀쩡하지만 나는 단독 새 아파트를 못 받고, 김 씨와 1채를 나눠 쓰거나(합산 분양) 감정가 현금만 받고 끝납니다.',
    highlight: true,
  },
];

export default function MultiOwnerStoryCard({
  defaultOpen = true,
  compact = false,
}: MultiOwnerStoryCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 overflow-hidden print-break-inside-avoid">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-amber-50 transition-colors ${
          compact ? 'px-4 py-3' : 'px-5 py-4'
        }`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <HelpCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
              5초 이해 · 부동산 초보자 필수 상식
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
              &ldquo;내 집 등기부만 깨끗하면 새 아파트 나오는 거 아닌가요?&rdquo;
            </h3>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-amber-800 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className={`border-t border-amber-200/80 bg-white/90 space-y-3.5 ${compact ? 'p-4' : 'p-5'}`}>
          <p className="text-xs font-bold text-slate-700">
            [실제 현장에서 가장 많이 당하는 상황]
          </p>

          <ol className="space-y-2">
            {STORY_STEPS.map((item) => (
              <li
                key={item.step}
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                  item.highlight
                    ? 'border-red-200 bg-red-50/70 text-red-900 font-semibold'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800'
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold shrink-0 mt-0.5 font-mono-num ${
                    item.highlight
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-slate-900 text-white'
                  }`}
                >
                  {item.step}
                </span>
                <span>{item.text}</span>
              </li>
            ))}
          </ol>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-800 leading-relaxed">
            <ShieldAlert className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
            <p>
              이걸 <strong>&lsquo;같은 구역에 집을 여러 채 가진 집주인(다물권자)&rsquo; 함정</strong>이라 부르며, 개인정보보호법상 <strong>등기부등본에는 절대 안 나옵니다.</strong> 계약 전 집주인의{' '}
              <strong>&lsquo;이 구청에 세금 내는 집이 몇 채인지 찍히는 서류(과세증명서)&rsquo;</strong>와{' '}
              <strong>&lsquo;계약서 안전 특약&rsquo;</strong>으로만 막을 수 있습니다.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
