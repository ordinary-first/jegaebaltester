'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface MultiOwnerStoryCardProps {
  defaultOpen?: boolean;
  compact?: boolean;
  showTaxCheckGuide?: boolean;
}

const STORY_STEPS = [
  {
    step: '01',
    text: '집주인 김 씨가 같은 재개발 구역에 빌라 2채(A, B)를 갖고 있습니다.',
  },
  {
    step: '02',
    text: "재개발 법상 집주인 김 씨(주소가 다른 배우자·미혼 19세 미만 자녀 포함)에게 나오는 새 아파트 티켓은 '딱 1장'뿐입니다.",
  },
  {
    step: '03',
    text: '조합이 생긴 뒤(조합설립인가·신탁 사업시행자 지정 후), 내가 김 씨에게 멀쩡해 보이는 빌라 A를 4억 주고 매수했습니다.',
  },
  {
    step: '04',
    text: '결과: 빌라 A 건물은 멀쩡하지만, 나는 단독 새 아파트를 못 받고 김 씨와 1채를 나눠 쓰거나(합산 분양) 감정가 현금만 받고 끝납니다.',
    highlight: true,
  },
];

export default function MultiOwnerStoryCard({
  defaultOpen = false,
  compact = false,
  showTaxCheckGuide = false,
}: MultiOwnerStoryCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden print-break-inside-avoid">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#F6F7F9] transition-colors ${
          compact ? 'px-4 py-3' : 'px-5 py-4'
        }`}
      >
        <div className="flex items-baseline gap-2.5 min-w-0">
          <span className="text-sm font-extrabold text-[#DC2626] font-mono shrink-0">Q.</span>
          <span className="text-xs sm:text-sm font-bold text-[#0F172A] leading-snug">
            &ldquo;집주인이 다른 집이 많든 말든, 내 집 등기부만 깨끗하면 새 아파트 나오는 거 아닌가요?&rdquo;
            <span className="ml-1.5 text-[11px] font-semibold text-[#64748B]">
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
        <div className="border-t border-[#E5E7EB] bg-[#F8FAFC] p-4 sm:p-5 space-y-3.5">
          <ol className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
            {STORY_STEPS.map((item) => (
              <li
                key={item.step}
                className={`flex items-start gap-3 px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                  item.highlight ? 'bg-[#FEF2F2]/60 text-[#DC2626] font-bold' : 'text-[#334155]'
                }`}
              >
                <span className="text-xs font-bold font-mono-num text-[#64748B] shrink-0 mt-0.5">
                  {item.step}
                </span>
                <span>{item.text}</span>
              </li>
            ))}
          </ol>

          <div className="border-l-2 border-[#0F172A] pl-3.5 text-xs sm:text-[13px] text-[#334155] leading-relaxed space-y-1">
            <p>
              <strong className="text-[#0F172A]">
                왜 등기부등본 PDF를 올려도 이 서비스가 자동으로 못 찾나요?
              </strong>{' '}
              등기부는 &lsquo;집 1채&rsquo; 단위로만 발급되므로, 개인정보보호법상 집주인이 옆 골목에 집을 또 갖고 있는지 전산으로 조회할 수 있는 서비스는 존재하지 않습니다.
            </p>
            <p>
              그래서 계약 전 집주인의{' '}
              <strong className="text-[#0F172A]">&lsquo;재산세 과세증명서&rsquo;</strong>와{' '}
              <strong className="text-[#0F172A]">&lsquo;계약서 해제 특약 + 매도인 사실확인서&rsquo;</strong>로 직접 막아야 합니다.
            </p>
          </div>

          {showTaxCheckGuide && (
            <div className="rounded-lg border border-[#CBD5E1] bg-white p-3.5 space-y-2 text-xs text-[#334155]">
              <p className="font-extrabold text-[#111827]">
                중개사에게 &lsquo;지방세 세목별 과세증명서(재산세)&rsquo;를 받으면 딱 여기만 보세요 (3단계)
              </p>
              <ol className="space-y-1.5 leading-relaxed">
                <li>
                  <strong className="text-[#111827]">1. 누구 것인지 확인:</strong> 매도인 본인 것만 보면 안 됩니다.{' '}
                  <strong>주소가 따로 되어 있는 배우자</strong> 것도 함께 받으세요. (정부24에서 1분 무료 발급)
                </li>
                <li>
                  <strong className="text-[#111827]">2. &lsquo;과세물건지(주소)&rsquo; 칸 확인:</strong> 표에 적힌 주소 중{' '}
                  <strong>내가 살 재개발 구역 주소가 딱 1줄만 있으면 안전</strong>, 같은 구역 주소가{' '}
                  <strong className="text-[#DC2626]">2줄 이상이면 다물권자 위험</strong>입니다.
                </li>
                <li>
                  <strong className="text-[#111827]">3. 확인서·특약까지 같이 받는 이유:</strong> 매년 6월 1일(재산세 기준일) 이후에 집주인이 같은 구역 집을 몰래 1채 더 샀다면 과세증명서에 아직 안 뜰 수 있어, 하단{' '}
                  <strong>A4 매도인 확인서 서명 + 해제 특약</strong>으로 마지막 구멍까지 봉쇄합니다.
                </li>
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
