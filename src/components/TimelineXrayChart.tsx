'use client';

import type { RuleInput } from '@/lib/rules/types';
import { SEOUL_ORDINANCE_DATES } from '@/lib/rules/constants';

interface TimelineMarker {
  id: string;
  date: string;
  label: string;
  subLabel: string;
  tone: 'neutral' | 'cutoff' | 'danger' | 'building' | 'owner';
}

export default function TimelineXrayChart({ input }: { input: RuleInput }) {
  const markers: TimelineMarker[] = [
    {
      id: 'unlicensed',
      date: SEOUL_ORDINANCE_DATES.UNLICENSED_CUTOFF,
      label: '무허가 부칙',
      subLabel: '서울시 특정무허가 기준일',
      tone: 'neutral',
    },
    {
      id: 'conversion',
      date: SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT,
      label: '전환·과소필지 부칙',
      subLabel: '다가구→다세대 / 90㎡ 기준',
      tone: 'neutral',
    },
  ];

  const cutoff = input.rightsCutoffDate;
  const checkConflict = (d?: string | null) => Boolean(d && cutoff && d >= cutoff);

  const isBuildConflict =
    checkConflict(input.permitDate) ||
    checkConflict(input.constructionStartDate) ||
    checkConflict(input.approvalDate) ||
    checkConflict(input.preservationRegDate);

  if (input.constructionStartDate) {
    const conflict = checkConflict(input.constructionStartDate);
    markers.push({
      id: 'start',
      date: input.constructionStartDate,
      label: '건물 착공일',
      subLabel: conflict ? '권리산정기준일 충돌 주의' : '기준일 이전 착공',
      tone: conflict ? 'danger' : 'building',
    });
  }

  if (input.approvalDate && input.approvalDate !== input.constructionStartDate) {
    const conflict = checkConflict(input.approvalDate);
    markers.push({
      id: 'approval',
      date: input.approvalDate,
      label: '사용승인일',
      subLabel: conflict ? '기준일 이후 준공(소송 주의)' : '기준일 이전 승인',
      tone: conflict ? 'danger' : 'building',
    });
  }

  if (
    input.preservationRegDate &&
    input.preservationRegDate !== input.approvalDate &&
    input.preservationRegDate !== input.constructionStartDate
  ) {
    const conflict = checkConflict(input.preservationRegDate);
    markers.push({
      id: 'preservation',
      date: input.preservationRegDate,
      label: '소유권보존등기일',
      subLabel: conflict ? '기준일 이후 보존등기 충돌' : '기준일 이전 보존등기',
      tone: conflict ? 'danger' : 'building',
    });
  }

  if (input.hasMultiToVillaConversion && input.conversionDate) {
    const convConflict =
      input.conversionDate > SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT;
    markers.push({
      id: 'conv-event',
      date: input.conversionDate,
      label: '다세대 전환일',
      subLabel: convConflict ? '2003.12.30 부칙 초과' : '2003 부칙 이전 전환',
      tone: convConflict ? 'danger' : 'building',
    });
  }

  if (input.rightsCutoffDate) {
    markers.push({
      id: 'cutoff',
      date: input.rightsCutoffDate,
      label: '권리산정기준일',
      subLabel: '구역 고시 기준선',
      tone: 'cutoff',
    });
  }

  if (input.currentOwnerAcquiredDate) {
    markers.push({
      id: 'owner',
      date: input.currentOwnerAcquiredDate,
      label: '현 소유자 취득일',
      subLabel: '등기부 갑구 접수일',
      tone: 'owner',
    });
  }

  markers.sort((a, b) => a.date.localeCompare(b.date));

  const toneStyle: Record<TimelineMarker['tone'], { dot: string; badge: string }> = {
    neutral: { dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
    cutoff: { dot: 'bg-orange-600 ring-4 ring-orange-100', badge: 'bg-orange-50 text-orange-800 border-orange-300' },
    danger: { dot: 'bg-red-600 ring-4 ring-red-100', badge: 'bg-red-50 text-red-700 border-red-300' },
    building: { dot: 'bg-emerald-600', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    owner: { dot: 'bg-slate-900', badge: 'bg-slate-900 text-white border-slate-900' },
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 print-break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            타임라인 충돌 X-ray (법령 부칙 vs 물건 기준일)
          </h2>
          <p className="text-xs text-slate-500">
            시간순으로 배열된 핵심 날짜 마커를 대조해 권리산정기준일·부칙 위반 충돌 여부를 한눈에 확인합니다.
          </p>
        </div>
        {isBuildConflict && (
          <span className="inline-flex items-center rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
            기준일 충돌 감지
          </span>
        )}
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="relative min-w-[540px] pt-6 pb-2">
          {/* 연결선 */}
          <div
            className={`absolute left-4 right-4 top-[31px] h-1 rounded-full ${
              isBuildConflict
                ? 'bg-gradient-to-r from-slate-200 via-orange-300 to-red-500'
                : 'bg-slate-200'
            }`}
          />

          <div
            className="relative grid gap-3"
            style={{ gridTemplateColumns: `repeat(${markers.length}, minmax(0, 1fr))` }}
          >
            {markers.map((m) => {
              const style = toneStyle[m.tone];
              return (
                <div key={m.id} className="flex flex-col items-center text-center">
                  <span className={`h-4 w-4 rounded-full z-10 ${style.dot}`} />
                  <div
                    className={`mt-3 w-full rounded-lg border px-2 py-2 ${style.badge}`}
                  >
                    <p className="text-[11px] font-extrabold tabular-nums">{m.date}</p>
                    <p className="mt-0.5 text-xs font-bold">{m.label}</p>
                    <p className="mt-0.5 text-[10px] opacity-85 leading-tight">
                      {m.subLabel}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
