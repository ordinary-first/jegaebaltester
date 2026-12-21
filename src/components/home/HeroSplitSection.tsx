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
    <section
      id="hero-lookup-section"
      className="bg-white border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-6xl px-4 py-5 sm:py-7 lg:py-8 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          {/* 좌측 7컬럼: 1티어 핀테크·프롭테크 경량 위계 */}
          <div className="lg:col-span-7 space-y-4">
            {/* 1. 서울시보 동기화 라인 */}
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 text-xs font-medium text-[#64748B] font-mono-num">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
              <span>서울시보 동기화 · 2026.12.17(목) 서울 25개구 최신 반영</span>
            </div>

            {/* 2. H1 스케일 조정 (데스크톱 38~40px · 한 시야 안정 배치) */}
            <h1 className="text-[28px] sm:text-[34px] lg:text-[39px] font-extrabold tracking-[-0.03em] text-[#111827] leading-[1.25]">
              &ldquo;입주권 무조건 나와요&rdquo;
              <br />
              가계약금 쏘기 전, 1분만 검증하세요
            </h1>

            {/* 3. 서브카피 (15px · 최대 2줄) */}
            <p className="text-[15px] text-[#334155] leading-[1.6] max-w-xl">
              현금청산(물딱지)에 걸리면 새 아파트 입주권을 박탈당하고 낮은 감정가로 강제 청산됩니다. 주소와 등기부 PDF 1장으로 서울 재개발{' '}
              <strong className="font-bold text-[#111827]">17대 함정</strong>과 방어 특약을 1분 만에 확인합니다.
            </p>

            {/* 4~6. 소프트 링 검색바 + 알약형 샘플 체험 칩 + Zero-PII 라인 */}
            <AddressSearchForm
              hideInlineResult
              onResultChange={(res, unit) => {
                setLookupResult(res);
                setLookupUnit(unit);
              }}
            />
          </div>

          {/* 우측 5컬럼: 라이트 공식 X-ray 진단서 샘플 카드 */}
          <div className="lg:col-span-5">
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
  );
}
