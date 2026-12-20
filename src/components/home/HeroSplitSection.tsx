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
    <section className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* 좌측 55~58%: 3초 신뢰 칩 + 헤드라인 + 주소 입력 카드 */}
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] sm:text-xs font-bold text-emerald-800 font-mono-num">
            <span className="h-2 w-2 rounded-full bg-[#059669]" />
            서울 25개구 기준일 동기화: 2026-12-17(목) 서울시보 반영
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.2]">
            가계약금 쏘기 전 1분,
            <br />
            서울 재개발 &lsquo;물딱지(현금청산)&rsquo; X-ray
          </h1>

          <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xl">
            구두 설명만 믿지 마세요. 지번과 등기부 PDF 1장으로 서울시보 권리산정기준일·조례 5대 부칙·14대 위험 신호와 계약서 방어 특약까지 1분 만에 대조합니다.
          </p>

          <AddressSearchForm
            hideInlineResult
            onResultChange={(res, unit) => {
              setLookupResult(res);
              setLookupUnit(unit);
            }}
          />
        </div>

        {/* 우측 42~45%: 다크 인스펙션 실물 프리뷰 카드 */}
        <div className="lg:col-span-5 lg:pt-2">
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
