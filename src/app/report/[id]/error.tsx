'use client';

import ReportRecoveryView from '@/components/report/ReportRecoveryView';

export default function ReportErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ReportRecoveryView
      title="리포트를 불러오지 못했습니다"
      description="리포트 화면을 표시하는 중 일시적인 오류가 발생했습니다. 아래 버튼으로 다시 시도하거나 무료 1차 조회로 돌아가 주세요."
      onRetry={() => reset()}
    />
  );
}
