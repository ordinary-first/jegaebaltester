import { AlertCircle, CheckCircle2, FileText } from 'lucide-react';

interface RegistryStrikethroughMockProps {
  theme?: 'dark' | 'light';
  compact?: boolean;
}

export default function RegistryStrikethroughMock({
  theme = 'dark',
  compact = false,
}: RegistryStrikethroughMockProps) {
  const isDark = theme === 'dark';

  return (
    <div
      className={
        isDark
          ? `rounded-xl border border-slate-700/60 bg-[#0B1220] text-[#F8FAFC] ${
              compact ? 'p-3.5 space-y-2.5' : 'p-4 sm:p-5 space-y-3'
            }`
          : compact
            ? 'space-y-2.5 text-[#0F172A]'
            : 'rounded-xl border border-[#E5E7EB] bg-white text-[#0F172A] p-4 sm:p-5 space-y-3'
      }
    >
      {/* 문서 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
            isDark ? 'text-slate-200' : 'text-[#0F172A]'
          }`}
        >
          <FileText className={`h-3.5 w-3.5 ${isDark ? 'text-sky-400' : 'text-[#475569]'}`} />
          등기사항전부증명서 (갑구 · 을구 자동 판독)
        </span>
        <span
          className={`text-[11px] font-semibold ${
            isDark ? 'text-slate-300' : 'text-[#64748B]'
          }`}
        >
          취소선 자동 분리
        </span>
      </div>

      {/* 미니 등기부 표 */}
      <div
        className={`overflow-hidden rounded-lg border text-[11px] ${
          isDark ? 'border-slate-700/80 bg-slate-900/70' : 'border-[#E5E7EB] bg-white'
        }`}
      >
        <div
          className={`grid grid-cols-12 border-b px-3 py-1.5 text-[10px] font-bold ${
            isDark
              ? 'border-slate-700/80 bg-slate-800/80 text-slate-300'
              : 'border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B]'
          }`}
        >
          <span className="col-span-2">순위</span>
          <span className="col-span-5">등기목적 · 접수일</span>
          <span className="col-span-5 text-right">판독 결과</span>
        </div>

        {/* 행 1: 빨간 취소선 말소 행 */}
        <div
          className={`grid grid-cols-12 items-center gap-1 border-b px-3 py-2.5 ${
            isDark ? 'border-slate-800 bg-slate-900/40' : 'border-[#E5E7EB] bg-white'
          }`}
        >
          <span className="col-span-2 font-mono-num line-through decoration-[#DC2626] decoration-2 text-[#94A3B8]">
            을구 1
          </span>
          <div className="col-span-5 min-w-0">
            <p className="font-semibold line-through decoration-[#DC2626] decoration-2 truncate text-[#64748B]">
              근저당권설정
            </p>
            <p className="text-[10px] text-[#94A3B8] font-mono-num line-through decoration-[#DC2626]/80">
              2019-04-12 · 1.2억
            </p>
          </div>
          <div className="col-span-5 flex justify-end">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                isDark ? 'text-slate-300' : 'text-[#475569]'
              }`}
            >
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              말소됨 (자동 제외)
            </span>
          </div>
        </div>

        {/* 행 2: 말소되지 않은 유효 임차권등기명령 (ORANGE 하이라이트) */}
        <div
          className={`grid grid-cols-12 items-center gap-1 px-3 py-2.5 ${
            isDark
              ? 'bg-orange-950/35 border-l-2 border-l-[#D97706]'
              : 'bg-[#FFFBEB]/60 border-l-2 border-l-[#D97706]'
          }`}
        >
          <span className="col-span-2 font-bold font-mono-num text-[#D97706]">
            을구 2
          </span>
          <div className="col-span-5 min-w-0">
            <p className={`font-bold truncate ${isDark ? 'text-orange-100' : 'text-[#0F172A]'}`}>
              임차권등기명령
            </p>
            <p className={`text-[10px] font-mono-num ${isDark ? 'text-orange-200/80' : 'text-[#B45309]'}`}>
              2025-11-08 · 말소선 없음
            </p>
          </div>
          <div className="col-span-5 flex justify-end">
            <span
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-extrabold ${
                isDark
                  ? 'bg-orange-500/20 text-orange-200 border border-orange-400/40'
                  : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              <AlertCircle className="h-3 w-3 shrink-0" />
              유효 임차권(주의)
            </span>
          </div>
        </div>
      </div>

      {!compact && (
        <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-[#64748B]'}`}>
          일반 텍스트 파서는 빨간 취소선을 못 읽어 말소된 권리까지 오판합니다. 물딱지검사기는 취소선 유무를 시각 분리해 판독합니다.
        </p>
      )}
    </div>
  );
}
