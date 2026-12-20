import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Lock,
  MapPin,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import AddressSearchForm from '@/components/AddressSearchForm';
import { formatCutoffDate, getVerifiedZones } from '@/lib/seo/zones';

export const revalidate = 3600;

const CONTRAST_ROWS = [
  {
    criteria: '이해충돌 여부',
    agent: '계약 성사 시 수수료 수취 (매수 권유 편향)',
    chatgpt: '중립적이나 책임 구조 부재',
    ours: '이해충돌 0% (매물 알선·분양 광고 일절 없음)',
  },
  {
    criteria: '서울시보 최신 고시',
    agent: '구역별 소급 추천일·사도 토허제 누락 빈번',
    chatgpt: '지난주 목요일 서울시보 고시 데이터 없음',
    ours: '매주 목요일 서울시보 고시 검수 DB 반영',
  },
  {
    criteria: '등기부 취소선 판독',
    agent: '육안 확인 (바쁠 때 말소 이력 누락)',
    chatgpt: '텍스트 추출 시 취소선(말소) 오인식 잦음',
    ours: '로컬 PII 마스킹 + Vision 취소선 전용 파싱',
  },
  {
    criteria: '서울 조례 5대 부칙',
    agent: '1989·2003·2008·2010 경과규정 혼동 잦음',
    chatgpt: '날짜 경계값·예외에서 환각(Hallucination)',
    ours: '100% 결정론적 코드 (15대 경계값 테스트 검증)',
  },
  {
    criteria: '계약 직전 실행 무기',
    agent: '구두 설명 위주',
    chatgpt: '일반론 조언',
    ours: '계약서 복붙 방어 특약 + 구청 30초 전화 대본',
  },
];

const DETECTION_CASES = [
  {
    region: '영등포구 ○○동 · 신통기획 후보지',
    badge: 'R02 RED 적발',
    badgeStyle: 'bg-red-50 text-red-700 border-red-200',
    title: '건축물대장 "위반 없음" 뒤에 숨은 2004년 다가구→다세대 전환',
    detail:
      '2003.12.30 부칙 경과 이후 다세대로 전환된 전용 48㎡ 빌라. 외관·건축물대장 표제부만으로는 구분되지 않았으나 변동사항과 등기부 표제부 교차 대조로 현금청산 위험 신호 검출.',
  },
  {
    region: '동작구 ○○동 · 모아타운 관리지역',
    badge: 'R04 RED 적발',
    badgeStyle: 'bg-red-50 text-red-700 border-red-200',
    title: '지목 "도(도로)" 사도 지분 포함 토지거래허가구역 함정',
    detail:
      '일반 대지 매물로 안내받았으나 브이월드 토지대장 지목 조회에서 사도("도") 필지 공유지분 분할 이력이 확인되어 토허제 및 권리산정 기준 위험 신호 즉시 경고.',
  },
  {
    region: '금천구 ○○동 · 초기 재개발 구역',
    badge: 'R13 ORANGE · R12 YELLOW',
    badgeStyle: 'bg-orange-50 text-orange-800 border-orange-200',
    title: '말소 취소선 속 과거 임차권등기명령 2회 + 옥탑 위반건축물',
    detail:
      '현재는 말소되어 취소선이 그어진 과거 보증금 미반환 이력(임차권등기명령)과 건축물대장 위반 표기를 동시 포착해 가계약 전 보증금 반환·이행강제금 방어 특약 제공.',
  },
];

