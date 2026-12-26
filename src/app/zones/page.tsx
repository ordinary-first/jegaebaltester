import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import AddressSearchForm from '@/components/AddressSearchForm';
import ZonesFilterGrid, { type ZoneGridItem } from '@/components/zones/ZonesFilterGrid';
import {
  formatCutoffDate,
  formatProjectLawLabel,
  formatStageLabel,
  getVerifiedZones,
  SITE_BASE_URL,
} from '@/lib/seo/zones';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: '서울 재개발·모아타운 권리산정기준일·토허제 구역별 확인 (2026 최신)',
  description:
    '서울시보 고시 검수를 완료한 서울 주요 신통기획·모아타운·도심공공주택복합사업 구역별 권리산정기준일, 토지거래허가구역, 물딱지(현금청산) 위험 패턴을 한눈에 확인하세요.',
  alternates: {
    canonical: `${SITE_BASE_URL}/zones`,
  },
};

export default async function ZonesIndexPage() {
  const zones = await getVerifiedZones();

  // 실제 DB/시드 구역 데이터에서 동적 계산 (하드코딩 금지)
  const totalZonesCount = zones.length;
  const confirmedCutoffCount = zones.filter((z) => Boolean(z.rights_cutoff_date)).length;
  const missingCutoffCount = zones.filter((z) => !z.rights_cutoff_date).length;

  const gridItems: ZoneGridItem[] = [...zones]
    .sort(
      (a, b) =>
        a.gu_name.localeCompare(b.gu_name, 'ko') ||
        a.zone_name.localeCompare(b.zone_name, 'ko')
    )
    .map((zone) => ({
      slug: zone.slug,
      guName: zone.gu_name,
      dongName: zone.dong_name,
      zoneName: zone.zone_name,
      projectLawLabel: formatProjectLawLabel(zone.project_law),
      stageLabel: formatStageLabel(zone.current_stage, zone.zone_name),
      cutoffDateFormatted: formatCutoffDate(zone.rights_cutoff_date),
      isCutoffMissing: !zone.rights_cutoff_date,
    }));

  return (
    <div className="w-full">
      {/* 상단 순백 헤더 (모눈 패턴 완전 제거) + 일체형 검색바 + 3열 미니 KPI 요약 바 */}
      <section className="w-full bg-white border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-6">
          <header className="space-y-2.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 text-xs font-medium text-[#64748B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F172A]" />
              서울시보 검수 디렉토리 · 매주 목요일 고시문 기준 확대
            </div>
            <h1 className="text-[26px] sm:text-[34px] font-extrabold tracking-[-0.03em] text-[#111827] leading-[1.25]">
              서울 주요 정비구역 권리산정기준일 · 토허제 디렉토리
            </h1>
            <p className="text-[14px] sm:text-[15px] text-[#475569] leading-[1.6]">
              목록에 없는 서울 25개구 어느 주소든 아래 조회창에서 10초 만에 무료 확인하실 수 있습니다. 구역을 선택하면 확정 권리산정기준일과 물딱지 위험 패턴이 표시됩니다.
            </p>
          </header>

          <div className="max-w-3xl">
            <AddressSearchForm hideSamples />
          </div>

          {/* 3열 미니 KPI 요약 바 (실제 등록 구역 데이터 동적 바인딩) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
            <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#64748B]">등록 서울 정비구역</span>
              <span className="text-lg font-extrabold text-[#111827] font-mono-num">
                {totalZonesCount}곳
              </span>
            </div>
            <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0F172A]" />
                기준일 확정 구역
              </span>
              <span className="text-lg font-extrabold text-[#111827] font-mono-num">
                {confirmedCutoffCount}곳
              </span>
            </div>
            <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                미지정·소급 확인 필요 구역
              </span>
              <span
                className={`text-lg font-extrabold font-mono-num ${
                  missingCutoffCount > 0 ? 'text-[#DC2626]' : 'text-[#111827]'
                }`}
              >
                {missingCutoffCount}곳
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 하단 쿨 그레이(#F8FAFC) 섹션: 가로 스크롤 Pill 필터 + 3열 화이트 카드 */}
      <section className="w-full bg-[#F8FAFC]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-6">
          <ZonesFilterGrid zones={gridItems} />

          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#111827] flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#DC2626] shrink-0" />
                찾으시는 구역이 목록에 없거나 경계선 필지인가요?
              </p>
              <p className="text-[13px] text-[#64748B] leading-relaxed">
                서울 25개구 어느 지번이든 입력하시면 건축물대장·토지대장·공공 구역 정보를 무료로 바로 대조해 드립니다.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors shrink-0"
            >
              서울 지번 무료 조회하기
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
