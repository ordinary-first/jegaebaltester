import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import HeroSplitSection from '@/components/home/HeroSplitSection';
import {
  ContrastAndRulesSection,
  WeaponPreviewSection,
} from '@/components/home/LandingInteractiveSections';
import XrayTimelinePreview from '@/components/xray/XrayTimelinePreview';
import RegistryStrikethroughMock from '@/components/xray/RegistryStrikethroughMock';
import MultiOwnerStoryCard from '@/components/MultiOwnerStoryCard';
import { formatCutoffDate, getVerifiedZones } from '@/lib/seo/zones';

export const revalidate = 3600;

export default async function HomePage() {
  const verifiedZones = await getVerifiedZones();
  const featuredZones = verifiedZones.slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-10 sm:space-y-12">
      {/* 0. 데스크톱 2컬럼 스플릿 히어로 + 모바일 컴팩트 첫 화면 */}
      <HeroSplitSection />

      {/* 0.5. v2.1 2단계 안전 프로토콜 OS & 초보자 4문장 공식 설명 (전문 용어 0%) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs space-y-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-extrabold text-[#1D4ED8]">
            2단계 안전 프로토콜 OS (집 X-ray + 집주인 방어 키트)
          </span>
          <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug">
            재개발에서는 &lsquo;집&rsquo;이 멀쩡해도 &lsquo;집주인&rsquo; 때문에 새 아파트를 못 받을 수 있습니다
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed max-w-4xl">
            법적으로 집주인(배우자·가족 포함)이 같은 구역에 집을 여러 채 갖고 있어도 새 아파트 입주권은 딱 1개만 나오기 때문입니다. 재개발 조합이 생긴 뒤 이런 집주인에게 집 1채를 덜컥 사면, 나는 단독으로 새 아파트를 받지 못하고 집주인과 1채를 나눠 갖거나(합산 분양) 감정가 현금만 받고 밀려나게 됩니다.
            <br className="hidden sm:inline" /> 문제는 개인정보보호법상 집주인이 다른 집을 더 갖고 있는지는 구청 공무원 외에 대한민국 어떤 앱도, 중개사도 조회할 수 없다는 점입니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-1.5">
            <span className="inline-flex rounded-md bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-extrabold text-white">
              1단계 · 100% 자동 판독
            </span>
            <h3 className="text-sm font-extrabold text-slate-900">
              서류로 확인되는 &lsquo;집(물건)의 17대 함정&rsquo; 1분 X-ray
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              서울시보 권리산정기준일, 2003년 다세대 전환, 근생빌라, 사도 토허제, 등기부 취소선까지 23대 경계값 룰셋으로 자동 대조합니다.
            </p>
          </div>
          <div className="rounded-xl border border-slate-300 bg-[#0B1220] text-slate-100 p-4 space-y-1.5">
            <span className="inline-flex rounded-md bg-sky-500/20 border border-sky-400/30 px-2 py-0.5 text-[10px] font-extrabold text-sky-300">
              2단계 · 계약 현장 거짓말 탐지기 키트
            </span>
            <h3 className="text-sm font-extrabold text-white">
              전산에 안 나오는 &lsquo;집주인의 숨은 집&rsquo; 차단 무기 4종
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              중개사 카톡 요청문 3종(순한맛·표준·단호한맛), 상대방 거부 반응 거짓말 탐지기, 자동 주입 안전 특약·집주인 확인서(도정법 제122조) PDF, 구청·조합 30초 전화 대본까지 한 번에 드립니다.
            </p>
          </div>
        </div>

        <MultiOwnerStoryCard defaultOpen={false} compact />
      </section>

      {/* 1. 실제 적발 패턴 X-ray 3선 (각 카드 상단에 미니 시각화 증거 삽입) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">
              실제 적발 패턴 X-ray 3선
            </span>
            <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
              외관과 구두 설명만 보고 넘길 뻔한 대표 위험 신호
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">
            개인정보·특정 지번 비식별화 처리됨
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 사례 1: 영등포 2004 전환 다세대 */}
          <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between space-y-3">
            <div className="space-y-3">
              <XrayTimelinePreview
                cutoffDate="2003-12-30"
                cutoffLabel="서울 조례 부칙 기준"
                eventDate="2004-06-15"
                eventLabel="다가구→다세대 전환"
                deltaBadge="부칙 경과 · R02 RED"
                lawChip="서울시 도시정비조례 부칙"
                theme="light"
                compact
              />
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    영등포구 ○○동 · 신통기획 후보지
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
                    <AlertTriangle className="h-3 w-3" /> R02 RED
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                  &ldquo;위반 없음&rdquo; 뒤에 숨은 2004년 다가구→다세대 전환
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  표제부만으로는 구분되지 않으나 변동사항과 등기부 교차 대조로 2003.12.30 부칙 경과 위험 신호를 검출합니다.
                </p>
              </div>
            </div>
          </article>

          {/* 사례 2: 동작 사도 토허제 */}
          <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between space-y-3">
            <div className="space-y-3">
              <XrayTimelinePreview
                cutoffDate="2022-01-28"
                cutoffLabel="모아타운 권리산정"
                eventDate="2025-03-11"
                eventLabel="사도(도로) 지분 분할"
                deltaBadge="지목: 도 · R04 RED"
                lawChip="서울 전역 사도 토허제"
                theme="light"
                compact
              />
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    동작구 ○○동 · 모아타운 관리지역
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
                    <AlertTriangle className="h-3 w-3" /> R04 RED
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                  지목 &ldquo;도(도로)&rdquo; 사도 지분 포함 토허제 함정
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  브이월드 토지대장 지목 조회에서 사도(&lsquo;도&rsquo;) 필지 분할 이력을 포착해 현금청산·허가 위험을 경고합니다.
                </p>
              </div>
            </div>
          </article>

          {/* 사례 3: 금천 말소 취소선 임차권 */}
          <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between space-y-3">
            <div className="space-y-3">
              <RegistryStrikethroughMock theme="light" compact />
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    금천구 ○○동 · 초기 재개발 구역
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#EA580C]">
                    <AlertTriangle className="h-3 w-3" /> R13 ORANGE
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                  말소 취소선 속 과거 임차권등기명령 + 유효 권리 분리
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  빨간 취소선이 그어진 말소 이력과 유효 권리를 Vision으로 정확히 분리해 잔금 동시말소 방어 특약을 제공합니다.
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 2. 3자 대립 비교 + 대표 4대 함정 & 17대 전체 보기 아코디언 */}
      <ContrastAndRulesSection />

      {/* 3. 결제 시 확보하는 4가지 실전 무기 프리뷰 */}
      <WeaponPreviewSection />

      {/* 4. 투명 요금제 & 오파싱 100% 환불 보장 요약 + 서울 검수 구역(/zones) 바로가기 */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 투명 요금제 & 오파싱 100% 환불 요약 */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
              투명한 오픈 특가 요금제
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              1차 지번 조회·위험 건수 요약은 무료, 상세 리포트만 선택 결제
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <span className="inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                41% 오픈 특가 · 단건
              </span>
              <p className="text-sm font-extrabold text-slate-900">단건 정밀 X-ray 리포트</p>
              <p className="text-lg font-extrabold text-slate-900 font-mono-num">
                <span className="text-xs font-normal text-slate-400 line-through mr-1.5">
                  49,000원
                </span>
                29,000원
              </p>
              <p className="text-[11px] text-slate-600">
                1개 물건 17대 정밀 판정 + 방어 특약 + 구청 전화 대본 (VAT 포함)
              </p>
            </div>

            <div className="rounded-xl border-2 border-[#1D4ED8] bg-blue-50/40 p-4 space-y-1.5">
              <span className="inline-flex rounded-full bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-bold text-white">
                추천 · 건당 19,667원
              </span>
              <p className="text-sm font-extrabold text-slate-900">임장 후보 3건 60일 패스</p>
              <p className="text-lg font-extrabold text-[#1D4ED8] font-mono-num">
                <span className="text-xs font-normal text-slate-400 line-through mr-1.5">
                  99,000원
                </span>
                59,000원
              </p>
              <p className="text-[11px] text-slate-700">
                60일 내 3건 정밀 X-ray + 3건 나란히 리스크·분담금 비교표
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <ShieldCheck className="h-4 w-4 text-[#059669] shrink-0" />
              오파싱 발생 시 24시간 내 100% 환불 + 무료 재검사 보장
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-800 font-semibold">
              <RefreshCw className="h-3 w-3" /> 7일 내 차액 3만 원 업그레이드
            </span>
          </div>
        </div>

        {/* 서울 검수 구역(/zones) 바로가기 */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                서울시보 검수 구역 디렉토리
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                서울 주요 정비구역 기준일 바로 확인
              </h2>
            </div>
            <Link
              href="/zones"
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1D4ED8] hover:underline"
            >
              전체 보기 ({verifiedZones.length}곳)
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {featuredZones.map((zone) => (
              <Link
                key={zone.slug}
                href={`/zones/${zone.slug}`}
                className="group rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-[#1D4ED8] hover:bg-white transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    {zone.gu_name} {zone.dong_name}
                  </span>
                  <span className="text-[#059669] font-bold">검수완료</span>
                </div>
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#1D4ED8] line-clamp-1">
                  {zone.zone_name}
                </p>
                <p className="text-[11px] text-slate-600 font-mono-num">
                  기준일: <strong className="text-slate-900">{formatCutoffDate(zone.rights_cutoff_date)}</strong>
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
