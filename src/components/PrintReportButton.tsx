'use client';

import { Printer } from 'lucide-react';

export default function PrintReportButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer no-print"
    >
      <Printer className="h-3.5 w-3.5" />
      PDF 인쇄 / 저장
    </button>
  );
}
