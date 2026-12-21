import Link from 'next/link';
import { ArrowDown, ArrowRight, Check } from 'lucide-react';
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
      {/* Section 1. Hero (순백 풀-블리드 지적도 그리드 캔버스) */}
      <HeroSplitSection />

      {/* Section 2. 인지부조화 & 역설적 신뢰 — 풀-블리드 #F6F7F9 표면 */}
      <section className="bg-[#F6F7F9] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-8">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#64748B]">
              01 / DUAL SHIELD PROTOCOL
            </p>
            <h2 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.25]">
              재개발에서는 &lsquo;집&rsquo;이 멀쩡해도
              <br />
              &lsquo;집주인&rsquo; 때문에 새 아파트를 못 받습니다
            </h2>
          </div>

          {/* 역설적 신뢰 고백 콜아웃 (좌측 4px 네이비 보더 · 순백 배경) */}
          <div className="rounded-lg border border-[#E5E7EB] border-l-4 border-l-[#0B1120] bg-white px-5 py-5 sm:px-7 sm:py-6 text-[15px] sm:text-[16px] text-[#334155] leading-[1.68]">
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
              <p className="text-xs font-semibold tracking-[0.06em] uppercase text-[#64748B] font-mono">
                STAGE 01 · 1분 자동 판독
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
              <p className="text-xs font-semibold tracking-[0.06em] uppercase text-slate-400 font-mono">
                STAGE 02 · 계약 현장 방어
              </p>
              <h3 className="text-lg font-bold text-white">
                집주인 숨은 다물권 차단 무기 4종
              </h3>
              <p className="text-sm text-slate-300 leading-[1.65]">
                중개사 발송용 재산세 요청 카톡 3톤 · 거부 멘트 거짓말 탐지기 · 도정법 제122조 매도인 확인서 &amp; 계약서 복붙 특약 · 구청 30초 전화 대본을 즉시 제공합니다.
              </p>
            </div>
          </div>

          {/* 초보자 5초 이해 미니멀 Q. 아코디언 */}
          <MultiOwnerStoryCard defaultOpen={false} compact />
        </div>
      </section>

      {/* Section 3. 실제 적발 증거(Before/After) & 경쟁 비교 매트릭스 — 풀-블리드 #FFFFFF */}
      <section className="bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-12">
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#64748B]">
                  02 / REAL DETECTION ARCHIVE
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
                    {/* 상단 #F6F7F9: 현장에서 듣는 말 */}
                    <div className="bg-[#F6F7F9] px-5 py-4 space-y-2 border-b border-[#E5E7EB]">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#64748B]">
                        <span>현장에서 듣는 말</span>
                        <span>{item.region}</span>
                      </div>
                      <p className="text-sm font-bold text-[#0F172A] leading-snug">
                        {item.fieldQuote}
                      </p>
                    </div>

                    {/* 하단 순백 + 좌측 시맨틱 라인: 1분 X-ray 적발 결과 (파스텔 채움 제거) */}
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

          {/* 하단 3열 경쟁 비교 매트릭스 */}
          <ContrastTableSection />
        </div>
      </section>

      {/* Section 4. 결제 즉시 받는 4대 방어 무기 (인터랙티브 데모) & 17대 룰셋 통합 — 풀-블리드 #F6F7F9 */}
      <section className="bg-[#F6F7F9] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <WeaponDemoAndRulesSection />
        </div>
      </section>

      {/* Section 5. 가격 앵커링 & 3건 패스 유도 요금제 + 모노크롬 3열 리스크 리버설 — 풀-블리드 #FFFFFF */}
      <section className="bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-8">
          <div className="text-center space-y-2 max-w-3xl mx-auto">
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#64748B]">
              04 / TRANSPARENT PRICING
            </p>
            <h2 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.25]">
              3억을 지키는 비용, 치킨 한 마리 값이면 충분합니다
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

          {/* P0-3 하단 3열 모노크롬 타이포 리스크 리버설 스트립 (파스텔·아이콘 전면 삭제) */}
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

      {/* Section 6. 서울 핵심 정비구역 & 5대 FAQ — 풀-블리드 #F6F7F9 */}
      <section className="bg-[#F6F7F9] border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-12">
          {/* 구역 디렉토리 리프레이밍 (숫자 비노출 · 3열 균일 그리드) */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#64748B]">
                  05 / SEOUL ZONES DIRECTORY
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
                    <span className="font-mono text-[#475569]">VERIFIED</span>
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

          {/* 5대 핵심 의심 격파 FAQ 아코디언 */}
          <LandingFaqSection />
        </div>
      </section>

      {/* Section 7. Final Loss-Aversion CTA · 모바일 스티키 바 */}
      <FinalCtaAndStickyBar />
    </div>
  );
}