export default async function HomePage() {
  const verifiedZones = await getVerifiedZones();
  const featuredZones = verifiedZones.slice(0, 6);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12 space-y-12">
      {/* 히어로 섹션 */}
      <section className="space-y-4 text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
            <span className="h-2 w-2 rounded-full bg-red-600" />
            서울특별시 25개 자치구 계약 직전 리스크 X-ray
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 tabular-nums">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            서울 25개구 기준일 동기화: 2026-12-17(목) 서울시보 반영
          </div>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
          가계약금 쏘기 전 1분,
          <br />
          서울 재개발 &lsquo;물딱지(현금청산)&rsquo; X-ray
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
          &ldquo;100% 입주권 나와요&rdquo;라는 말만 믿지 마세요.
          <br className="hidden sm:inline" /> 지번과 등기부 PDF 1장으로 서울시보 권리산정기준일·조례 5대 부칙·14대 현금청산 함정을 1분 만에 대조하고 계약서 방어 특약까지 확보합니다.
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
            등기부등본의 소유자 실명과 주민번호는 내 기기 브라우저에서 검정 박스로 즉시 가린 뒤 전송하며 원본 PDF는 서버에 단 1초도 저장하지 않습니다.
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

      {/* 3자 대립 비교표 */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            왜 일반 앱이나 ChatGPT가 아닌가요?
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            ChatGPT는 지난주 목요일 서울시보 권리산정기준일을 모릅니다
          </h2>
          <p className="text-xs text-slate-600">
            매물을 알선하지 않기에, 사지 말아야 할 이유만 가장 냉정하게 찾아냅니다.
          </p>
        </div>

        <div className="overflow-x-auto -mx-5 sm:mx-0 px-5 sm:px-0">
          <table className="w-full min-w-[600px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left">
                <th className="py-2.5 px-3 font-bold text-slate-600 w-32">비교 기준</th>
                <th className="py-2.5 px-3 font-semibold text-slate-500">현장 중개사 브리핑</th>
                <th className="py-2.5 px-3 font-semibold text-slate-500">무료 ChatGPT / 범용 AI</th>
                <th className="py-2.5 px-3 font-extrabold text-slate-900 bg-emerald-50/70 rounded-t-lg">
                  《물딱지검사기》
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CONTRAST_ROWS.map((row) => (
                <tr key={row.criteria}>
                  <td className="py-3 px-3 font-bold text-slate-800">{row.criteria}</td>
                  <td className="py-3 px-3 text-slate-600">{row.agent}</td>
                  <td className="py-3 px-3 text-slate-600">{row.chatgpt}</td>
                  <td className="py-3 px-3 font-semibold text-slate-900 bg-emerald-50/40">
                    {row.ours}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 비식별 실제 적발 아카이브 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-red-700">
              비식별 점검 사례 아카이브
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              &ldquo;위반건축물 없음&rdquo;만 보고 넘길 뻔한 실제 위험 신호 패턴
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">
            개인정보·특정 지번 비식별화 처리됨
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {DETECTION_CASES.map((item) => (
            <article
              key={item.title}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">{item.region}</span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${item.badgeStyle}`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  {item.badge}
                </span>
                <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 서울 핵심 정비구역 권리산정기준일 pSEO 바로가기 */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              서울시보 검수 구역 디렉토리
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              서울 주요 재개발·모아타운 권리산정기준일 바로 확인
            </h2>
          </div>
          <Link
            href="/zones"
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 hover:underline"
          >
            검수 구역 전체 보기 ({verifiedZones.length}곳)
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {featuredZones.map((zone) => (
            <Link
              key={zone.slug}
              href={`/zones/${zone.slug}`}
              className="group rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 hover:border-slate-900 hover:bg-white transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {zone.gu_name} {zone.dong_name}
                </span>
                <span className="text-emerald-700">검수완료</span>
              </div>
              <p className="text-xs font-bold text-slate-900 group-hover:underline line-clamp-1">
                {zone.zone_name}
              </p>
              <p className="text-[11px] text-slate-600 tabular-nums">
                기준일: <strong className="text-slate-900">{formatCutoffDate(zone.rights_cutoff_date)}</strong>
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 브랜드 오리진 스토리 */}
      <section className="rounded-xl border border-slate-200 bg-slate-900 text-slate-100 p-6 sm:p-7 space-y-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          물딱지검사기 서울정비사업 리서치팀
        </div>
        <h2 className="text-base sm:text-lg font-extrabold text-white leading-snug">
          &ldquo;3억짜리 빌라를 살 때, 정작 매수자 편에 서서 &lsquo;사지 말라&rsquo;고 말해줄 사람은 아무도 없었습니다.&rdquo;
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          무료 시세 앱은 책임지기 싫어 권리분석을 하지 않습니다. 범용 AI는 지난주 목요일 서울시보 소급 기준일을 모르고 등기부 취소선조차 헷갈립니다. 그래서 우리는 매물을 알선하지 않고, 중개 수수료도 분양 광고비도 받지 않으며 오직 가계약금 송금 직전 1분 만에 냉정하게 위험 신호만 찾아내는 서울 전용 검사기를 만들었습니다.
        </p>
        <p className="text-[11px] text-slate-400">
          ※ 본 서비스는 공개 법령·서울시보 고시·공부 자동 대조 소프트웨어이며 최종 입주권·분양자격 판단은 관할 구청 주거정비과 및 변호사 확인을 거치시기 바랍니다.
        </p>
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
