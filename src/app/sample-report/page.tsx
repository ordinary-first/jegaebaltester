import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import PrecisionXrayReport from '@/components/report/PrecisionXrayReport';
import PageEventTracker from '@/components/analytics/PageEventTracker';
import { SAMPLE_REPORT_DATA } from '@/lib/reports/sampleReportData';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: '100% 공개 샘플 정밀 X-ray 리포트 (상도15구역 사례)',
  description:
    '로그인·결제 없이 17대 법령·공부 전수 점검표, 계약 현장 방어 키트 4종, A4 2장 진단서·확인서 구성을 모자이크 없이 100% 미리 확인하세요.',
};

export default function SampleReportPage() {
  return (
    <div>
      <PageEventTracker eventName="sample_report_view" />
      {/* 샘플 페이지 전용 상단 고정 전환 바 (높이 56px, 슬림 라이트) */}
      <div className="sticky top-14 z-20 h-14 border-b border-[#E2E8F0] bg-[#F8FAFC]/95 backdrop-blur no-print">
        <div className="mx-auto flex h-full max-w-[920px] items-center justify-between gap-2.5 px-4">
          <p className="text-xs sm:text-[13px] font-semibold text-[#334155] truncate">
            <span className="sm:hidden">유료 리포트 100% 샘플</span>
            <span className="hidden sm:inline">
              실제 유료 정밀 리포트와 100% 동일한 샘플 화면입니다 (모자이크 없음)
            </span>
          </p>
          <Link
            href="/inspect/new"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-bold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <span>내 매물 1분 만에 검사하기 (29,000원)</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </div>

      {/* 실제 유료 리포트와 100% 동일한 공용 5단 정밀 리포트 */}
      <PrecisionXrayReport data={SAMPLE_REPORT_DATA} />
    </div>
  );
}
