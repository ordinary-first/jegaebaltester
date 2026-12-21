'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';

export interface ZoneGridItem {
  slug: string;
  guName: string;
  dongName: string;
  zoneName: string;
  projectLawLabel: string;
  stageLabel: string;
  cutoffDateFormatted: string;
  isCutoffMissing: boolean;
}

interface ZonesFilterGridProps {
  zones: ZoneGridItem[];
}

export default function ZonesFilterGrid({ zones }: ZonesFilterGridProps) {
  const [selectedGu, setSelectedGu] = useState<string>('ALL');

  const guTabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const z of zones) {
      counts.set(z.guName, (counts.get(z.guName) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'ko'));
  }, [zones]);

  const filteredZones = useMemo(() => {
    if (selectedGu === 'ALL') return zones;
    return zones.filter((z) => z.guName === selectedGu);
  }, [zones, selectedGu]);

  return (
    <div className="space-y-6">
      {/* 상단 자치구 필터 탭 + 카운트 바 */}
      <div className="flex flex-col gap-3 border-b border-[#E5E7EB] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
            <MapPin className="h-4 w-4 text-[#0F172A]" />
            <span>서울특별시 고시 검수 구역 필터</span>
          </div>
          <span className="text-xs font-semibold text-[#64748B] font-mono-num">
            표시 중 {filteredZones.length}개 구역 / 자치구 {guTabs.length}곳
          </span>
        </div>

        <div
          role="tablist"
          aria-label="서울 자치구 필터"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedGu === 'ALL'}
            onClick={() => setSelectedGu('ALL')}
            className={`rounded-md border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer font-mono-num ${
              selectedGu === 'ALL'
                ? 'border-[#0F172A] bg-[#0F172A] text-white'
                : 'border-[#E5E7EB] bg-white text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A]'
            }`}
          >
            전체 ({zones.length})
          </button>

          {guTabs.map(([guName, count]) => {
            const active = selectedGu === guName;
            return (
              <button
                key={guName}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedGu(guName)}
                className={`rounded-md border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer font-mono-num ${
                  active
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-[#E5E7EB] bg-white text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A]'
                }`}
              >
                {guName} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* 데스크톱 3열 균일 그리드 (1440px 우측 50% 공백 완전 해소) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredZones.map((zone) => (
          <Link
            key={zone.slug}
            href={`/zones/${zone.slug}`}
            className="group rounded-lg border border-[#E5E7EB] bg-white p-5 hover:border-[#0F172A] transition-colors flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#0F172A]">
                  {zone.guName} · {zone.dongName}
                </span>
                <span className="rounded border border-[#E5E7EB] bg-[#F6F7F9] px-2 py-0.5 font-semibold text-[#334155]">
                  {zone.stageLabel}
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-[#64748B]">
                  {zone.projectLawLabel}
                </p>
                <h2 className="text-[15px] font-extrabold text-[#0F172A] leading-snug group-hover:underline underline-offset-4">
                  {zone.zoneName}
                </h2>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3 text-xs">
              <span className="text-[#475569] font-mono-num">
                기준일{' '}
                <strong
                  className={
                    zone.isCutoffMissing ? 'text-[#DC2626]' : 'text-[#0F172A]'
                  }
                >
                  {zone.cutoffDateFormatted}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
                상세 보기
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
