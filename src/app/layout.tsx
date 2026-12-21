import type { Metadata } from 'next';
import Link from 'next/link';
import FooterLegalLinks from '@/components/FooterLegalLinks';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://jegaebaltester.vercel.app'),
  title: {
    default: '물딱지검사기 | 가계약 전 1분, 서울 재개발 현금청산 17대 X-ray',
    template: '%s | 물딱지검사기',
  },
  description:
    '매주 목요일 서울시보 권리산정기준일·서울시 조례 5대 부칙·등기부 취소선 정밀 판독으로 1분 만에 17대 현금청산 위험 신호와 계약서 방어 특약을 제공합니다.',
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '물딱지검사기 — 서울정비사업 리서치팀',
    title: '물딱지검사기 | 가계약금 쏘기 전 1분, 서울 재개발 빌라 현금청산 X-ray',
    description:
      '지번과 등기부 PDF 1장으로 서울시보 소급 권리산정기준일·조례 5대 부칙·17대 현금청산 함정을 1분 만에 대조합니다.',
  },
};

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
      </head>
      <body className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0F172A]">
        <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            {/* P0-2 헤더 로고 리디자인: 2줄 수평 스캔라인 기하학 심볼 + 워드마크 + 1px 세로선 + 무채색 텍스트 */}
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="flex items-center gap-2 font-extrabold tracking-[-0.03em] text-[#0F172A] shrink-0"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect x="1.5" y="2.5" width="15" height="2.4" rx="0.6" fill="#0F172A" />
                  <rect x="1.5" y="7.8" width="10.5" height="2.4" rx="0.6" fill="#0F172A" />
                  <rect x="1.5" y="13.1" width="15" height="1.6" rx="0.5" fill="#64748B" />
                  <rect x="13.6" y="7.8" width="2.9" height="2.4" rx="0.6" fill="#DC2626" />
                </svg>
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

            <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-semibold text-[#475569]">
              <Link href="/" className="hover:text-[#0F172A] transition-colors">
                무료 조회
              </Link>
              <Link href="/zones" className="hover:text-[#0F172A] transition-colors">
                구역 기준일
              </Link>
              <Link href="/inspect/new" className="hover:text-[#0F172A] transition-colors">
                정밀 검사
              </Link>
              <Link href="/compare" className="hover:text-[#0F172A] transition-colors">
                3건 비교
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-[#E5E7EB] bg-[#F6F7F9]">
          <div className="mx-auto max-w-6xl px-4 py-10 text-xs leading-relaxed text-[#64748B] space-y-2.5">
            <p className="font-bold text-[#0F172A]">
              물딱지검사기 서울정비사업 리서치팀 — 서울특별시 25개 자치구 정비사업 공부 대조 소프트웨어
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
