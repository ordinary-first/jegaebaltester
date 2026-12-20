import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title: '물딱지검사기 | 서울 재개발 빌라 현금청산 14대 X-ray',
  description:
    '가계약금 송금 전 1분, 서울특별시 25개 자치구 정비사업 빌라의 권리산정기준일·다가구 전환 부칙·토허제·등기부 권리를 14대 결정론적 룰로 정밀 진단합니다.',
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
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
            <div className="flex items-center gap-2.5">
              <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-slate-900">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span className="text-base">물딱지검사기</span>
              </Link>
              <span className="hidden sm:inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                서울특별시 25개구 전용
              </span>
            </div>
            <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
              <Link href="/" className="hover:text-slate-900 transition-colors">
                무료 1차 조회
              </Link>
              <Link href="/inspect/new" className="hover:text-slate-900 transition-colors">
                정밀 검사
              </Link>
              <Link href="/compare" className="hover:text-slate-900 transition-colors">
                3건 비교
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-16 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-4xl px-4 py-8 text-xs leading-relaxed text-slate-500 space-y-2">
            <p className="font-semibold text-slate-700">
              물딱지검사기 — 서울특별시 25개 자치구 정비사업 공부 대조 소프트웨어
            </p>
            <p>
              본 서비스는 사용자가 입력한 정보와 공개된 국가법령·서울시보 고시·공부 자료를 자동 대조하는 참고용 분석 소프트웨어이며, 변호사법상 법률 감정이나 조합원 입주권 배정에 대한 법적 보증이 아닙니다. 최종 분양자격은 반드시 관할 구청 주거정비과 및 조합 정관을 통해 확인하시기 바랍니다.
            </p>
            <p className="text-slate-400">
              Zero-PII 원칙: 업로드된 등기부등본 PDF의 성명·주민번호는 브라우저에서 로컬 마스킹되며 원본 파일은 서버에 저장되지 않습니다.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
