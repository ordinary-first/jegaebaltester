import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import BrandMark from '@/components/BrandMark';
import FooterLegalLinks from '@/components/FooterLegalLinks';
import { SITE_BASE_URL } from '@/lib/seo/zones';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#0F172A',
};

const GOOGLE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
const NAVER_VERIFICATION = process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_BASE_URL),
  title: {
    default: '물딱지검사기 | 가계약 전 1분, 서울 재개발 현금청산 17대 X-ray',
    template: '%s | 물딱지검사기',
  },
  description:
    '매주 목요일 서울시보 권리산정기준일·서울시 조례 5대 부칙·등기부 취소선 정밀 대조로 1분 만에 17대 입주권 탈락 사유와 계약서 방어 특약을 확인합니다.',
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': `${SITE_BASE_URL}/rss.xml`,
    },
  },
  verification: {
    ...(GOOGLE_VERIFICATION ? { google: GOOGLE_VERIFICATION } : {}),
    ...(NAVER_VERIFICATION
      ? {
          other: {
            'naver-site-verification': NAVER_VERIFICATION,
          },
        }
      : {}),
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: '/',
    siteName: '물딱지검사기 · 톡로그 서울정비사업 리서치팀',
    title: '물딱지검사기 | 가계약금 쏘기 전 1분, 서울 재개발 빌라 현금청산 X-ray',
    description:
      '지번과 등기부 PDF 1장으로 서울시보 소급 권리산정기준일·조례 5대 부칙·17대 입주권 탈락 사유를 1분 만에 대조합니다.',
  },
  twitter: {
    card: 'summary_large_image',
    title: '물딱지검사기 | 가계약금 쏘기 전 1분, 서울 재개발 빌라 현금청산 X-ray',
    description:
      '지번과 등기부 PDF 1장으로 서울시보 소급 권리산정기준일·조례 5대 부칙·17대 입주권 탈락 사유를 1분 만에 대조합니다.',
  },
};

const SITE_STRUCTURED_DATA = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: '물딱지검사기',
    alternateName: '서울 재개발 현금청산 17대 X-ray',
    url: SITE_BASE_URL,
    inLanguage: 'ko-KR',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: '물딱지검사기',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: SITE_BASE_URL,
    offers: {
      '@type': 'Offer',
      price: '29000',
      priceCurrency: 'KRW',
    },
    publisher: {
      '@type': 'Organization',
      name: '톡로그',
      url: SITE_BASE_URL,
    },
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_STRUCTURED_DATA) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0F172A]">
        <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            {/* P0-1 헤더 로고 통일: 파비콘과 1:1 일치하는 24px BrandMark + 워드마크 + 1px 세로선 */}
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="flex items-center gap-2 font-extrabold tracking-[-0.03em] text-[#0F172A] shrink-0"
              >
                <BrandMark size={24} />
                <span className="text-[15px] sm:text-base">물딱지검사기</span>
              </Link>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-3.5 w-px bg-[#CBD5E1]"
              />
              <span className="hidden sm:inline-block text-xs font-medium text-[#64748B]">
                서울 정비사업 X-ray
              </span>
            </div>

            <nav className="flex items-center gap-3.5 sm:gap-6 text-xs sm:text-sm font-semibold text-[#475569]">
              <Link href="/" className="hidden md:inline-block hover:text-[#0F172A] transition-colors">
                무료 조회
              </Link>
              <Link href="/zones" className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
                구역 기준일
              </Link>
              <Link href="/inspect/new" className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
                정밀 검사
              </Link>
              <Link href="/compare" className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
                3건 비교
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-[#E2E8F0] bg-[#F8FAFC] no-print">
          <div className="mx-auto max-w-6xl px-4 pt-5 pb-24 md:pb-5 text-xs leading-relaxed text-[#64748B] space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-[#0F172A]">
                물딱지검사기 서울정비사업 리서치팀 · 서울특별시 25개 자치구 정비사업 공부 대조 소프트웨어
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#475569]">
                <Link href="/zones" className="hover:text-[#0F172A] underline-offset-4 hover:underline">
                  서울 핵심 50개 구역 기준일
                </Link>
                <Link href="/guides" className="hover:text-[#0F172A] underline-offset-4 hover:underline">
                  현금청산 실전 가이드 10선
                </Link>
                <Link href="/sample-report" className="hover:text-[#0F172A] underline-offset-4 hover:underline">
                  100% 공개 샘플
                </Link>
                <a href="/rss.xml" className="hover:text-[#0F172A] underline-offset-4 hover:underline">
                  RSS
                </a>
              </div>
            </div>
            <p className="text-[#475569]">
              <strong className="font-semibold text-[#111827]">대조 기준:</strong> 서울 전역 2,246개 활성 정비구역 DB · 서울시보 정비구역 고시 · 서울시 도시정비조례 · 국토부 건축HUB · 대법원 등기부 항목 (자동 감시 반영)
            </p>
            <p>
              본 서비스는 매물 알선·중개 광고를 일절 받지 않으며, 사용자가 입력한 정보와 공개된 국가법령·서울시보 고시·공부 자료를 자동 대조하는 참고용 분석 소프트웨어입니다. 변호사법상 법률 감정이나 조합원 입주권 배정에 대한 법적 보증이 아니므로 최종 분양자격은 반드시 관할 구청 주거정비과 및 조합 정관을 통해 확인하시기 바랍니다.
            </p>
            <p className="text-[#64748B]">
              Zero-PII 원칙: 업로드된 등기부등본 PDF의 소유자 성명·주민번호는 브라우저에서 즉시 검정 박스로 로컬 마스킹되며 원본 파일은 서버에 단 1초도 저장되지 않습니다.
            </p>
            <FooterLegalLinks />
          </div>
        </footer>
      </body>
    </html>
  );
}
