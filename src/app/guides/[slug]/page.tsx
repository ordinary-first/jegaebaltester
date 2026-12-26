import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, ShieldAlert } from 'lucide-react';
import {
  getAllSeoGuides,
  getAllSeoGuideSlugs,
  getSeoGuideBySlug,
} from '@/lib/seo/guides';
import { SITE_BASE_URL } from '@/lib/seo/zones';

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllSeoGuideSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getSeoGuideBySlug(slug);
  if (!guide) {
    return { title: '가이드를 찾을 수 없습니다' };
  }

  return {
    title: guide.title,
    description: guide.description,
    keywords: [...guide.targetKeywords, ...guide.tags],
    alternates: {
      canonical: `${SITE_BASE_URL}/guides/${guide.slug}`,
    },
    openGraph: {
      type: 'article',
      locale: 'ko_KR',
      url: `${SITE_BASE_URL}/guides/${guide.slug}`,
      title: `${guide.title} | 물딱지검사기`,
      description: guide.description,
      publishedTime: `${guide.publishedAt}T00:00:00+09:00`,
    },
  };
}

function renderInlineText(text: string) {
  const tokens = text.split(
    /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g
  );

  return tokens.map((token, idx) => {
    if (!token) return null;
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-[#111827]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[12.5px] font-mono-num font-semibold text-[#0F172A]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (/^https?:\/\//.test(token)) {
      const isInternal = token.startsWith(SITE_BASE_URL);
      if (isInternal) {
        const internalPath = token.slice(SITE_BASE_URL.length) || '/';
        return (
          <Link
            key={idx}
            href={internalPath}
            className="font-bold text-[#0F172A] underline underline-offset-4 hover:text-[#DC2626] break-all"
          >
            {token}
          </Link>
        );
      }
      return (
        <a
          key={idx}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-[#0F172A] underline underline-offset-4 hover:text-[#475569] break-all"
        >
          {token}
        </a>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getSeoGuideBySlug(slug);
  if (!guide) {
    notFound();
  }

  const allGuides = getAllSeoGuides();
  const relatedGuides = allGuides
    .filter((g) => g.slug !== guide.slug)
    .slice(0, 3);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    datePublished: `${guide.publishedAt}T00:00:00+09:00`,
    dateModified: `${guide.publishedAt}T00:00:00+09:00`,
    author: {
      '@type': 'Organization',
      name: '톡로그 (물딱지검사기 서울정비사업 리서치팀)',
    },
    publisher: {
      '@type': 'Organization',
      name: '톡로그',
      url: SITE_BASE_URL,
    },
    mainEntityOfPage: `${SITE_BASE_URL}/guides/${guide.slug}`,
    keywords: guide.targetKeywords.join(', '),
  };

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
      {
        '@type': 'ListItem',
        position: 3,
        name: guide.title,
        item: `${SITE_BASE_URL}/guides/${guide.slug}`,
      },
    ],
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-[820px] px-4 py-8 sm:py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            href="/guides"
            className="inline-flex items-center gap-1.5 font-semibold text-[#475569] hover:text-[#111827]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            실전 가이드 목록 (10편)
          </Link>
          <span className="text-[#64748B] font-mono-num">검수 발행일 {guide.publishedAt}</span>
        </div>

        <article className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-6">
          <header className="space-y-3 border-b border-[#F1F5F9] pb-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 font-bold text-[#334155]">
                <BookOpen className="h-3 w-3" />
                {guide.category}
              </span>
              {guide.targetKeywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]"
                >
                  {kw}
                </span>
              ))}
            </div>

            <h1 className="text-[22px] sm:text-[28px] font-extrabold tracking-[-0.025em] text-[#111827] leading-[1.35] break-keep">
              {guide.title}
            </h1>
          </header>

          <div className="space-y-4 text-[15px] leading-[1.75] text-[#334155] break-keep">
            {guide.blocks.map((block, idx) => {
              if (block.type === 'h2') {
                return (
                  <h2
                    key={idx}
                    className="pt-4 text-[18px] sm:text-[20px] font-extrabold tracking-[-0.02em] text-[#111827] leading-snug"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === 'h3') {
                return (
                  <h3
                    key={idx}
                    className="pt-2 text-[16px] font-bold text-[#111827] leading-snug"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === 'ul') {
                return (
                  <ul
                    key={idx}
                    className="list-disc pl-5 space-y-2 text-[14.5px] leading-[1.7] text-[#334155]"
                  >
                    {block.items.map((item, itemIdx) => (
                      <li key={itemIdx}>{renderInlineText(item)}</li>
                    ))}
                  </ul>
                );
              }
              if (block.type === 'ol') {
                return (
                  <ol
                    key={idx}
                    className="list-decimal pl-5 space-y-2 text-[14.5px] leading-[1.7] text-[#334155]"
                  >
                    {block.items.map((item, itemIdx) => (
                      <li key={itemIdx}>{renderInlineText(item)}</li>
                    ))}
                  </ol>
                );
              }
              if (block.type === 'hr') {
                return <hr key={idx} className="border-[#E2E8F0] my-4" />;
              }
              return <p key={idx}>{renderInlineText(block.text)}</p>;
            })}
          </div>

          {/* 하단 직통 전환 박스 */}
          <div className="rounded-[12px] border border-[#CBD5E1] bg-[#F8FAFC] p-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-[#111827]">
                  지금 검토 중인 서울 빌라, 가계약금 보내기 전에 10초만 대조해 보세요
                </p>
                <p className="text-xs text-[#475569] leading-relaxed">
                  서울 50개 핵심 정비구역 권리산정기준일·토허제 무료 조회와 17대 법령 정밀 X-ray 샘플 리포트를 로그인 없이 바로 확인하실 수 있습니다.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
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
                100% 공개 샘플 리포트 보기
              </Link>
              <Link
                href="/zones"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#475569] hover:text-[#111827] transition-colors"
              >
                서울 50개 구역 기준일 표
              </Link>
            </div>
          </div>

          <p className="border-t border-[#F1F5F9] pt-4 text-xs text-[#64748B]">
            ※ {guide.disclaimer}
          </p>
        </article>

        {/* 관련 가이드 3편 내부 링크 */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#111827]">함께 읽어야 할 실전 가이드</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {relatedGuides.map((rel) => (
              <Link
                key={rel.slug}
                href={`/guides/${rel.slug}`}
                className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 hover:border-[#0F172A] transition-colors space-y-1.5"
              >
                <span className="inline-flex rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                  {rel.category}
                </span>
                <p className="text-xs font-bold text-[#111827] leading-snug line-clamp-2">
                  {rel.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
