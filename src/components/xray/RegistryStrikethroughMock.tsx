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
      className={`rounded-xl border ${
        isDark
          ? 'border-slate-700/60 bg-[#0B1220] text-[#F8FAFC]'
          : 'border-slate-200 bg-white text-slate-900'
      } ${compact ? 'p-3.5 space-y-2.5' : 'p-4 sm:p-5 space-y-3'}`}
    >
      {/* 문서 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
            isDark ? 'text-slate-200' : 'text-slate-800'
          }`}
        >
          <FileText className="h-3.5 w-3.5 text-sky-400" />
          등기사항전부증명서 (갑구 · 을구 Vision 판독)
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            isDark
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              : 'bg-emerald-50 text-[#059669] border border-emerald-200'
          }`}
        >
          취소선 자동 분리
        </span>
      </div>

      {/* 미니 등기부 표 */}
      <div
        className={`overflow-hidden rounded-lg border text-[11px] ${
          isDark ? 'border-slate-700/80 bg-slate-900/70' : 'border-slate-200 bg-slate-50/50'
        }`}
      >
        <div
          className={`grid grid-cols-12 border-b px-2.5 py-1.5 text-[10px] font-bold ${
            isDark
              ? 'border-slate-700/80 bg-slate-800/80 text-slate-300'
              : 'border-slate-200 bg-slate-100 text-slate-600'
          }`}
        >
          <span className="col-span-2">순위</span>
          <span className="col-span-5">등기목적 · 접수일</span>
          <span className="col-span-5 text-right">X-ray 판독</span>
        </div>

        {/* 행 1: 빨간 취소선 말소 행 */}
        <div
          className={`grid grid-cols-12 items-center gap-1 border-b px-2.5 py-2 ${
            isDark ? 'border-slate-800 bg-slate-900/40' : 'border-slate-100 bg-white'
          }`}
        >
          <span
            className={`col-span-2 font-mono-num line-through decoration-red-500 decoration-2 ${
              isDark ? 'text-slate-400' : 'text-slate-400'
            }`}
          >
            을구 1
          </span>
          <div className="col-span-5 min-w-0">
            <p
              className={`font-semibold line-through decoration-red-500 decoration-2 truncate ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              근저당권설정
            </p>
            <p className="text-[10px] text-slate-500 font-mono-num line-through decoration-red-500/80">
              2019-04-12 · 1.2억
            </p>
          </div>
          <div className="col-span-5 flex justify-end">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                isDark
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-emerald-50 text-[#059669] border border-emerald-200'
              }`}
            >
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              말소됨(자동 제외)
            </span>
          </div>
        </div>

        {/* 행 2: 말소되지 않은 유효 임차권등기명령 (ORANGE 하이라이트) */}
        <div
          className={`grid grid-cols-12 items-center gap-1 px-2.5 py-2.5 ${
            isDark
              ? 'bg-orange-950/35 border-l-2 border-l-[#EA580C]'
              : 'bg-orange-50/80 border-l-2 border-l-[#EA580C]'
          }`}
        >
          <span className="col-span-2 font-bold font-mono-num text-[#EA580C]">
            을구 2
          </span>
          <div className="col-span-5 min-w-0">
            <p className={`font-bold truncate ${isDark ? 'text-orange-100' : 'text-slate-900'}`}>
              임차권등기명령
            </p>
            <p className={`text-[10px] font-mono-num ${isDark ? 'text-orange-200/80' : 'text-orange-800'}`}>
              2025-11-08 · 말소선 없음
            </p>
          </div>
          <div className="col-span-5 flex justify-end">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                isDark
                  ? 'bg-orange-500/20 text-orange-200 border border-orange-400/40'
                  : 'bg-orange-100 text-[#EA580C] border border-orange-300'
              }`}
            >
              <AlertCircle className="h-3 w-3 shrink-0" />
              유효 임차권(ORANGE)
            </span>
          </div>
        </div>
      </div>

      {!compact && (
        <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          일반 텍스트 파서는 빨간 취소선을 못 읽어 말소된 권리까지 오판합니다. 물딱지검사기는 Vision으로 취소선 유무를 시각 분리합니다.
        </p>
      )}
    </div>
  );
}
