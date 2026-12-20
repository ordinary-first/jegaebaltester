import { ArrowDown, ArrowRight, Lock, ShieldCheck } from 'lucide-react';

export default function LocalMaskingVisual() {
  return (
    <div className="rounded-xl border border-slate-200 bg-[#0B1220] p-4 sm:p-5 text-[#F8FAFC] space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
          <ShieldCheck className="h-4 w-4 text-[#059669]" />
          내 기기(브라우저) 로컬 PII 자동 마스킹 과정
        </span>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
          서버 원본 저장 0초
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-11 gap-2.5 items-center">
        {/* Before: 원본 PDF */}
        <div className="sm:col-span-5 rounded-lg border border-slate-700/70 bg-slate-900/90 p-3 space-y-2">
          <div className="flex items-center justify-between gap-1 text-[10px]">
            <span className="font-bold text-slate-300 truncate">1. 원본 PDF</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-400 whitespace-nowrap shrink-0">전송 안 됨</span>
          </div>
          <div className="rounded border border-slate-700 bg-white p-2.5 text-[11px] text-slate-800 space-y-1.5">
            <p className="font-bold text-[10px] text-slate-500 border-b border-slate-200 pb-1">
              【 갑 구 】 소유권에 관한 사항
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">소유자</span>
              <span className="font-bold text-red-700 bg-red-50 px-1.5 py-0.5 rounded">
                김철수
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">주민번호</span>
              <span className="font-bold font-mono-num text-red-700 bg-red-50 px-1.5 py-0.5 rounded">
                820512-1******
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-500">취득원인</span>
              <span className="font-semibold font-mono-num text-slate-800">2018-06-15 매매</span>
            </div>
          </div>
        </div>

        {/* 중앙 화살표 */}
        <div className="sm:col-span-1 flex flex-col items-center justify-center py-0.5 text-emerald-400">
          <ArrowRight className="hidden sm:block h-5 w-5" />
          <ArrowDown className="sm:hidden h-4 w-4" />
          <span className="text-[9px] font-bold text-slate-400 mt-0.5">Canvas</span>
        </div>

        {/* After: 브라우저 내 검정 박스 마스킹 */}
        <div className="sm:col-span-5 rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-3 space-y-2">
          <div className="flex items-center justify-between gap-1 text-[10px]">
            <span className="font-bold text-emerald-300 truncate">2. 자동 마스킹본</span>
            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300 font-bold whitespace-nowrap shrink-0">
              <Lock className="h-2.5 w-2.5 shrink-0" /> 비식별 분석
            </span>
          </div>
          <div className="rounded border border-emerald-500/30 bg-white p-2.5 text-[11px] text-slate-800 space-y-1.5">
            <p className="font-bold text-[10px] text-slate-500 border-b border-slate-200 pb-1">
              【 갑 구 】 소유권에 관한 사항
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">소유자</span>
              <span className="inline-block h-4 w-14 rounded-xs bg-slate-950 text-[9px] text-white text-center leading-4 font-bold">
                MASKED
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">주민번호</span>
              <span className="inline-block h-4 w-24 rounded-xs bg-slate-950 text-[9px] text-white text-center leading-4 font-mono-num font-bold">
                ██████-███████
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-500">취득원인</span>
              <span className="font-bold font-mono-num text-[#059669]">2018-06-15 매매 ✓</span>
            </div>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-300 leading-relaxed">
        개인 식별 정보는 검은 박스로 덮고, <strong className="text-white">날짜·면적·권리관계·취소선</strong>만 비식별 이미지로 판독합니다.
      </p>
    </div>
  );
}
