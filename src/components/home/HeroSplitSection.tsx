'use client';

import { useState } from 'react';
import AddressSearchForm from '@/components/AddressSearchForm';
import FreeLookupResultCard, {
  type LookupSuccessData,
} from '@/components/FreeLookupResultCard';
import XrayReportMockCard from '@/components/xray/XrayReportMockCard';

export default function HeroSplitSection() {
  const [lookupResult, setLookupResult] = useState<LookupSuccessData | null>(null);
  const [lookupUnit, setLookupUnit] = useState('');

  return (
    <>
      <section
        id="hero-lookup-section"
        className="bg-[#FFFFFF] border-b border-[#E2E8F0]"
      >
        <div className="mx-auto max-w-6xl px-4 py-7 sm:py-8 lg:py-9 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* 좌측 7컬럼: 모바일 첫 화면 다이어트 + 데스크톱 2컬럼 스플릿 */}
            <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
              {/* 1. 서울시보 반영 배지 (모바일 초간결 1줄) */}
              <div className="inline-flex items-center gap-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 text-xs font-medium text-[#64748B] font-mono-num">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                <span className="sm:hidden">서울시보 반영 · 2026.12.21</span>
                <span className="hidden sm:inline">
                  서울시보 반영 · 2026.12.21 · 서울 50개 핵심 구역 검수
                </span>
              </div>

              {/* 2. H1 헤드라인 */}
              <h1 className="text-[26px] sm:text-[34px] lg:text-[39px] font-extrabold tracking-[-0.03em] text-[#111827] leading-[1.25]">
                &ldquo;입주권 무조건 나와요&rdquo;
                <br />
                가계약금 쏘기 전, 1분만 검증하세요
              </h1>

              {/* 3. 서브카피 (모바일 1~2줄 압축) */}
              <p className="text-[14.5px] sm:text-[15px] text-[#334155] leading-[1.6] max-w-xl">
                주소와 등기부 PDF 1장으로{' '}
                <strong className="font-bold text-[#111827]">입주권 탈락 사유 17가지</strong>를
                1분 만에 확인합니다.
              </p>

              {/* 4. 소프트 링 검색바 + 샘플 칩 + 1줄 보안 캡션 */}
              <AddressSearchForm
                hideInlineResult
                onResultChange={(res, unit) => {
                  setLookupResult(res);
                  setLookupUnit(unit);
                }}
              />
            </div>

            {/* 데스크톱 우측 5컬럼: 샘플 진단서 카드 */}
            <div className="hidden lg:block lg:col-span-5">
              <XrayReportMockCard />
            </div>
          </div>

          {/* 무료 1차 조회 결과 (조회 완료 시 풀와이드로 즉시 펼쳐짐) */}
          {lookupResult && (
            <div className="pt-1">
              <FreeLookupResultCard data={lookupResult} unitName={lookupUnit} />
            </div>
          )}
        </div>
      </section>

      {/* 모바일 전용 샘플 진단서 카드 밴드 (#F1F5F9 연쿨그레이로 히어로와 시각적 단락 분리) */}
      <section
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
