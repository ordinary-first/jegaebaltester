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
    const unique = new Set<string>();
    for (const z of zones) {
      unique.add(z.guName);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'ko'));
  }, [zones]);

  const filteredZones = useMemo(() => {
    if (selectedGu === 'ALL') return zones;
    return zones.filter((z) => z.guName === selectedGu);
  }, [zones, selectedGu]);

  return (
    <div className="space-y-5">
      {/* 단일 행 가로 스크롤 가능한 알약형(Pill) 자치구 필터 */}
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
            <MapPin className="h-3.5 w-3.5 text-[#475569]" />
            <span>서울특별시 고시 검수 구역 필터</span>
          </div>
          <span className="text-xs font-medium text-[#64748B]">
            매주 목요일 서울시보 고시 기준 확대 중
          </span>
        </div>

        <div
          role="tablist"
          aria-label="서울 자치구 필터"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedGu === 'ALL'}
            onClick={() => setSelectedGu('ALL')}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              selectedGu === 'ALL'
                ? 'border-[#0F172A] bg-[#0F172A] text-white'
                : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#111827]'
            }`}
          >
            전체
          </button>

          {guTabs.map((guName) => {
            const active = selectedGu === guName;
            return (
              <button
                key={guName}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedGu(guName)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#111827]'
                }`}
              >
                {guName}
              </button>
            );
          })}
        </div>
      </div>

      {/* 데스크톱 3열 균일 화이트 카드 (1px #E2E8F0 · 내부 1px #F1F5F9 실선) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredZones.map((zone) => (
          <Link
            key={zone.slug}
            href={`/zones/${zone.slug}`}
            className="group rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#94A3B8] transition-colors flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[11px] font-medium text-[#64748B]">
                    {zone.guName} {zone.dongName} · {zone.projectLawLabel}
                  </p>
                  <h2 className="text-[15px] font-bold text-[#111827] leading-snug group-hover:underline underline-offset-4">
                    {zone.zoneName}
                  </h2>
                </div>
                <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                  {zone.stageLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#64748B] font-mono-num">
                {zone.isCutoffMissing && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626] shrink-0" />
                )}
                <span>기준일</span>
                <strong
                  className={
                    zone.isCutoffMissing ? 'text-[#DC2626]' : 'text-[#111827]'
                  }
                >
                  {zone.cutoffDateFormatted}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#111827]">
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
