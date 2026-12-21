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
    <section id="hero-lookup-section" className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
        {/* 좌측 55% (7/12): 3초 후킹 + 단일 포커스 조회 박스 (모바일 375x812 첫 화면 압축) */}
        <div className="lg:col-span-7 space-y-3 sm:space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] sm:text-xs font-bold text-emerald-800 font-mono-num">
            <span className="h-2 w-2 rounded-full bg-[#059669] animate-pulse" />
            서울 25개구 최신 동기화 · 2026-12-17(목) 서울시보 반영
          </div>

          <h1 className="text-[22px] sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.22]">
            중개사의 &ldquo;입주권 무조건 나와요&rdquo;,
            <br />
            <span className="text-[#1D4ED8]">가계약금 쏘기 전 1분</span>만 검증하세요
          </h1>

          <p className="text-xs sm:text-[15px] text-slate-600 leading-relaxed max-w-xl">
            등기부가 깨끗해도 지분 쪼개기·권리산정기준일·숨은 다물권자 때문에 3억이 현금청산으로 묶입니다. 주소와 등기부 PDF 1장으로 서울 재개발 <strong>17대 함정</strong>과 계약서 방어 특약까지 1분 만에 대조합니다.
          </p>

          <AddressSearchForm
            hideInlineResult
            onResultChange={(res, unit) => {
              setLookupResult(res);
              setLookupUnit(unit);
            }}
          />
        </div>

        {/* 우측 45% (5/12): 다크 인스펙션 실물 프리뷰 카드 */}
        <div className="lg:col-span-5 lg:pt-1">
          <XrayReportMockCard />
        </div>
      </div>

      {/* 무료 1차 조회 결과 (조회 완료 시 풀와이드로 즉시 펼쳐짐) */}
      {lookupResult && (
        <div className="pt-1">
          <FreeLookupResultCard data={lookupResult} unitName={lookupUnit} />
        </div>
      )}
    </section>
  );
}
