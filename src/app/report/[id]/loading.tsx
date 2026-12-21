'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import ReportRecoveryView from '@/components/report/ReportRecoveryView';

/**
 * 5초 이상 응답이 지연되면 무한 로딩에 갇히지 않고 자동으로 오류·복구 안내로 전환한다.
 */
export default function ReportLoadingGuard() {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, []);

  if (timedOut) {
    return (
      <ReportRecoveryView
        title="리포트를 불러오지 못했습니다"
        description="리포트 조회 응답이 5초 이상 지연되고 있습니다. 잠시 후 다시 시도하거나 무료 1차 조회로 돌아가 주세요."
      />
    );
  }

  return (
    <div className="bg-[#F8FAFC] min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] text-center space-y-3">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0F172A]" />
        <p className="text-sm font-bold text-[#111827]">정밀 X-ray 리포트를 불러오는 중입니다</p>
        <p className="text-xs text-[#64748B]">잠시만 기다려 주세요.</p>
      </div>
    </div>
  );
}
