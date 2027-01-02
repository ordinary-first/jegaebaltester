import Link from 'next/link';
import { ArrowDown, ArrowRight, Check } from 'lucide-react';
import HeroSplitSection from '@/components/home/HeroSplitSection';
import {
  ContrastTableSection,
  FinalCtaAndStickyBar,
  LandingFaqSection,
  Section01LookupValve,
  WeaponDemoAndRulesSection,
} from '@/components/home/LandingInteractiveSections';
import { formatCutoffDate, getVerifiedZones } from '@/lib/seo/zones';
import PageEventTracker from '@/components/analytics/PageEventTracker';

export const revalidate = 3600;

const TIMEBOMB_STEPS = [
  {
    step: '1단계',
    timing: '계약 당일',
    title: '아무 문제 없어 보임',
    body: '등기부와 중개사 말만 믿고 계약금 송금',
    variant: 'neutral' as const,
  },
  {
    step: '2단계',
    timing: '2~4년 경과',
    title: '기대와 이자 누적',
    body: '매달 대출 이자를 내며 입주만 기다림',
    variant: 'neutral' as const,
  },
  {
    step: '3단계',
    timing: '관리처분 직전',
    title: '등기우편 1장 도착',
    body: '"현금청산 대상자입니다" 통보서 수령',
    variant: 'alert' as const,
  },
  {
    step: '4단계',
    timing: '계약 후폭풍',
    title: '되돌릴 수 없는 손실',
    body: '소송을 걸어도 되돌릴 수 없는 강제 청산',
    variant: 'aftermath' as const,
  },
];

const SELF_DECEPTION_REBUTTALS = [
  {
    quote: '"등기부등본 깨끗하던데요?"',
    headline: '깨끗해 보이는 등기부가 가장 위험합니다',
    reason: '함정은 현재 상태가 아니라 말소 취소선·소급 기준일·사도(골목길 땅) 지분에서 터집니다.',
  },
  {
    quote: '"경력 많은 중개사가 괜찮다던데요?"',
    headline: '중개사는 3년 뒤 청산에 책임지지 않습니다',
    reason: '수시로 바뀌는 서울시보 기준일과 조례 예외 규정(부칙)을 끝까지 대조하기 어렵습니다.',
  },
  {
    quote: '"급매라 오늘 안 넣으면 놓친대요"',
    headline: '피해자 공통점은 1분 확인을 건너뛴 겁니다',
    reason: '급매 압박에 29,000원 확인을 넘기는 순간 몇억이 그대로 묶입니다.',
  },
];

const BEFORE_AFTER_CASES = [
  {
    tag: '근생빌라 위반 · 입주권 탈락 사유',
    source: '용산·동작 ○○동 · 2026',
    tone: 'red' as const,
    fieldQuote: '"1층이지만 집처럼 쓰고 있고, 신통기획이라 입주권 문제없어요."',
    verdict: '건축물대장 근린생활시설 포착 · 서울시 개정 규정상 원칙적 현금청산 대상',
  },
  {
    tag: '사도 지분 분할 · 입주권 탈락 사유',
    source: '강동·광진 ○○동 · 2025',
    tone: 'red' as const,
    fieldQuote: '"대지지분도 포함돼 있고 급매로 싸게 나온 알짜 매물입니다."',
    verdict: '지목 도로(사도) 혼입 및 토허제 충돌 포착 · 기준일 이후 분할 시 입주권 박탈',
  },
  {
    tag: '1세대 다물권 · 현장 확인 필수',
    source: '대법원 판례 · 2023',
    tone: 'navy' as const,
    fieldQuote: '"등기부 보세요. 집주인 이름으로 된 집이 딱 이 한 채뿐입니다."',
    verdict: '동일 세대 가족 분산 보유 시 입주권 1개 제한 · 계약 전 재산세 확인·특약 필수',
  },
];

