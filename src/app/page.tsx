import { CheckCircle2, FileSearch, Lock, Scale } from 'lucide-react';
import AddressSearchForm from '@/components/AddressSearchForm';

export default function HomePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12 space-y-10">
      {/* 히어로 섹션 */}
      <section className="space-y-4 text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
            <span className="h-2 w-2 rounded-full bg-red-600" />
            서울특별시 25개 자치구 정비사업 전용 정밀 X-ray
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 tabular-nums">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            최종 동기화: 2026-12-17(목) 서울시보 검수 완료
          </div>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
          가계약금 쏘기 전 1분,
          <br />
          서울 재개발 빌라 &lsquo;물딱지(현금청산)&rsquo; X-ray
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
          &ldquo;100% 입주권 나와요&rdquo;라는 말만 믿지 마세요.
          <br className="hidden sm:inline" /> 공공 건축물대장 + 서울시보 고시 + 등기부등본 취소선 판독으로 14대 현금청산 함정과 계약서 방어 특약까지 한 번에 점검합니다.
        </p>
      </section>

      {/* 무료 1차 지번 조회 */}
      <AddressSearchForm />

      {/* 핵심 신뢰 지표 3카드 */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-900">
            <Scale className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">14대 결정론적 법령 룰셋</h3>
          <p className="text-xs leading-relaxed text-slate-600">
            서울시 도시정비조례 5대 부칙(1989·2003·2008·2010·2022)과 자치구 추천일 소급 기준일을 AI 추측이 아닌 순수 코드로 정밀 대조합니다.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Lock className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">브라우저 로컬 PII 마스킹</h3>
          <p className="text-xs leading-relaxed text-slate-600">
            등기부등본의 소유자 실명과 주민번호는 내 기기 브라우저에서 검정 박스로 즉시 가린 뒤 전송하며 원본 PDF는 서버에 저장하지 않습니다.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-700">
            <FileSearch className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">방어 특약 · 구청 전화 대본</h3>
          <p className="text-xs leading-relaxed text-slate-600">
            단순 위험 표시에서 끝나지 않고, 가계약서에 바로 복사해 넣는 방어 특약과 관할 구청 주거정비과 30초 확인 대본까지 함께 제공합니다.
          </p>
        </div>
      </section>

      {/* 14대 점검 범위 요약 */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">
          물딱지검사기 14대 정밀 점검 항목
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
          {[
            'R01. 권리산정기준일 이후 신축·착공(당일 경계 포함)',
            'R02. 다가구→다세대 전환 (2003.12.30 부칙 · 60㎡ 기준)',
            'R03. 도심공공주택복합사업 우선공급기준일',
            'R04. 필지 분할 및 서울 전역 사도(지목: 도로) 토허제',
            'R05. 투기과열지구 조합원 지위 양도 제한 (모아타운 구분)',
            'R06. 동일인 다물권자 / 세대원 분리 사각지대',
            'R07. 투기과열지구 5년 재당첨 제한 여부',
            'R08. 근린생활시설 불법 주거 (근생빌라)',
            'R09. 토지 단독 소유 90㎡ 과소필지 및 2003 경과 예외',
            'R10. 다수 공유지분 (대표 조합원 1인 묶임)',
            "R11. 무허가건축물('뚜껑') 1989.01.24 관리대장 부칙",
            'R12. 위반건축물 등재 및 대출·이행강제금 리스크',
            'R13. 취소선 구분 가처분·경매·신탁·과거 임차권등기',
            'R14. 토허제 2년 실거주·구역 경계·탑층·최신 서울시보',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
