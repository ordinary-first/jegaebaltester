import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, MapPin, ShieldAlert } from 'lucide-react';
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

  const groupedByGu = new Map<string, typeof zones>();
  for (const zone of zones) {
    const list = groupedByGu.get(zone.gu_name) ?? [];
    list.push(zone);
    groupedByGu.set(zone.gu_name, list);
  }

  const guNames = Array.from(groupedByGu.keys()).sort((a, b) => a.localeCompare(b, 'ko'));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12 space-y-8">
      <header className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" />
          서울시보 고시 검수 완료(VERIFIED) 구역만 공개 · 총 {zones.length}개 구역
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          서울 주요 정비구역 권리산정기준일 · 토허제 디렉토리
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
          구역을 선택하면 해당 구역의 확정 권리산정기준일, 소급 적용 유형, 토지거래허가구역 만료일, 사업방식별 핵심 물딱지(현금청산) 위험 패턴 TOP 3와 지번 무료 조회를 바로 이용할 수 있습니다.
        </p>
      </header>

      <div className="space-y-8">
        {guNames.map((guName) => {
          const guZones = groupedByGu.get(guName) ?? [];
          return (
          <section key={guName} className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <MapPin className="h-4 w-4 text-slate-600" />
              서울특별시 {guName}
              <span className="text-xs font-medium text-slate-500">
                ({guZones.length}개 구역)
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {guZones.map((zone) => (
                <Link
                  key={zone.slug}
                  href={`/zones/${zone.slug}`}
                  className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-900 transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-slate-500">
                        {formatProjectLawLabel(zone.project_law)}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                        {formatStageLabel(zone.current_stage)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:underline">
                      {zone.zone_name}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                    <span className="text-slate-600 tabular-nums">
                      기준일:{' '}
                      <strong className="text-slate-900">
                        {formatCutoffDate(zone.rights_cutoff_date)}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                      상세 보기
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
          );
        })}
      </div>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 text-red-600" />
            찾으시는 구역이 목록에 없거나 경계선 필지인가요?
          </p>
          <p className="text-xs text-slate-600">
            메인 화면에서 서울 25개구 어느 지번이든 입력하시면 건축물대장·토지대장·공공 구역 정보를 무료로 바로 대조해 드립니다.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 shrink-0"
        >
          서울 지번 무료 조회하기
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  );
}