export default async function HomePage() {
  const verifiedZones = await getVerifiedZones();
  const featuredZones = verifiedZones.slice(0, 6);

  return (
    <div className="bg-[#FFFFFF]">
      <PageEventTracker eventName="landing_view" />
      {/* Hero (순백 #FFFFFF · 모바일에서는 샘플 카드 #F1F5F9 밴드 분리) */}
      <HeroSplitSection />

      {/* Section 01. 왜 현금청산이 흔한가 (모바일 #FFFFFF / 데스크톱 #F8FAFC) */}
      <section className="bg-[#FFFFFF] lg:bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-8 space-y-5">
          {/* 1) 상단 헤더 */}
          <div className="text-center space-y-2 max-w-3xl mx-auto">
            <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
              01 · 왜 현금청산이 흔한가
            </p>
            <h2 className="text-[24px] sm:text-[29px] font-bold tracking-[-0.025em] text-[#111827] leading-[1.3] break-keep">
              계약 당일엔 아무 문제 없었습니다.
              <br />
              3년 뒤 &lsquo;<span className="text-[#DC2626]">현금청산 통보서</span>&rsquo;로 모든 게 멈춥니다
            </h2>
            <p className="text-[14px] sm:text-[15px] text-[#334155] leading-[1.6] max-w-2xl mx-auto break-keep">
              물딱지 판정이 나면 팔리지도 않습니다. 낮은 감정가로 강제 정산되기까지 몇 년 내내 대출 이자만 냅니다.
            </p>
          </div>

          {/* 2) 2열 좌/우 대비 카드 (모바일에서도 나란히 2열 유지) */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 max-w-4xl mx-auto">
            <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-3.5 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#475569]" />
                정상 입주권
              </span>
              <div className="space-y-1">
                <p className="text-[14px] sm:text-[17px] font-extrabold text-[#111827] leading-snug break-keep">
                  신축 아파트 분양 자격
                </p>
                <p className="text-[12px] sm:text-sm font-medium text-[#475569] leading-snug break-keep">
                  조합원 지위 · 정상 매도
                </p>
              </div>
            </div>

            <div className="rounded-[14px] border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 sm:p-5 shadow-[0_1px_3px_rgba(220,38,38,0.06)] space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-[#FECACA] px-2.5 py-0.5 text-[11px] font-bold text-[#DC2626]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                현금청산 · 물딱지
              </span>
              <div className="space-y-1">
                <p className="text-[14px] sm:text-[17px] font-extrabold text-[#DC2626] leading-snug break-keep">
                  입주권 박탈 · 강제 정산
                </p>
                <p className="text-[12px] sm:text-sm font-bold text-[#991B1B] leading-snug break-keep">
                  매도 불가 · 5년 이자 지옥
                </p>
              </div>
            </div>
          </div>

          {/* 3) 4단계 시한폭탄 타임라인 */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#F1F5F9]">
              {TIMEBOMB_STEPS.map((item, idx) => {
                const isAlert = item.variant === 'alert';
                const isAftermath = item.variant === 'aftermath';
                const isLast = idx === TIMEBOMB_STEPS.length - 1;
                return (
                  <div
                    key={item.step}
                    className={`relative p-4 sm:p-5 flex flex-col gap-1.5 ${
                      isAlert ? 'bg-[#FEF2F2]/60' : 'bg-white'
                    }`}
                  >
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="hidden lg:inline-flex items-center justify-center absolute -right-3 top-1/2 -translate-y-1/2 z-10 h-6 w-6 rounded-full border border-[#E2E8F0] bg-white text-[11px] font-bold text-[#64748B]"
                      >
                        →
                      </span>
                    )}

                    <div className="flex items-center justify-between gap-2 text-xs font-mono-num">
                      <span
                        className={`inline-flex items-center gap-1.5 font-bold ${
                          isAlert || isAftermath ? 'text-[#DC2626]' : 'text-[#64748B]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isAlert || isAftermath ? 'bg-[#DC2626]' : 'bg-[#94A3B8]'
                          }`}
                        />
                        {item.step}
                      </span>
                      <span className="text-[11px] font-medium text-[#64748B]">
                        {item.timing}
                      </span>
                    </div>

                    <h3
                      className={`text-[15px] font-bold leading-snug ${
                        isAlert ? 'text-[#DC2626]' : 'text-[#111827]'
                      }`}
                    >
                      {item.title}
                    </h3>

                    <p
                      className={`text-[13px] leading-[1.5] ${
                        isAlert
                          ? 'font-semibold text-[#DC2626]'
                          : isAftermath
                            ? 'font-medium text-[#111827]'
                            : 'text-[#64748B]'
                      }`}
                    >
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4) 하단 3열 컴팩트 반박 카드 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SELF_DECEPTION_REBUTTALS.map((item) => (
              <div
                key={item.quote}
                className="rounded-[14px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#64748B]">{item.quote}</p>
                <p className="text-[15px] font-bold text-[#111827] leading-snug">
                  {item.headline}
                </p>
                <p className="text-[13px] text-[#64748B] leading-[1.55] font-mono-num">
                  {item.reason}
                </p>
              </div>
            ))}
          </div>

          {/* 5) 슬림 라이트 즉시 조회 전환 바 */}
          <Section01LookupValve />
        </div>
      </section>

      {/* Section 02. 2단계 안전 프로토콜 (모바일 #F8FAFC / 데스크톱 #FFFFFF) */}
      <section className="bg-[#F8FAFC] lg:bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-8 space-y-5">
          <div className="text-center space-y-2 max-w-3xl mx-auto">
            <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
              02 · 2단계 안전 프로토콜
            </p>
            <h2 className="text-[24px] sm:text-[29px] font-bold tracking-[-0.025em] text-[#111827] leading-[1.3] break-keep">
              등기부가 깨끗해도 입주권은 날아갑니다
            </h2>
            <p className="text-[14px] sm:text-[15px] text-[#334155] leading-[1.6] break-keep">
              계약 당일 &ldquo;다 나온다&rdquo;던 말은 3년 뒤 아무도 책임지지 않습니다.
            </p>
          </div>

          {/* 2개 스택 화이트 카드 (1px solid #E2E8F0) */}
          <div className="flex flex-col md:flex-row items-stretch gap-3 max-w-5xl mx-auto">
            <div className="flex-1 rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                1단계 · 무료 자동 진단
              </span>
              <h3 className="text-[17px] font-bold text-[#111827] leading-[1.35]">
                1단계 · 주소 15개 + 등기부 17개 위험 요약 (무료)
              </h3>
              <p className="text-[14px] text-[#334155] leading-[1.6]">
                주소만으로 공부 15개를 먼저 자동 대조하고, 등기부 PDF를 올리면 17개 위험 요약까지 같은 화면에서 채워집니다. 모두 통과해도 과신을 막기 위해{' '}
                <strong className="text-[#111827]">&lsquo;공부 결격 없음(서류상 탈락 사유 없음)&rsquo;</strong>으로 객관 표기합니다.
              </p>
            </div>

            <div className="flex items-center justify-center shrink-0 text-[#94A3B8]">
              <ArrowRight className="hidden md:block h-4 w-4" />
              <ArrowDown className="md:hidden h-4 w-4" />
            </div>

            <div className="flex-1 rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
                2단계 · 상세 근거 &amp; 현장 방어
              </span>
              <h3 className="text-[17px] font-bold text-[#111827] leading-[1.35]">
                2단계 · 상세 법령 근거 + 집주인 다물권 현장 봉쇄
              </h3>
              <p className="text-[14px] text-[#334155] leading-[1.6]">
                결제 시 항목별 상세 근거·추출 날짜와 함께, 등기부에 안 나오는 다물권(같은 구역 여러 채 보유)을 막는 카톡·확인서·특약을 즉시 생성합니다.
              </p>
            </div>
          </div>

          {/* 역설적 신뢰 고백 콜아웃 */}
          <div className="max-w-5xl mx-auto rounded-[14px] border border-[#E2E8F0] bg-white lg:bg-[#F8FAFC] px-5 py-4 space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] lg:bg-white border border-[#E2E8F0] px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F172A]" />
              솔직한 안내
            </span>
            <p className="text-[14px] sm:text-[15px] text-[#334155] leading-[1.6]">
              전산만으로 입주권 확정을 100% 장담할 수 있는 프로그램은 없습니다. 등기부에는 집주인이 같은 구역에 숨겨둔 다른 빌라가 나오지 않기 때문입니다. 그래서{' '}
              <strong className="text-[#111827]">《물딱지검사기》</strong>는 집을 대조하는{' '}
              <strong className="text-[#111827]">1단계 X-ray</strong>와 집주인 다물권을 막는{' '}
              <strong className="text-[#111827]">2단계 현장 무기</strong>를 하나로 묶었습니다.
            </p>
          </div>
        </div>
      </section>

      {/* Section 03. 실제 적발 사례 최신 3선 (모바일 #FFFFFF / 데스크톱 #F8FAFC) */}
      <section className="bg-[#FFFFFF] lg:bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-1.5 max-w-3xl">
              <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
                03 · 실제 적발 사례
              </p>
              <h2 className="text-[24px] sm:text-[29px] font-bold tracking-[-0.025em] text-[#111827] leading-[1.3] break-keep">
                &ldquo;다 구제된다&rdquo; &ldquo;문제없다&rdquo;던 말만 믿었다가 실제 현금청산 위기에 몰린 사례들
              </h2>
              <p className="text-[14px] sm:text-[15px] text-[#334155] leading-[1.6] break-keep">
                남의 얘기가 아닙니다. 지금도 서울 재개발 현장에서는 똑같은 멘트로 가계약이 이뤄지고 있습니다.
              </p>
            </div>
            <span className="text-xs text-[#64748B]">
              2023~2026 실제 보도·판례 기반 · 특정 지번 비식별화
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {BEFORE_AFTER_CASES.map((item) => {
              const isRed = item.tone === 'red';
              return (
                <article
                  key={item.tag}
                  className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3.5"
                >
                  {/* 1단: 사례 유형 상태 필 + 연도/지역 */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isRed
                          ? 'bg-[#FEF2F2] text-[#DC2626]'
                          : 'bg-[#F1F5F9] text-[#111827]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isRed ? 'bg-[#DC2626]' : 'bg-[#0F172A]'
                        }`}
                      />
                      {item.tag}
                    </span>
                    <span className="text-[11px] font-medium text-[#64748B] truncate">
                      {item.source}
                    </span>
                  </div>

                  {/* 2단: 현장에서 듣는 말 1줄 인용 */}
                  <div className="border-b border-[#F1F5F9] pb-3 lg:min-h-[54px] flex items-center">
                    <p className="text-[14px] font-bold text-[#111827] leading-snug">
                      {item.fieldQuote}
                    </p>
                  </div>

                  {/* 3단: 연빨강 틴트 1줄 판정 결론 */}
                  <div className="rounded-lg bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-semibold text-[#991B1B] leading-snug">
                    {item.verdict}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 비교표. 기존 대안과의 비교 (#FFFFFF) */}
      <section className="bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-8">
          <ContrastTableSection />
        </div>
      </section>

      {/* Section 04. 계약 현장 방어 무기 (#F8FAFC) */}
      <section className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-8">
          <WeaponDemoAndRulesSection />
        </div>
      </section>

      {/* Section 05. 오픈 특가 요금제 (순백 #FFFFFF · 3건 패스 최상단 강조 + 단건 컴팩트) */}
      <section
        id="pricing"
        className="scroll-mt-16 bg-[#FFFFFF] border-b border-[#E2E8F0]"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-10 space-y-6">
          <div className="text-center space-y-2 max-w-3xl mx-auto">
            <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
              05 · 오픈 특가 요금제
            </p>
            <h2 className="text-[24px] sm:text-[30px] font-extrabold tracking-[-0.025em] text-[#111827] leading-[1.3] font-mono-num break-keep">
              29,000원 아끼려다
              <br />
              <span className="text-[#DC2626]">수억 원과 5년 세월</span>을 걸고 도박하시겠습니까?
            </h2>
            <p className="text-[14px] sm:text-[15px] text-[#334155] leading-[1.6] break-keep">
              가계약금 송금 전 1분의 검증이 앞으로의 5년을 지킵니다.
            </p>
          </div>

          {/* 요금제 위계 스택: 주력 3건 패스 최상단 + 보조 단건 컴팩트 배치 */}
          <div className="mx-auto max-w-3xl space-y-3.5">
            {/* 주력 카드: 임장 후보 3건 60일 패스 (최상단 강조) */}
            <div className="rounded-[14px] border-[1.5px] border-[#0F172A] bg-white p-5 sm:p-6 shadow-[0_8px_24px_rgba(15,23,42,0.06)] space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    가장 많이 선택
                  </span>
                  <span className="text-xs font-semibold text-[#475569] font-mono-num">
                    60일 보관 · 3건 나란히 비교
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[19px] sm:text-[21px] font-extrabold text-[#111827]">
                    임장 후보 3건 60일 패스
                  </h3>
                  <p className="font-mono-num">
                    <span className="text-sm text-[#94A3B8] line-through mr-2">99,000원</span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
                      59,000원
                    </span>
                    <span className="ml-1.5 text-xs font-semibold text-[#475569]">
                      (건당 19,667원)
                    </span>
                  </p>
                </div>
              </div>

              {/* 내부 1줄 후킹 박스 */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-[13px] sm:text-sm font-semibold text-[#111827] leading-snug">
                1채에서 탈락이 나와도 다음 후보 2채까지 한 번에 걸러내세요
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[13.5px] text-[#334155] font-medium">
                {[
                  '17대 정밀 X-ray + 방어 무기 4종 × 3건',
                  '후보 물건 나란히 비교표 (/compare) · 60일 보관',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-[#0F172A] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2.5 text-center pt-1">
                <Link
                  href="/inspect/new?plan=pack3"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-5 py-3.5 text-sm sm:text-[15px] font-extrabold text-white hover:bg-slate-800 transition-colors"
                >
                  <span>3건 패스로 안전하게 검증하기</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
                <Link
                  href="/sample-report"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#475569] hover:text-[#111827] underline underline-offset-4 transition-colors"
                >
                  결제 전 실제 결과물 샘플(100% 공개) 먼저 확인하기 →
                </Link>
              </div>
            </div>

            {/* 보조 카드: 단건 정밀 X-ray 리포트 (컴팩트 배치) */}
            <div className="rounded-[14px] border border-[#E2E8F0] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[16px] font-bold text-[#111827]">
                    단건 정밀 X-ray 리포트
                  </h3>
                  <span className="inline-flex rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-semibold text-[#475569] font-mono-num">
                    1건 · 7일 차액 업그레이드
                  </span>
                </div>
                <p className="font-mono-num">
                  <span className="text-xs text-[#94A3B8] line-through mr-1.5">49,000원</span>
                  <span className="text-xl font-extrabold text-[#111827]">29,000원</span>
                  <span className="ml-2 text-xs text-[#64748B] font-sans">
                    17대 X-ray + 방어 무기 4종 전체 포함
                  </span>
                </p>
              </div>

              <Link
                href="/inspect/new?plan=single"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-bold text-[#111827] hover:border-[#0F172A] hover:bg-[#F8FAFC] transition-colors shrink-0 whitespace-nowrap"
              >
                단건 검증
              </Link>
            </div>
          </div>

          {/* [신뢰 장치 4] 한계 선공개 & 역설적 거절 블록 (요금제 카드 하단 유지) */}
          <div className="mx-auto max-w-4xl rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 space-y-1.5">
              <p className="text-sm font-bold text-[#111827]">
                결제 전에 먼저 솔직하게 말씀드립니다
              </p>
              <p className="text-[13px] text-[#334155] leading-[1.6]">
                《물딱지검사기》는 변호사나 구청을 대신해 입주권을 법적으로 보장하는 서비스가 아니며, 등기부에 안 나오는 집주인의 숨은 다물권까지 시스템이 자동 조회할 수는 없습니다. 그래서 1단계에서 공부·법령 17가지를 기계적으로 대조하고, 2단계에서 집주인 다물권을 직접 걸러낼 질문 대본과 확인서·특약을 함께 드립니다.
              </p>
            </div>
            <div className="lg:col-span-5 lg:border-l lg:border-[#E2E8F0] lg:pl-4 space-y-1.5">
              <p className="text-xs font-bold text-[#111827]">
                아래에 해당하시면 29,000원을 결제하지 마세요
              </p>
              <ul className="space-y-1 text-[12.5px] text-[#475569] leading-[1.55]">
                <li>· 아직 가계약 계획 없이 동네 시세만 가볍게 둘러보시는 분 (상단 무료 검증만으로 충분합니다)</li>
                <li>· 이미 구청 주거정비과와 법무사를 통해 기준일과 매도인 다물권 확인을 모두 마치신 분</li>
              </ul>
            </div>
          </div>

          {/* 전자상거래법 기본 환불 안내 */}
          <div className="mx-auto max-w-4xl rounded-[14px] border border-[#E2E8F0] bg-white px-5 py-3.5 text-[12.5px] text-[#475569] leading-[1.6]">
            <strong className="font-bold text-[#111827]">환불 안내:</strong> 결제 후 리포트 열람 전에는 7일 이내 전액 환불이 가능하며, 열람 후에도 등기부 날짜·취소선·면적·기준일 등 인식·대조 오류가 확인되면 24시간 이내 무료 재검사 또는 100% 전액 환불해 드립니다.
          </div>
        </div>
      </section>

      {/* Section 06. 서울시보 검수 구역 (#F8FAFC) */}
      <section className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-1">
              <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
                06 · 서울시보 검수 구역
              </p>
              <h2 className="text-[22px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#111827] leading-[1.3]">
                서울 전역 2,246개 활성 정비구역 DB · 핵심 50개 구역 고시문 검수 완료
              </h2>
            </div>
            <Link
              href="/zones"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#111827] underline underline-offset-4 hover:text-[#475569] shrink-0"
            >
              50개 검수 구역 디렉토리 보기
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {featuredZones.map((zone) => (
              <Link
                key={zone.slug}
                href={`/zones/${zone.slug}`}
                className="group rounded-[14px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#94A3B8] transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#64748B]">
                  <span>
                    {zone.gu_name} {zone.dong_name}
                  </span>
                  <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                    고시문 검수완료
                  </span>
                </div>
                <p className="text-sm font-bold text-[#111827] group-hover:underline line-clamp-1">
                  {zone.zone_name}
                </p>
                <p className="text-xs text-[#64748B] font-mono-num border-t border-[#F1F5F9] pt-2">
                  권리산정기준일{' '}
                  <strong className="text-[#111827]">
                    {formatCutoffDate(zone.rights_cutoff_date)}
                  </strong>
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + [신뢰 장치 6] 제작자 진정성 노트 (#FFFFFF) */}
      <section className="bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-8 space-y-5">
          <LandingFaqSection />

          {/* [신뢰 장치 6] 제작자 진정성 노트 (최하단 다크 CTA 바로 위 · max-w 760px) */}
          <div className="mx-auto max-w-[760px] rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-2">
            <h3 className="text-[16px] font-bold text-[#111827]">
              왜 《물딱지검사기》를 만들었나요?
            </h3>
            <p className="text-[13.5px] sm:text-[14px] text-[#334155] leading-[1.65]">
              서울 재개발 빌라는 한 번 계약하면 수억 원이 묶입니다. 그런데 정작 계약 직전 현장에서는 &ldquo;입주권 다 나온다&rdquo;는 말만 믿고 기준일이나 근생빌라, 매도인 다물권 여부를 확인하지 못한 채 가계약금을 보내는 일이 반복됩니다. 30분만 공부와 조례를 대조했어도 막을 수 있던 억대 손실을 가계약 전 1분 안에 스스로 점검할 수 있게 만들었습니다.
            </p>
          </div>
        </div>
      </section>

      {/* 유일한 다크 네이비 대형 마감 CTA (#0B1120) · 모바일 스티키 바 */}
      <FinalCtaAndStickyBar />
    </div>
  );
}
