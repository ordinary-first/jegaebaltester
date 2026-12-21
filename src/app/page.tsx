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

export const revalidate = 3600;

const TIMEBOMB_STEPS = [
  {
    step: 'STEP 1',
    timing: '계약 당일',
    title: '아무 문제 없어 보임',
    body: '깨끗한 등기부 · 중개사의 "무조건 입주권 나와요" 말에 가계약금 송금',
    variant: 'neutral1' as const,
  },
  {
    step: 'STEP 2',
    timing: '2~4년 경과',
    title: '기대와 이자 누적',
    body: '매달 대출 이자를 내며 새 아파트 입주만 기다림',
    variant: 'neutral2' as const,
  },
  {
    step: 'STEP 3',
    timing: '관리처분 직전',
    title: '등기우편 1장 도착',
    body: '"귀하는 조합원 분양 대상이 아닌 현금청산 대상자입니다"',
    variant: 'alert' as const,
  },
  {
    step: 'STEP 4',
    timing: '계약 후폭풍',
    title: '되돌릴 수 없는 손실',
    body: '중개사 "그땐 몰랐죠" · 소송해도 기준일 위반은 번복 불가 · 감정가 강제 청산',
    variant: 'aftermath' as const,
  },
];

const CASH_LIQUIDATION_CONTRAST_ROWS = [
  {
    label: '최종 결과',
    success: '신축 아파트 분양 자격(입주권) 확보',
    failure: '새 아파트 입주권 박탈 · 강제 현금 청산',
  },
  {
    label: '자산 변화',
    success: '정비사업 진행에 따른 신축 가치 상승',
    failure: '4억에 샀어도 낮은 감정가로 강제 정산 — 매수가조차 못 건지는 경우 다수',
  },
  {
    label: '자금 상태',
    success: '조합원 지위 유지 · 정상 매도 가능',
    failure: '수년간 대출 이자만 내다 끝남 — 소송해도 기준일 위반은 뒤집지 못함',
  },
];

const SELF_DECEPTION_REBUTTALS = [
  {
    quote: '"등기부등본 깨끗하던데요?"',
    rebuttal:
      "현금청산 함정은 등기부 '현재 상태'가 아니라 말소된 과거 취소선, 2003년 다세대 전환 시점, 지목(도로) 지분에서 터집니다. 깨끗해 보이는 등기부가 가장 위험합니다.",
  },
  {
    quote: '"경력 많은 중개사가 괜찮다던데요?"',
    rebuttal:
      '중개사는 계약서 도장 찍는 날 수수료를 받습니다. 매주 바뀌는 서울시보 소급 기준일과 조례 5대 부칙을 끝까지 대조해 주지도, 3년 뒤 현금청산에 법적 책임을 져주지도 않습니다.',
  },
  {
    quote: '"급매라 오늘 안 넣으면 놓친대요"',
    rebuttal:
      '현금청산 피해자의 공통점은 단 하나입니다. "오늘 안 넣으면 딴 사람한테 넘어간다"는 말에 1분 확인을 건너뛴 것. 29,000원 아끼려다 몇억이 묶입니다.',
  },
];

const BEFORE_AFTER_CASES = [
  {
    code: 'R02 · RED',
    region: '영등포구 ○○동 · 신통기획 후보지',
    tone: 'red' as const,
    fieldQuote: '"건축물대장 보세요, 위반건축물 딱지 하나 없이 깨끗합니다."',
    xrayFinding:
      '2004년 다가구 → 다세대 전환 이력 포착. 서울 조례 지분 쪼개기 기준 위반으로 현금청산 고위험.',
  },
  {
    code: 'R04 · RED',
    region: '동작구 ○○동 · 모아타운 관리지역',
    tone: 'red' as const,
    fieldQuote: '"대지지분도 넉넉하고 급매로 싸게 나온 알짜 빌라입니다."',
    xrayFinding:
      "지목 '도(도로)' 사도 지분 혼입 + 토지거래허가구역 요건 충돌 포착. 계약 전 구청 확인 필수.",
  },
  {
    code: 'R13 · ORANGE',
    region: '금천구 ○○동 · 초기 재개발 구역',
    tone: 'orange' as const,
    fieldQuote: '"예전 임차권은 다 말소(줄 그임) 처리돼서 문제없어요."',
    xrayFinding:
      '등기부 취소선 전용 파싱으로 과거 임차권등기명령 이력 + 잔존 유효 권리 분리 추출.',
  },
];

