'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface MultiOwnerStoryCardProps {
  defaultOpen?: boolean;
  compact?: boolean;
}

const STORY_STEPS = [
  {
    step: '01',
    text: '집주인 김 씨가 같은 재개발 구역에 빌라 2채(A, B)를 갖고 있습니다.',
  },
  {
    step: '02',
    text: "재개발 법상 집주인 김 씨(배우자·가족 포함)에게 나오는 새 아파트 티켓은 '딱 1장'뿐입니다.",
  },
  {
    step: '03',
    text: '조합이 생긴 뒤, 내가 김 씨에게 멀쩡해 보이는 빌라 A를 4억 주고 매수했습니다.',
  },
  {
    step: '04',
    text: '결과: 빌라 A는 멀쩡하지만 나는 단독 새 아파트를 못 받고, 김 씨와 1채를 나눠 쓰거나(합산 분양) 감정가 현금만 받고 끝납니다.',
    highlight: true,
  },
];

export default function MultiOwnerStoryCard({
  defaultOpen = false,
  compact = false,
}: MultiOwnerStoryCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden print-break-inside-avoid">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#F6F7F9] transition-colors ${
          compact ? 'px-4 py-3.5' : 'px-5 py-4'
        }`}
      >
        <div className="flex items-baseline gap-2.5 min-w-0">
          <span className="text-sm font-extrabold text-[#0F172A] font-mono shrink-0">Q.</span>
          <span className="text-sm sm:text-[15px] font-bold text-[#0F172A] leading-snug">
            &ldquo;내 집 등기부만 깨끗하면 새 아파트 나오는 거 아닌가요?&rdquo;
            <span className="ml-2 text-xs font-medium text-[#64748B]">
              (5초 이해 · 초보자 필수 상식)
            </span>
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-[#64748B] shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="border-t border-[#E5E7EB] bg-[#F6F7F9]/50 p-5 space-y-4">
          <ol className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] bg-white">
            {STORY_STEPS.map((item) => (
              <li
                key={item.step}
                className={`flex items-start gap-3 px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  item.highlight ? 'text-[#DC2626] font-bold' : 'text-[#334155]'
                }`}
              >
                <span className="text-xs font-bold font-mono-num text-[#64748B] shrink-0 mt-0.5">
                  {item.step}
                </span>
                <span>{item.text}</span>
              </li>
            ))}
          </ol>

          <p className="border-l-2 border-[#0F172A] pl-3.5 text-xs sm:text-sm text-[#334155] leading-relaxed">
            이걸 <strong className="text-[#0F172A]">&lsquo;같은 구역에 집을 여러 채 가진 집주인(다물권자)&rsquo; 함정</strong>이라 부르며, 개인정보보호법상 <strong className="text-[#0F172A]">등기부등본에는 절대 안 나옵니다.</strong> 계약 전 집주인의{' '}
            <strong className="text-[#0F172A]">&lsquo;재산세 과세증명서&rsquo;</strong>와{' '}
            <strong className="text-[#0F172A]">&lsquo;계약서 안전 특약&rsquo;</strong>으로만 막을 수 있습니다.
          </p>
        </div>
      )}
    </div>
  );
}
