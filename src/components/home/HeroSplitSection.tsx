'use client';

import { useEffect, useRef, useState } from 'react';
import AddressSearchForm from '@/components/AddressSearchForm';
import FreeLookupResultCard, {
  type LookupSuccessData,
} from '@/components/FreeLookupResultCard';
import XrayReportMockCard from '@/components/xray/XrayReportMockCard';

const STICKY_HEADER_OFFSET_PX = 68;

const SEOUL_EVIDENCE_CASES = [
  {
    label: '상도15구역 신축 빌라',
    badge: '소급 기준일 돌파 · 87가구 위기',
  },
  {
    label: '후암·상도동 근생빌라',
    badge: '상가 무단 주거 · 입주권 박탈',
  },
  {
    label: '집주인 숨은 다물권',
    badge: '등기부 미표기 · 강제 현금청산',
  },
] as const;

export default function HeroSplitSection() {
  const [lookupResult, setLookupResult] = useState<LookupSuccessData | null>(null);
  const [lookupUnit, setLookupUnit] = useState('');
  const [lookupSeq, setLookupSeq] = useState(0);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!lookupResult || lookupSeq === 0) return;
    const rafId = window.requestAnimationFrame(() => {
      const el = resultSectionRef.current;
      if (!el) return;
      const top =
        el.getBoundingClientRect().top + window.scrollY - STICKY_HEADER_OFFSET_PX;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [lookupResult, lookupSeq]);

  function scrollToSamplePreview() {
    const el = document.getElementById('mobile-sample-preview-band');
    if (!el) return;
    const top =
      el.getBoundingClientRect().top + window.scrollY - 57;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  return (
    <>
      <section
        id="hero-lookup-section"
        className="bg-[#FFFFFF] border-b border-[#E2E8F0]"
      >
        {/* 모바일(md 미만): 1페이지 풀스크린(100dvh - 57px) 중앙 증거 카드 배치 / 데스크톱(md 이상): 기존 2컬럼 스플릿 유지 */}
        <div className="mx-auto max-w-6xl mobile-hero-fullscreen flex flex-col px-5 pt-5 pb-4 md:block md:px-4 md:py-8 lg:py-9">
          <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 lg:gap-10 lg:items-center">
            {/* 좌측 7컬럼: 상단 훅 → 중앙 서울 현금청산 3대 사례 카드 → 하단 엄지 행동 존 */}
            <div className="flex-1 flex flex-col justify-between gap-4 md:block md:space-y-4 lg:col-span-7">
              {/* 상단: 상태 배지 + 3줄 비가역성 헤드라인 + 2줄 직격 서브카피 */}
              <div className="space-y-2.5 md:space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 text-xs font-medium text-[#64748B] font-mono-num">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                  <span className="md:hidden">서울시보 반영 · 2026.12.21</span>
                  <span className="hidden md:inline">
                    서울시보 반영 · 2026.12.21 · 서울 50개 핵심 구역 검수
                  </span>
                </div>

                <h1 className="text-[24px] min-[390px]:text-[25px] min-[414px]:text-[29px] md:text-[34px] lg:text-[38px] font-extrabold tracking-[-0.035em] text-[#111827] leading-[1.25] break-keep">
                  &ldquo;입주권 무조건 나와요&rdquo;
                  <br />
                  확인 없이 도장 찍는 순간,
                  <br />
                  <span className="text-[#DC2626] whitespace-nowrap">수억 원과 5년 세월이 잠깁니다</span>
                </h1>

                <p className="text-[14.5px] min-[390px]:text-[15.5px] md:text-[15.5px] text-[#334155] leading-[1.55] break-keep max-w-xl">
                  신통기획·모아타운·재개발마다 기준이 다 다릅니다.
                  <br />
                  3년 뒤 청산 통보서 받으면 소송해도 못 뒤집습니다.
                </p>
              </div>

              {/* 중앙: 1초 시각 증거 카드 (모바일 중앙 공백 완전 제거 · 하단 다크 바 없음) */}
              <div className="rounded-[14px] border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                <div className="border-b border-red-100 bg-[#FEF2F2] px-3.5 py-2 flex items-center gap-2 text-[11.5px] font-bold text-[#DC2626]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626] shrink-0" />
                  <span>등기부는 멀쩡했던 서울 현금청산 사례</span>
                </div>
                <ul className="divide-y divide-[#F1F5F9]">
                  {SEOUL_EVIDENCE_CASES.map((item) => (
                    <li
                      key={item.label}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-[12px] min-[390px]:text-[13px] font-bold text-[#111827] whitespace-nowrap">
                        {item.label}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-[#FEF2F2] px-2 min-[390px]:px-2.5 py-0.5 text-[10.5px] min-[390px]:text-[11px] font-bold text-[#DC2626] whitespace-nowrap font-mono-num">
                        {item.badge}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 하단: 검색창 직상단 행동 후킹 + 검색바 + 샘플 칩 + 보안 안내 + 스크롤 힌트 */}
              <div className="space-y-2.5">
                <p className="text-[13.5px] sm:text-[14px] font-bold text-[#0F172A] text-left leading-snug break-keep">
                  이체 버튼 누르면 되돌릴 수 없습니다. 지금 10초만 확인하세요.
                </p>

                <AddressSearchForm
                  hideInlineResult
                  onResultChange={(res, unit) => {
                    setLookupResult(res);
                    setLookupUnit(unit);
                    if (res) {
                      setLookupSeq((prev) => prev + 1);
                    }
                  }}
                />

                {/* 모바일 전용 최하단 초경량 스크롤 힌트 */}
                <div className="md:hidden pt-1 text-center">
                  <button
                    type="button"
                    onClick={scrollToSamplePreview}
                    className="inline-flex items-center justify-center py-0.5 text-[12px] font-medium text-[#94A3B8] hover:text-[#475569] transition-colors cursor-pointer"
                  >
                    아래로 내려 샘플 진단서 미리보기 ↓
                  </button>
                </div>
              </div>
            </div>

            {/* 데스크톱 우측 5컬럼: 샘플 진단서 카드 */}
            <div className="hidden lg:block lg:col-span-5">
              <XrayReportMockCard />
            </div>
          </div>
        </div>

        {/* 무료 1차 조회 결과 (초기에는 비어있어 첫 화면 1장 완결, 조회 실행 시 상단으로 자동 스크롤) */}
        {lookupResult && (
          <div
            ref={resultSectionRef}
            className="mx-auto max-w-6xl border-t border-[#E2E8F0] px-4 py-6 md:border-t-0 md:pt-0 md:pb-8"
          >
            <FreeLookupResultCard
              key={`${lookupResult.parcel.pnu}:${lookupSeq}`}
              data={lookupResult}
              unitName={lookupUnit}
            />
          </div>
        )}
      </section>

      {/* 2번째 화면(모바일·태블릿 전용): 샘플 진단서 카드 연쿨그레이 밴드 */}
      <section
        id="mobile-sample-preview-band"
        aria-label="샘플 정밀 진단서 미리보기"
        className="lg:hidden bg-[#F1F5F9] border-b border-[#E2E8F0]"
      >
        <div className="mx-auto max-w-6xl px-4 py-10 space-y-3">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <p className="text-xs font-bold tracking-[0.02em] text-[#475569]">
              1분 정밀 X-ray 결과 미리보기
            </p>
            <span className="text-[11px] font-medium text-[#64748B]">
              탭을 눌러 확인하세요
            </span>
          </div>
          <XrayReportMockCard />
        </div>
      </section>
    </>
  );
}
