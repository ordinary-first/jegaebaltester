'use client';

import { useEffect, useRef, useState } from 'react';
import AddressSearchForm from '@/components/AddressSearchForm';
import FreeLookupResultCard, {
  type LookupSuccessData,
} from '@/components/FreeLookupResultCard';
import XrayReportMockCard from '@/components/xray/XrayReportMockCard';

const STICKY_HEADER_OFFSET_PX = 68;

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
        {/* 모바일(md 미만): 1페이지 풀스크린(100dvh - 57px) 2존 배치 / 데스크톱(md 이상): 기존 2컬럼 스플릿 유지 */}
        <div className="mx-auto max-w-6xl mobile-hero-fullscreen flex flex-col px-5 pt-6 pb-4 md:block md:px-4 md:py-8 lg:py-9">
          <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 lg:gap-10 lg:items-center">
            {/* 좌측 7컬럼 (모바일: 상단 경고·공감 존 ↔ 하단 엄지 행동 존) */}
            <div className="flex-1 flex flex-col justify-between gap-6 md:block md:space-y-4 lg:col-span-7">
              {/* 상단~중앙: 경고·공감 존 */}
              <div className="space-y-3.5 md:space-y-4">
                {/* 1. 서울시보 반영 배지 */}
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 text-xs font-medium text-[#64748B] font-mono-num">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                  <span className="md:hidden">서울시보 반영 · 2026.12.21</span>
                  <span className="hidden md:inline">
                    서울시보 반영 · 2026.12.21 · 서울 50개 핵심 구역 검수
                  </span>
                </div>

                {/* 2. H1 헤드라인 (모바일 29~32px 대형 위계 / 데스크톱 34~39px 유지) */}
                <h1 className="text-[29px] min-[390px]:text-[31px] md:text-[34px] lg:text-[39px] font-extrabold tracking-[-0.03em] text-[#111827] leading-[1.25] break-keep">
                  &ldquo;입주권 무조건 나와요&rdquo;
                  <br />
                  가계약금 쏘기 전, 1분만 검증하세요
                </h1>

                {/* 3-A. 모바일 전용 강조 경고 본문 (경각심 + 사업별 기준 한계 경고) */}
                <p className="md:hidden mt-4 text-[15.5px] min-[390px]:text-[16.5px] text-[#334155] leading-[1.65] break-keep">
                  설마 남의 얘기겠거니 하고 넘겼다가, 등기부 깨끗한 빌라를 사고도{' '}
                  <strong className="font-bold text-[#0F172A]">현금청산(물딱지)</strong> 되는
                  일이 의외로 많습니다. 신통기획·모아타운·재개발마다{' '}
                  <strong className="font-bold text-[#0F172A]">
                    입주권 기준일과 따져야 할 시점이 제각각
                  </strong>
                  이라, 일반인이 혼자 다 확인하기는 사실상 어렵습니다.
                </p>

                {/* 3-B. 데스크톱 전용 서브카피 (기존 유지) */}
                <p className="hidden md:block text-[15px] text-[#334155] leading-[1.6] max-w-xl">
                  주소와 등기부 PDF 1장으로{' '}
                  <strong className="font-bold text-[#111827]">입주권 탈락 사유 17가지</strong>를
                  1분 만에 확인합니다.
                </p>
              </div>

              {/* 하단: 엄지 행동 존 (검색창 + 버튼 + 샘플 칩 + 1줄 보안 안내 + 최하단 스크롤 힌트) */}
              <div className="space-y-3">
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
                <div className="md:hidden mt-3 text-center">
                  <button
                    type="button"
                    onClick={scrollToSamplePreview}
                    className="inline-flex items-center justify-center py-1 text-[12px] font-medium text-[#94A3B8] hover:text-[#475569] transition-colors cursor-pointer"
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
            <FreeLookupResultCard data={lookupResult} unitName={lookupUnit} />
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
