import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { getAllSeoGuides } from '@/lib/seo/guides';
import { SITE_BASE_URL } from '@/lib/seo/zones';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: '서울 재개발 현금청산·권리산정기준일 실전 가이드 10선',
  description:
    '상도15구역 소급 기준일, 근생빌라 현금청산, 모아타운 사도 토허제, 집주인 숨은 다물권, 가계약 방어 특약, 구청 30초 확인 대본까지 실매수자 필수 가이드 10편을 무료로 확인하세요.',
  alternates: {
    canonical: `${SITE_BASE_URL}/guides`,
  },
};

export default function GuidesIndexPage() {
  const guides = getAllSeoGuides();

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: '물딱지검사기',
        item: `${SITE_BASE_URL}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: '실전 가이드',
        item: `${SITE_BASE_URL}/guides`,
      },
    ],
  };

  return (
    <div className="w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <section className="w-full bg-white border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 text-xs font-medium text-[#64748B]">
            <BookOpen className="h-3.5 w-3.5 text-[#0F172A]" />
            <span>서울 정비사업 실전 검증 가이드 · 10편 전수 공개</span>
          </div>
          <h1 className="text-[26px] sm:text-[34px] font-extrabold tracking-[-0.03em] text-[#111827] leading-[1.25] break-keep">
            서울 재개발 빌라 가계약 전,
            <br />
            반드시 읽어야 할 현금청산 방어 가이드 10선
          </h1>
          <p className="text-[14px] sm:text-[15px] text-[#475569] leading-[1.6] max-w-2xl break-keep">
            도시정비법·서울시 도시정비조례·서울시보 고시문과 대법원 판례를 바탕으로, 등기부가 깨끗해도 입주권이 날아가는 대표 함정과 현장 확인법을 정리했습니다.
          </p>
        </div>
      </section>

      <section className="w-full bg-[#F8FAFC]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guides.map((guide) => (
              <Link
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                className="group rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#0F172A] transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-2.5 py-0.5 font-bold text-[#334155]">
                      {String(guide.order).padStart(2, '0')} · {guide.category}
                    </span>
                    <span className="text-[#64748B] font-mono-num">{guide.publishedAt}</span>
                  </div>
                  <h2 className="text-[16px] sm:text-[17px] font-bold text-[#111827] group-hover:underline leading-snug break-keep">
                    {guide.title}
                  </h2>
                  <p className="text-[13px] text-[#475569] leading-[1.6] line-clamp-2">
                    {guide.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-3 text-xs font-bold text-[#111827]">
                  <span className="text-[11px] font-medium text-[#64748B] truncate">
                    {guide.targetKeywords.join(' · ')}
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    읽기
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#111827]">
                직접 조문·날짜 대조하기 번거로우신가요?
              </p>
              <p className="text-xs text-[#64748B]">
                서울 50개 핵심 정비구역 권리산정기준일 무료 1차 검증과 100% 공개 샘플 리포트를 먼저 확인해 보세요.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
              >
                내 집 물딱지 여부 무료 검증
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/sample-report"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-bold text-[#111827] hover:border-[#0F172A] transition-colors"
              >
                100% 공개 샘플 보기
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
