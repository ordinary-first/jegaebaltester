'use client';

import Link from 'next/link';
import { AlertCircle, ArrowLeft, FileText, RefreshCw } from 'lucide-react';

interface ReportRecoveryViewProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export default function ReportRecoveryView({
  title = '리포트를 불러오지 못했습니다',
  description = '요청하신 리포트가 존재하지 않거나 일시적인 조회 지연이 발생했습니다. 다시 시도하시거나 무료 1차 조회로 돌아가 새로 검사를 진행해 주세요.',
  onRetry,
}: ReportRecoveryViewProps) {
  function handleRetry() {
    if (onRetry) {
      onRetry();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }

  return (
    <div className="bg-[#F8FAFC] min-h-[70vh] flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-lg rounded-[14px] border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] text-center space-y-5">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-red-200 bg-[#FEF2F2] text-[#DC2626]">
          <AlertCircle className="h-5 w-5" />
        </div>

        <div className="space-y-2">
          <h1 className="text-lg sm:text-xl font-extrabold text-[#111827]">{title}</h1>
          <p className="text-sm text-[#475569] leading-relaxed">{description}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleRetry}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            다시 시도
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-bold text-[#334155] hover:border-[#0F172A] hover:text-[#111827] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            무료 1차 조회로 돌아가기
          </Link>
        </div>

        <div className="border-t border-[#F1F5F9] pt-4">
          <Link
            href="/sample-report"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#111827] underline underline-offset-4"
          >
            <FileText className="h-3.5 w-3.5" />
            실제 유료 리포트 샘플(100% 공개) 바로 보기
          </Link>
        </div>
      </section>
    </div>
  );
}
