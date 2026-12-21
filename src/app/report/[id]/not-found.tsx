import ReportRecoveryView from '@/components/report/ReportRecoveryView';

export default function ReportNotFoundPage() {
  return (
    <ReportRecoveryView
      title="리포트를 불러오지 못했습니다"
      description="요청하신 리포트 번호를 찾을 수 없거나 만료되었습니다. 무료 1차 조회로 돌아가 새로 검사를 진행하거나 100% 공개 샘플 리포트를 확인해 보세요."
    />
  );
}