export default async function HomePage() {
  const verifiedZones = await getVerifiedZones();
  const featuredZones = verifiedZones.slice(0, 6);

  return (
    <div className="bg-[#FFFFFF]">
      {/* Hero (순백 #FFFFFF · 풀-블리드 지적도 모눈 그리드) */}
      <HeroSplitSection />

      {/* Section 01. 팩트 기반 손실회피 & 4단계 시한폭탄 타임라인 — 풀-블리드 #F6F7F9 */}
      <section className="bg-[#F6F7F9] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-10">
          {/* 1) 상단 헤더 (중앙 정렬) */}
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
              01 · 왜 현금청산이 흔한가
            </p>
            <h2 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.28]">
              계약 당일엔 아무 문제 없었습니다.
              <br />
              3년 뒤 &lsquo;현금청산 통보서&rsquo; 한 장으로 몇억이 날아갑니다
            </h2>
            <p className="text-[15px] sm:text-[16px] text-[#475569] leading-[1.68] max-w-3xl mx-auto">
              현업 재개발 전문가들이 입을 모아 경고합니다. 수억 원짜리 거래인데도 &lsquo;현금청산&rsquo;이 뭔지, 내 빌라가 해당되는지조차 모른 채 중개사 말만 믿고 계약했다가 돌이킬 수 없는 손실을 입는 사례가 현장에 넘쳐납니다.
            </p>
          </div>

          {/* 2) 신규 컴포넌트 ①: 현금청산 시한폭탄 4단계 타임라인 (단일 화이트 바 4등분) */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
              {TIMEBOMB_STEPS.map((item, idx) => {
                const isAlert = item.variant === 'alert';
                const isAftermath = item.variant === 'aftermath';
                const isLast = idx === TIMEBOMB_STEPS.length - 1;
                return (
                  <div
                    key={item.step}
                    className={`relative p-5 sm:p-6 flex flex-col gap-2.5 ${
                      isAlert
                        ? 'bg-[#FEF2F2]/75'
                        : isAftermath
                          ? 'bg-white border-l-0 lg:border-l-2 lg:border-l-[#DC2626] max-lg:border-l-2 max-lg:border-l-[#DC2626]'
                          : 'bg-white'
                    }`}
                  >
                    {/* 데스크톱 4열 간 우측 방향 연결 화살표 */}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="hidden lg:inline-flex items-center justify-center absolute -right-3 top-1/2 -translate-y-1/2 z-10 h-6 w-6 rounded-full border border-[#E5E7EB] bg-white text-[11px] font-bold text-[#64748B]"
                      >
                        →
                      </span>
                    )}

                    <div className="flex items-center justify-between gap-2 font-mono-num">
                      <span
                        className={`text-[11px] font-bold tracking-[0.04em] ${
                          isAlert || isAftermath ? 'text-[#DC2626]' : 'text-[#64748B]'
                        }`}
                      >
                        {item.step}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          isAlert
                            ? 'text-[#DC2626]'
                            : isAftermath
                              ? 'text-[#0F172A]'
                              : 'text-[#64748B]'
                        }`}
                      >
                        {item.timing}
                      </span>
                    </div>

                    <h3
                      className={`text-[15px] sm:text-base font-extrabold leading-snug ${
                        isAlert
                          ? 'text-[#DC2626]'
                          : isAftermath
                            ? 'text-[#0F172A]'
                            : item.variant === 'neutral2'
                              ? 'text-[#334155]'
                              : 'text-[#475569]'
                      }`}
                    >
                      {item.title}
                    </h3>

                    <p
                      className={`text-xs sm:text-[13px] leading-[1.65] font-mono-num ${
                        isAlert
                          ? 'font-bold text-[#DC2626]'
                          : isAftermath
                            ? 'font-semibold text-[#0F172A]'
                            : 'text-[#475569]'
                      }`}
                    >
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3) 중앙 2열 '냉혹한 대비 카드' (동일 높이 · 구체적 손실 문구) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {/* 좌측 카드: 정상 입주권 취득 */}
            <article className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden flex flex-col">
              <div className="h-[2px] w-full bg-[#0F172A]" />
              <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                <h3 className="text-base sm:text-[17px] font-extrabold text-[#0F172A]">
                  정상 입주권 취득
                </h3>
                <span className="text-xs font-bold text-[#64748B]">성공</span>
              </div>
              <dl className="flex-1 divide-y divide-[#F1F5F9] px-6">
                {CASH_LIQUIDATION_CONTRAST_ROWS.map((row) => (
                  <div
                    key={row.label}
                    className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline"
                  >
                    <dt className="sm:col-span-3 text-xs font-bold text-[#64748B]">
                      {row.label}
                    </dt>
                    <dd className="sm:col-span-9 text-sm font-semibold text-[#0F172A] leading-[1.6]">
                      {row.success}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>

            {/* 우측 카드: 현금청산 · 물딱지 판정 */}
            <article className="rounded-xl border border-[#FECACA] bg-white overflow-hidden flex flex-col">
              <div className="h-[2px] w-full bg-[#DC2626]" />
              <div className="px-6 py-4 bg-[#FEF2F2] border-b border-[#FECACA] flex items-center justify-between gap-2">
                <h3 className="text-base sm:text-[17px] font-extrabold text-[#DC2626]">
                  현금청산 · 물딱지 판정
                </h3>
                <span className="text-xs font-bold text-[#DC2626]">실패</span>
              </div>
              <dl className="flex-1 divide-y divide-[#F1F5F9] px-6">
                {CASH_LIQUIDATION_CONTRAST_ROWS.map((row) => (
                  <div
                    key={row.label}
                    className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline"
                  >
                    <dt className="sm:col-span-3 text-xs font-bold text-[#64748B]">
                      {row.label}
                    </dt>
                    <dd className="sm:col-span-9 text-sm font-bold text-[#DC2626] leading-[1.6] font-mono-num">
                      {row.failure}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          </div>

          {/* 4) 하단 3열 스트립: 독자의 3대 자기기만 격파 (모노크롬 타이포 그리드) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#E5E7EB] pt-7">
            {SELF_DECEPTION_REBUTTALS.map((item, idx) => (
              <div
                key={item.quote}
                className={`space-y-2 ${
                  idx > 0 ? 'md:border-l md:border-[#E5E7EB] md:pl-6' : ''
                }`}
              >
                <p className="text-[15px] font-extrabold text-[#0F172A] leading-snug">
                  {item.quote}
                </p>
                <p className="text-xs sm:text-sm text-[#475569] leading-[1.68] font-mono-num">
                  {item.rebuttal}
                </p>
              </div>
            ))}
          </div>

          {/* 5) 신규 컴포넌트 ②: Section 01 최하단 '즉시 조회 전환 밸브' */}
          <Section01LookupValve />
        </div>
      </section>

      {/* Section 02. 2단계 안전 프로토콜 — 풀-블리드 #FFFFFF */}
      <section className="bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-8">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
              02 · 2단계 안전 프로토콜
            </p>
            <p className="text-sm sm:text-[15px] font-semibold text-[#475569] leading-relaxed">
              등기부·기준일 함정만 피해도 끝이 아닙니다. 현장에서 가장 억울하게 당하는 함정이 하나 더 있습니다.
            </p>
            <h2 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.25]">
              재개발에서는 &lsquo;집&rsquo;이 멀쩡해도
              <br />
              &lsquo;집주인&rsquo; 때문에 새 아파트를 못 받습니다
            </h2>
          </div>

          {/* 역설적 신뢰 고백 콜아웃 (좌측 4px 네이비 보더 · #F6F7F9) */}
          <div className="rounded-lg border border-[#E5E7EB] border-l-4 border-l-[#0B1120] bg-[#F6F7F9] px-5 py-5 sm:px-7 sm:py-6 text-[15px] sm:text-[16px] text-[#334155] leading-[1.68]">
            <p>
              <strong className="text-[#0F172A]">솔직히 말씀드립니다.</strong> 세상에 전산만으로 &ldquo;100% 입주권 확정&rdquo;을 장담할 수 있는 프로그램은 없습니다. 등기부등본에는 집주인이 같은 구역에 숨겨둔 다른 빌라가 나오지 않기 때문입니다. 그래서{' '}
              <strong className="text-[#0F172A]">《물딱지검사기》</strong>는 무책임한 &lsquo;안전&rsquo; 도장을 폐기하고, 집을 뚫어보는{' '}
              <strong className="text-[#0F172A]">1단계 X-ray</strong>와 집주인의 거짓말을 막는{' '}
              <strong className="text-[#0F172A]">2단계 계약 현장 무기</strong>를 하나로 묶었습니다.
            </p>
          </div>

          {/* 2단 연결 카드 (파스텔 제거: 좌 순백 1px 보더 / 우 다크 계측기 #0B1120) */}
          <div className="flex flex-col md:flex-row items-stretch gap-4">
            <div className="flex-1 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-2.5">
              <p className="text-xs font-bold text-[#64748B]">
                1단계 · 1분 자동 판독
              </p>
              <h3 className="text-lg font-bold text-[#0F172A]">
                집의 17대 법령·공부 함정 X-ray
              </h3>
              <p className="text-sm text-[#475569] leading-[1.65]">
                서울시보 권리산정기준일·건축물대장·등기부 취소선까지 17대 룰로 교차 대조합니다. 전부 통과해도 과신을 막기 위해{' '}
                <strong className="text-[#0F172A]">&lsquo;1단계 미검출&rsquo;</strong>로 표기합니다.
              </p>
            </div>

            <div className="flex items-center justify-center shrink-0 text-[#64748B]">
              <ArrowRight className="hidden md:block h-5 w-5" />
              <ArrowDown className="md:hidden h-5 w-5" />
            </div>

            <div className="flex-1 rounded-xl bg-[#0B1120] text-slate-100 p-6 space-y-2.5">
              <p className="text-xs font-bold text-slate-400">
                2단계 · 계약 현장 방어
              </p>
              <h3 className="text-lg font-bold text-white">
                집주인 숨은 다물권 차단 무기 4종
              </h3>
              <p className="text-sm text-slate-300 leading-[1.65]">
                중개사 발송용 재산세 요청 카톡 3톤 · 거부 멘트 거짓말 탐지기 · 도정법 제122조 매도인 확인서 &amp; 계약서 복붙 특약 · 구청 30초 전화 대본을 즉시 제공합니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 03. 실제 적발 사례 (Before/After) — 풀-블리드 #F6F7F9 */}
      <section className="bg-[#F6F7F9] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
                03 · 실제 적발 사례
              </p>
              <h2 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.25]">
                등기부만 대충 보고 계약했다가 걸리는 대표 함정 3가지
              </h2>
            </div>
            <span className="text-xs text-[#64748B]">
              개인정보·특정 지번 비식별화 처리됨
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {BEFORE_AFTER_CASES.map((item) => {
              const isRed = item.tone === 'red';
              return (
                <article
                  key={item.code}
                  className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden flex flex-col"
                >
                  {/* 상단 #F6F7F9: 현장에서 듣는 말 — 3열 카드 수평 경계선 1px 정렬 */}
                  <div className="bg-[#F6F7F9] px-5 py-4 border-b border-[#E5E7EB] flex flex-col gap-2 lg:min-h-[108px]">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#64748B]">
                      <span>현장에서 듣는 말</span>
                      <span>{item.region}</span>
                    </div>
                    <p className="text-sm font-bold text-[#0F172A] leading-snug lg:min-h-[42px] flex items-center">
                      {item.fieldQuote}
                    </p>
                  </div>

                  {/* 하단 순백 + 좌측 시맨틱 라인: 1분 X-ray 적발 결과 */}
                  <div
                    className={`flex-1 px-5 py-4 space-y-2.5 border-l-[3px] ${
                      isRed ? 'border-l-[#DC2626]' : 'border-l-[#D97706]'
                    }`}
                  >
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold font-mono-num ${
                        isRed
                          ? 'bg-red-50 text-[#DC2626]'
                          : 'bg-amber-50 text-[#D97706]'
                      }`}
                    >
                      {item.code}
                    </span>
                    <p className="text-sm text-[#334155] leading-[1.6]">
                      {item.xrayFinding}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 비교표. 기존 대안과의 비교 — 풀-블리드 #FFFFFF */}
      <section className="bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <ContrastTableSection />
        </div>
      </section>

      {/* Section 04. 결제 즉시 받는 4대 방어 무기 (인터랙티브 데모) & 17대 룰셋 통합 — 풀-블리드 #F6F7F9 */}
      <section className="bg-[#F6F7F9] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <WeaponDemoAndRulesSection />
        </div>
      </section>

      {/* Section 05. 오픈 특가 요금제 + 모노크롬 3열 리스크 리버설 — 풀-블리드 #FFFFFF */}
      <section className="bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-8">
          <div className="text-center space-y-2 max-w-3xl mx-auto">
            <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
              05 · 오픈 특가 요금제
            </p>
            <h2 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.28] font-mono-num">
              4억짜리 계약을 지키는데,
              <br />
              29,000원을 아낄 이유는 없습니다
            </h2>
          </div>

          {/* 최상단 가격 비교 앵커 스트립 */}
          <div className="rounded-lg bg-[#0B1120] px-5 py-4 text-center text-xs sm:text-sm text-slate-300 font-mono-num">
            <span className="text-slate-400">
              가계약금 3,000만 원 · 변호사 사전 검증 50~200만 원
            </span>
            <span className="mx-2.5 text-slate-500">→</span>
            <strong className="text-white">
              내 전 재산 지키는 1분 방어 비용 29,000원 (매수가의 0.007%)
            </strong>
          </div>

          {/* 2단 요금제 카드 (파스텔 배경 제거 · 순백 + 2px 옵시디언 강조) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* 좌측 카드: SINGLE_29K */}
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#64748B] font-mono-num">
                    41% 오픈 특가 · 1건
                  </p>
                  <h3 className="text-xl font-bold text-[#0F172A]">
                    단건 정밀 X-ray 리포트
                  </h3>
                  <p className="pt-1 font-mono-num">
                    <span className="text-sm text-[#94A3B8] line-through mr-2">49,000원</span>
                    <span className="text-3xl font-extrabold text-[#0F172A]">29,000원</span>
                  </p>
                </div>

                <ul className="space-y-2.5 border-t border-[#E5E7EB] pt-4 text-sm text-[#334155]">
                  {[
                    '17대 법령 X-ray 판정표',
                    '타임라인 충돌 분석',
                    '계약 방어 무기 4종 전체',
                    '7일 내 차액 30,000원으로 3건 패스 업그레이드',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#64748B] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/inspect/new?plan=single"
                className="w-full inline-flex items-center justify-center rounded-lg border border-[#0F172A] bg-white px-5 py-3.5 text-sm font-bold text-[#0F172A] hover:bg-[#F6F7F9] transition-colors"
              >
                1채만 급하게 확인 (29,000원 · 요약 무료)
              </Link>
            </div>

            {/* 우측 카드: PACK3_59K (주력 강조: 2px #0F172A 보더 + 순백) */}
            <div className="rounded-xl border-2 border-[#0F172A] bg-white p-6 sm:p-7 shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#0F172A] font-mono-num">
                    2채 이상 비교 시 1,000원 차이 · 건당 19,667원
                  </p>
                  <h3 className="text-xl font-bold text-[#0F172A]">
                    임장 후보 3건 60일 패스
                  </h3>
                  <p className="pt-1 font-mono-num">
                    <span className="text-sm text-[#94A3B8] line-through mr-2">99,000원</span>
                    <span className="text-3xl font-extrabold text-[#0F172A]">59,000원</span>
                    <span className="ml-2 text-xs font-semibold text-[#64748B]">
                      40% 오픈 특가 · 60일 보관
                    </span>
                  </p>
                </div>

                {/* 내부 시나리오 콜아웃 (모노크롬 #F6F7F9) */}
                <div className="rounded-lg border-l-2 border-l-[#0F172A] bg-[#F6F7F9] px-4 py-3 text-xs sm:text-[13px] text-[#334155] leading-relaxed space-y-1">
                  <p className="font-bold text-[#0F172A]">
                    1채만 볼 생각이어도 3건 패스가 유리한 이유
                  </p>
                  <p>
                    첫 번째 후보에서 <strong className="text-[#DC2626]">RED(현금청산 위험)</strong>가 뜨면 어차피 다음 후보 2곳을 또 검사해야 합니다. 단건 2번이면{' '}
                    <strong className="font-mono-num text-[#0F172A]">58,000원</strong> — 단{' '}
                    <strong className="font-mono-num text-[#0F172A]">1,000원</strong>만 더하면 3건 검사 + 나란히 비교표 + 60일 보관까지 모두 열립니다.
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-[#0F172A] font-medium">
                  {[
                    '정밀 X-ray + 방어 무기 4종 × 3건',
                    '후보 물건 나란히 비교표 (/compare)',
                    '60일 이내 자유 사용',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#0F172A] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/inspect/new?plan=pack3"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-5 py-3.5 text-sm font-bold text-white hover:bg-slate-800 transition-colors"
              >
                후보 3채 비교 + 방어 키트 (59,000원 · 추천)
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* 하단 3열 모노크롬 타이포 리스크 리버설 스트립 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#E5E7EB] pt-7">
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-[#0F172A] font-mono-num">
                24시간 100% 환불
              </p>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                오파싱 발생 시 전액 환불 + 무료 재검사
              </p>
            </div>
            <div className="space-y-1 md:border-l md:border-[#E5E7EB] md:pl-6">
              <p className="text-sm font-extrabold text-[#0F172A] font-mono-num">
                7일 내 차액 업그레이드
              </p>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                단건 결제 후 30,000원만 추가해 3건 패스 전환
              </p>
            </div>
            <div className="space-y-1 md:border-l md:border-[#E5E7EB] md:pl-6">
              <p className="text-sm font-extrabold text-[#0F172A] font-mono-num">
                다음 후보 50% 할인
              </p>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                RED 적발로 계약 포기 시 재검사 쿠폰 지급
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 06. 서울시보 검수 구역 — 풀-블리드 #F6F7F9 */}
      <section className="bg-[#F6F7F9] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
                06 · 서울시보 검수 구역
              </p>
              <h2 className="text-[24px] sm:text-[32px] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.25]">
                서울 25개구 전수 조회 지원 · 주요 핵심 정비구역 고시문 집중 검수 완료
              </h2>
            </div>
            <Link
              href="/zones"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A] underline underline-offset-4 hover:text-[#475569] shrink-0"
            >
              검수 구역 디렉토리 보기
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {featuredZones.map((zone) => (
              <Link
                key={zone.slug}
                href={`/zones/${zone.slug}`}
                className="group rounded-lg border border-[#E5E7EB] bg-white p-4 hover:border-[#0F172A] transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#64748B]">
                  <span>
                    {zone.gu_name} {zone.dong_name}
                  </span>
                  <span className="font-semibold text-[#475569]">고시문 검수완료</span>
                </div>
                <p className="text-sm font-bold text-[#0F172A] group-hover:underline line-clamp-1">
                  {zone.zone_name}
                </p>
                <p className="text-xs text-[#475569] font-mono-num">
                  권리산정기준일{' '}
                  <strong className="text-[#0F172A]">
                    {formatCutoffDate(zone.rights_cutoff_date)}
                  </strong>
                </p>
              </Link>
            ))}
          </div>

          <p className="text-xs text-[#64748B]">
            목록에 없는 서울 구역도 상단 무료 조회창에 주소를 입력하면{' '}
            <strong className="text-[#0F172A]">건축HUB · 공공 API</strong>로 즉시 대조됩니다.
          </p>
        </div>
      </section>

      {/* FAQ — 풀-블리드 #FFFFFF (다크 마감 CTA #0B1120 · 푸터 #F6F7F9와 완벽 교차) */}
      <section className="bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <LandingFaqSection />
        </div>
      </section>

      {/* Final Loss-Aversion CTA (#0B1120) · 모바일 스티키 바 */}
      <FinalCtaAndStickyBar />
    </div>
  );
}
