import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Check,
  Gift,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import HeroSplitSection from '@/components/home/HeroSplitSection';
import {
  ContrastTableSection,
  FinalCtaAndStickyBar,
  LandingFaqSection,
  WeaponDemoAndRulesSection,
} from '@/components/home/LandingInteractiveSections';
import MultiOwnerStoryCard from '@/components/MultiOwnerStoryCard';
import { formatCutoffDate, getVerifiedZones } from '@/lib/seo/zones';

export const revalidate = 3600;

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
      '지목 \'도(도로)\' 사도 지분 혼입 + 토지거래허가구역 요건 충돌 포착. 계약 전 구청 확인 필수.',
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
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-20 sm:py-8 space-y-10 sm:space-y-14">
      {/* Section 1. Hero (Above the Fold) — 3초 후킹 · 무료 1차 조회 · 즉시 증거 */}
      <HeroSplitSection />

      {/* Section 2. 인지부조화 & 역설적 신뢰 — 2단계 안전 프로토콜 OS */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-2 max-w-3xl mx-auto">
          <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-extrabold text-[#1D4ED8]">
            2단계 안전 프로토콜 OS
          </span>
          <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-snug">
            재개발에서는 &lsquo;집&rsquo;이 멀쩡해도
            <br className="sm:hidden" /> &lsquo;집주인&rsquo; 때문에 새 아파트를 못 받습니다
          </h2>
        </div>

        {/* 역설적 신뢰 고백 콜아웃 박스 (좌측 4px 네이비 보더) */}
        <div className="rounded-xl border border-slate-200 border-l-4 border-l-[#0B1220] bg-slate-50 px-5 py-4 text-xs sm:text-sm text-slate-800 leading-relaxed">
          <p>
            <strong>솔직히 말씀드립니다.</strong> 세상에 전산만으로 &ldquo;100% 입주권 확정&rdquo;을 장담할 수 있는 프로그램은 없습니다. 등기부등본에는 집주인이 같은 구역에 숨겨둔 다른 빌라가 나오지 않기 때문입니다. 그래서 <strong>《물딱지검사기》</strong>는 무책임한 &lsquo;안전&rsquo; 도장을 폐기하고, 집을 뚫어보는 <strong>1단계 X-ray</strong>와 집주인의 거짓말을 막는 <strong>2단계 계약 현장 무기</strong>를 하나로 묶었습니다.
          </p>
        </div>

        {/* 2단 연결 카드 (데스크톱 좌→우 화살표, 모바일 상→하 화살표) */}
        <div className="flex flex-col md:flex-row items-stretch gap-3 sm:gap-4">
          <div className="flex-1 rounded-2xl border border-blue-200 bg-blue-50/50 p-5 space-y-2">
            <span className="inline-flex rounded-md bg-[#1D4ED8] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
              1단계 · 1분 자동 판독
            </span>
            <h3 className="text-base font-extrabold text-slate-900">
              집의 17대 법령·공부 함정 X-ray
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              서울시보 권리산정기준일·건축물대장·등기부 취소선까지 17대 룰로 교차 대조합니다. 전부 통과해도 과신을 막기 위해 <strong>&lsquo;1단계 미검출&rsquo;</strong>로 표기합니다.
            </p>
          </div>

          <div className="flex items-center justify-center shrink-0 text-slate-400">
            <ArrowRight className="hidden md:block h-6 w-6 text-[#1D4ED8]" />
            <ArrowDown className="md:hidden h-5 w-5 text-[#1D4ED8]" />
          </div>

          <div className="flex-1 rounded-2xl border border-slate-800 bg-[#0B1220] text-slate-100 p-5 space-y-2">
            <span className="inline-flex rounded-md bg-sky-500/20 border border-sky-400/30 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-300">
              2단계 · 계약 현장 방어
            </span>
            <h3 className="text-base font-extrabold text-white">
              집주인 숨은 다물권 차단 무기 4종
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              중개사 발송용 재산세 요청 카톡 3톤 · 거부 멘트 거짓말 탐지기 · 도정법 제122조 매도인 확인서 &amp; 계약서 복붙 특약 · 구청 30초 전화 대본을 즉시 제공합니다.
            </p>
          </div>
        </div>

        {/* 초보자 5초 이해 아코디언 */}
        <MultiOwnerStoryCard defaultOpen={false} compact />
      </section>

      {/* Section 3. 실제 적발 증거(Before/After) & 경쟁 비교 매트릭스 */}
      <section className="space-y-6">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">
                실제 적발 증거 · Before / After
              </span>
              <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900">
                등기부만 대충 보고 계약했다가 걸리는 대표 함정 3가지
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              개인정보·특정 지번 비식별화 처리됨
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {BEFORE_AFTER_CASES.map((item) => {
              const isRed = item.tone === 'red';
              return (
                <article
                  key={item.code}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs flex flex-col"
                >
                  {/* 상단 회색 영역: 현장에서 듣는 말 */}
                  <div className="bg-slate-100/90 px-4 py-4 space-y-2 border-b border-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500">
                        현장에서 듣는 말
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {item.region}
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-slate-800 leading-snug">
                      {item.fieldQuote}
                    </p>
                  </div>

                  {/* 하단 레드/오렌지 강조 영역: 1분 X-ray 적발 결과 */}
                  <div
                    className={`flex-1 px-4 py-4 space-y-2 ${
                      isRed ? 'bg-red-50/70' : 'bg-orange-50/70'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold font-mono-num ${
                        isRed
                          ? 'border-red-200 bg-white text-[#DC2626]'
                          : 'border-orange-200 bg-white text-[#EA580C]'
                      }`}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      1분 X-ray 적발 · {item.code}
                    </span>
                    <p
                      className={`text-xs sm:text-sm font-bold leading-relaxed ${
                        isRed ? 'text-red-950' : 'text-orange-950'
                      }`}
                    >
                      {item.xrayFinding}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* 하단 3열 경쟁 비교 매트릭스 */}
        <ContrastTableSection />
      </section>

      {/* Section 4. 결제 즉시 받는 4대 방어 무기 (인터랙티브 데모) & 17대 룰셋 통합 */}
      <WeaponDemoAndRulesSection />

      {/* Section 5. 가격 앵커링 & 3건 패스 유도 요금제 + 3중 리스크 리버설 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-2 max-w-3xl mx-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
            투명한 오픈 특가 요금제
          </span>
          <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-snug">
            3억을 지키는 비용, 치킨 한 마리 값이면 충분합니다
          </h2>
        </div>

        {/* 최상단 가격 비교 앵커 스트립 */}
        <div className="rounded-xl border border-slate-800 bg-[#0B1220] px-4 py-3.5 text-center text-xs sm:text-sm text-slate-200 font-mono-num">
          <span className="text-slate-400">가계약금 3,000만 원 · 변호사 사전 검증 50~200만 원</span>
          <span className="mx-2 text-sky-400 font-bold">→</span>
          <strong className="text-white">
            내 전 재산 지키는 1분 방어 비용 <span className="text-sky-300">29,000원</span> (매수가의 0.007%)
          </strong>
        </div>

        {/* 2단 요금제 카드 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {/* 좌측 카드: SINGLE_29K */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                  41% 오픈 특가 · 1건
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  단건 정밀 X-ray 리포트
                </h3>
                <p className="pt-1 font-mono-num">
                  <span className="text-sm text-slate-400 line-through mr-2">49,000원</span>
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    29,000원
                  </span>
                </p>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                {[
                  '17대 법령 X-ray 판정표',
                  '타임라인 충돌 분석',
                  '계약 방어 무기 4종 전체',
                  '7일 내 차액 30,000원으로 3건 패스 업그레이드',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/inspect/new"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-900 bg-white px-4 py-3 text-sm font-extrabold text-slate-900 hover:bg-slate-900 hover:text-white transition-colors"
            >
              단건 29,000원으로 지금 1채 정밀 검사
            </Link>
          </div>

          {/* 우측 카드: PACK3_59K (주력 히어로 강조) */}
          <div className="rounded-2xl border-2 border-[#1D4ED8] bg-blue-50/40 p-5 sm:p-6 shadow-md flex flex-col justify-between space-y-5 relative">
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex rounded-full bg-[#1D4ED8] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                    가장 많이 선택
                  </span>
                  <span className="inline-flex rounded-full bg-white border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8] font-mono-num">
                    주력 추천 · 건당 19,667원
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  임장 후보 3건 60일 패스
                </h3>
                <p className="pt-1 font-mono-num">
                  <span className="text-sm text-slate-400 line-through mr-2">99,000원</span>
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#1D4ED8]">
                    59,000원
                  </span>
                  <span className="ml-2 text-xs font-bold text-slate-600">
                    40% 오픈 특가 · 60일 보관
                  </span>
                </p>
              </div>

              {/* 내부 시나리오 콜아웃 박스 */}
              <div className="rounded-xl border border-blue-200 bg-white p-3.5 text-xs text-slate-800 leading-relaxed space-y-1">
                <p className="font-extrabold text-[#1D4ED8]">
                  1채만 볼 생각이어도 3건 패스가 유리한 이유
                </p>
                <p>
                  첫 번째 후보에서 <strong>RED(현금청산 위험)</strong>가 뜨면 어차피 다음 후보 2곳을 또 검사해야 합니다. 단건 2번이면 <strong>58,000원</strong> — 단 <strong>1,000원</strong>만 더하면 3건 검사 + 나란히 비교표 + 60일 보관까지 모두 열립니다.
                </p>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm text-slate-800 font-medium">
                {[
                  '정밀 X-ray + 방어 무기 4종 × 3건',
                  '후보 물건 나란히 비교표 (/compare)',
                  '60일 이내 자유 사용',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/inspect/new"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-3.5 text-sm font-extrabold text-white hover:bg-[#1E40AF] transition-colors shadow-sm"
            >
              59,000원 3건 패스로 안전하게 비교하기
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* 하단 3중 리스크 리버설 보증 바 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 flex items-start gap-2.5 text-xs text-emerald-950">
            <ShieldCheck className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
            <p className="font-bold leading-snug">
              오파싱 시 24시간 내 100% 전액 환불 + 무료 재검사 보장
            </p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 flex items-start gap-2.5 text-xs text-slate-900">
            <RefreshCw className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
            <p className="font-bold leading-snug">
              단건 결제 후 7일 내 차액 30,000원만 내고 3건 패스 업그레이드
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
            <Gift className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="font-bold leading-snug">
              RED 적발로 계약 포기 시 다음 후보 물건 50% 할인 쿠폰 지급
            </p>
          </div>
        </div>
      </section>

      {/* Section 6. 의심 최종 제거 (구역 디렉토리 리프레이밍 + 5대 FAQ) */}
      <section className="space-y-6">
        {/* 구역 디렉토리 리프레이밍 (숫자 '12곳' 비노출) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                서울시보 검수 구역 디렉토리
              </span>
              <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
                서울 25개구 전수 조회 지원 · 주요 핵심 정비구역 고시문 집중 검수 완료
              </h2>
            </div>
            <Link
              href="/zones"
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1D4ED8] hover:underline shrink-0"
            >
              검수 구역 디렉토리 보기
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {featuredZones.map((zone) => (
              <Link
                key={zone.slug}
                href={`/zones/${zone.slug}`}
                className="group rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 hover:border-[#1D4ED8] hover:bg-white transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    {zone.gu_name} {zone.dong_name}
                  </span>
                  <span className="text-[#059669] font-bold">고시문 검수완료</span>
                </div>
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#1D4ED8] line-clamp-1">
                  {zone.zone_name}
                </p>
                <p className="text-[11px] text-slate-600 font-mono-num">
                  기준일:{' '}
                  <strong className="text-slate-900">
                    {formatCutoffDate(zone.rights_cutoff_date)}
                  </strong>
                </p>
              </Link>
            ))}
          </div>

          <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            목록에 없는 서울 구역도 상단 무료 조회창에 주소를 입력하면 <strong>건축HUB · 공공 API</strong>로 즉시 대조됩니다.
          </p>
        </div>

        {/* 5대 핵심 의심 격파 FAQ 아코디언 */}
        <LandingFaqSection />
      </section>

      {/* Section 7. Final Loss-Aversion CTA · 모바일 스티키 바 */}
      <FinalCtaAndStickyBar />
    </div>
  );
}
