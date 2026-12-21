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
      stageLabel: formatStageLabel(zone.current_stage),
      cutoffDateFormatted: formatCutoffDate(zone.rights_cutoff_date),
      isCutoffMissing: !zone.rights_cutoff_date,
    }));

  return (
    <div className="w-full">
      {/* 상단 순백(#FFFFFF) 헤더 + 메인과 동일한 통합 커맨드 조회 바 */}
      <section className="w-full bg-white bg-cadastre-grid border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-12 space-y-6">
          <header className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-wider text-[#64748B] font-mono-num uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F172A]" />
              SEOUL GAZETTE VERIFIED DIRECTORY · 매주 목요일 서울시보 고시 검수 확대
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
              서울 주요 정비구역 권리산정기준일 · 토허제 디렉토리
            </h1>
            <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
              목록에 없는 서울 25개구 어느 주소든 바로 아래 조회창에서 10초 만에 무료 확인하실 수 있습니다. 구역을 선택하면 확정 권리산정기준일·토허제·물딱지 위험 패턴 TOP 3가 표시됩니다.
            </p>
          </header>

          <div className="max-w-3xl">
            <AddressSearchForm hideSamples />
          </div>
        </div>
      </section>

      {/* 하단 쿨 그레이(#F6F7F9) 섹션: 자치구 필터 탭 + 데스크톱 3열 균일 그리드 */}
      <section className="w-full bg-[#F6F7F9]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-12 space-y-8">
          <ZonesFilterGrid zones={gridItems} />

          <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#DC2626] shrink-0" />
                찾으시는 구역이 목록에 없거나 경계선 필지인가요?
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                서울 25개구 어느 지번이든 입력하시면 건축물대장·토지대장·공공 구역 정보를 무료로 바로 대조해 드립니다.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 transition-colors shrink-0"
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
