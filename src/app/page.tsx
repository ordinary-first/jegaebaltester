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
import { formatCutoffDate, getVerifiedZones } from '@/lib/seo/zones';

export const revalidate = 3600;

export default async function HomePage() {
  const verifiedZones = await getVerifiedZones();
  const featuredZones = verifiedZones.slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-10 sm:space-y-12">
      {/* 0. 데스크톱 2컬럼 스플릿 히어로 + 모바일 컴팩트 첫 화면 */}
      <HeroSplitSection />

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
