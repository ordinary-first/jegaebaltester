import { Suspense } from 'react';
import type { Metadata } from 'next';
import LookupPageClient from '@/components/LookupPageClient';

export const metadata: Metadata = {
  title: '1단계 무료 구역·건물 조회 결과',
  description:
    '입력하신 서울 주소의 재개발·모아타운 정비구역 포함 여부, 권리산정기준일, 토지거래허가구역, 건축물대장 기본 정보를 한눈에 확인합니다.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function LookupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] bg-[#F8FAFC] px-4 py-8">
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-200" />
            <div className="h-80 animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
          </div>
        </div>
      }
    >
      <LookupPageClient />
    </Suspense>
  );
}
