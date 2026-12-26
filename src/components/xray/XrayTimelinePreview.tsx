import { AlertTriangle, Scale } from 'lucide-react';

interface XrayTimelinePreviewProps {
  cutoffDate?: string;
  cutoffLabel?: string;
  eventDate?: string;
  eventLabel?: string;
  deltaBadge?: string;
  lawChip?: string;
  theme?: 'dark' | 'light';
  compact?: boolean;
}

export default function XrayTimelinePreview({
  cutoffDate = '2026-04-24',
  cutoffLabel = '구역 권리산정기준일',
  eventDate = '2026-04-25',
  eventLabel = '착공 / 전환일',
  deltaBadge = '+1일 초과 · 위험',
  lawChip = '도시정비법 제77조',
  theme = 'dark',
  compact = false,
}: XrayTimelinePreviewProps) {
  const isDark = theme === 'dark';

  return (
    <div
      className={`rounded-xl border ${
        isDark
          ? 'border-slate-700/60 bg-[#0B1220] text-[#F8FAFC]'
          : 'border-slate-200 bg-slate-50 text-slate-900'
      } ${compact ? 'p-3.5 space-y-2.5' : 'p-4 sm:p-5 space-y-3.5'}`}
    >
      {/* 상단 상태 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-tight ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
          기준일 타임라인 충돌 X-ray
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-600/15 px-2 py-0.5 text-[10px] font-extrabold text-red-400 font-mono-num">
          <AlertTriangle className="h-3 w-3 text-[#DC2626]" />
          <span className={isDark ? 'text-red-300' : 'text-[#DC2626]'}>{deltaBadge}</span>
        </span>
      </div>

      {/* 수평 SVG 타임라인 축 */}
      <div className="relative pt-1 pb-0.5">
        <svg
          viewBox="0 0 360 72"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={`${cutoffLabel} ${cutoffDate} 대비 ${eventLabel} ${eventDate} 타임라인 비교`}
        >
          {/* 배경 기준 축 */}
          <line
            x1="16"
            y1="34"
            x2="344"
            y2="34"
            stroke={isDark ? '#334155' : '#CBD5E1'}
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* 기준일 이전 안전 구간 (에메랄드) */}
          <line
            x1="16"
            y1="34"
            x2="174"
            y2="34"
            stroke="#059669"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* 기준일 초과 충돌 구간 (레드) */}
          <line
            x1="174"
            y1="34"
            x2="262"
            y2="34"
            stroke="#DC2626"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* 기준선 세로 점선 */}
          <line
            x1="174"
            y1="10"
            x2="174"
            y2="58"
            stroke="#38BDF8"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          {/* 기준일 포인트 */}
          <circle cx="174" cy="34" r="6" fill="#0EA5E9" stroke={isDark ? '#0B1220' : '#FFFFFF'} strokeWidth="2.5" />
          {/* 충돌 포인트 */}
          <circle cx="262" cy="34" r="10" fill="#DC2626" fillOpacity="0.22" />
          <circle cx="262" cy="34" r="6" fill="#DC2626" stroke={isDark ? '#0B1220' : '#FFFFFF'} strokeWidth="2.5" />

          {/* 좌측 라벨 (과거) */}
          <text
            x="16"
            y="56"
            fill={isDark ? '#64748B' : '#94A3B8'}
            fontSize="10"
            fontWeight="600"
          >
            부칙 기준선 이전
          </text>
          {/* 기준일 상단 텍스트 */}
          <text
            x="174"
            y="8"
            textAnchor="middle"
            fill={isDark ? '#7DD3FC' : '#0369A1'}
            fontSize="10"
            fontWeight="700"
          >
            기준선
          </text>
          {/* 충돌 상단 텍스트 */}
          <text
            x="262"
            y="8"
            textAnchor="middle"
            fill={isDark ? '#FCA5A5' : '#DC2626'}
            fontSize="10"
            fontWeight="800"
          >
            충돌 감지
          </text>
        </svg>

        {/* 두 날짜 비교 카드 (390px에서도 절대 겹치지 않는 2열 그리드) */}
        <div className="mt-1 grid grid-cols-2 gap-2 text-[11px]">
          <div
            className={`rounded-lg border px-2.5 py-2 ${
              isDark
                ? 'border-sky-500/30 bg-sky-950/30'
                : 'border-sky-200 bg-white'
            }`}
          >
            <p className={isDark ? 'text-[10px] text-sky-300 font-semibold' : 'text-[10px] text-sky-700 font-semibold'}>
              {cutoffLabel}
            </p>
            <p className={`mt-0.5 text-xs font-extrabold font-mono-num ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {cutoffDate}
            </p>
          </div>
          <div
            className={`rounded-lg border px-2.5 py-2 ${
              isDark
                ? 'border-red-500/40 bg-red-950/35'
                : 'border-red-200 bg-red-50/70'
            }`}
          >
            <p className={isDark ? 'text-[10px] text-red-300 font-semibold' : 'text-[10px] text-[#DC2626] font-semibold'}>
              {eventLabel}
            </p>
            <p className={`mt-0.5 text-xs font-extrabold font-mono-num ${isDark ? 'text-red-200' : 'text-[#DC2626]'}`}>
              {eventDate}
            </p>
          </div>
        </div>
      </div>

      {/* 하단 근거 법령 칩 */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
            isDark
              ? 'border-slate-700 bg-slate-800/80 text-slate-200'
              : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <Scale className="h-3 w-3 text-sky-400" />
          근거: {lawChip}
        </span>
        <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          100% 결정론적 날짜 대조
        </span>
      </div>
    </div>
  );
}
