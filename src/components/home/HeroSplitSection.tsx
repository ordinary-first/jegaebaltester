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
      className="bg-cadastre-grid border-b border-[#E5E7EB]"
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-16 lg:py-20 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* 좌측 7컬럼: 초압축 핀테크·리걸테크 위계 */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. 동기화 라인 (알약 배경 삭제 · 모노스페이스 무채색 텍스트) */}
            <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#64748B] font-mono-num">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              <span>SEOUL GAZETTE SYNC · 2026.12.17(목) 서울시보 25개구 반영</span>
            </div>

            {/* 2. 48px 대칭 2줄 H1 */}
            <h1 className="text-[30px] sm:text-[42px] lg:text-[48px] font-extrabold tracking-[-0.035em] text-[#0F172A] leading-[1.18]">
              &ldquo;입주권 무조건 나와요&rdquo;
              <br />
              가계약금 쏘기 전, 1분만 검증하세요
            </h1>

            {/* 3. 17px 서브카피 (최대 2줄 유지) */}
            <p className="text-[15px] sm:text-[17px] text-[#475569] leading-[1.65] max-w-2xl">
              등기부가 깨끗해도 지분 쪼개기·권리산정기준일·숨은 다물권자 때문에 3억이 현금청산으로 묶입니다. 주소와 등기부 PDF 1장으로 서울 재개발{' '}
              <strong className="font-bold text-[#0F172A]">17대 함정</strong>과 계약서 방어 특약까지 1분 만에 대조합니다.
            </p>

            {/* 4~6. 단일 통합 커맨드 조회 바 + 얇은 샘플 링크 + Zero-PII 라인 */}
            <AddressSearchForm
              hideInlineResult
              onResultChange={(res, unit) => {
                setLookupResult(res);
                setLookupUnit(unit);
              }}
            />
          </div>

          {/* 우측 5컬럼: Micro-Specimen 다크 계측기 스캔 문서 */}
          <div className="lg:col-span-5">
            <XrayReportMockCard />
          </div>
        </div>

        {/* 무료 1차 조회 결과 (조회 완료 시 풀와이드로 즉시 펼쳐짐) */}
        {lookupResult && (
          <div className="pt-2">
            <FreeLookupResultCard data={lookupResult} unitName={lookupUnit} />
          </div>
        )}
      </div>
    </section>
  );
}
