'use client';

import { useState } from 'react';
import { Search, AlertCircle, Lock, Sparkles, Loader2 } from 'lucide-react';
import FreeLookupResultCard, { type LookupSuccessData } from './FreeLookupResultCard';

const SAMPLE_PRESETS = [
  {
    label: '예시 10초 체험 · 영등포구 신길동 116-1 (신통기획)',
    address: '서울특별시 영등포구 신길동 116-1',
    unitName: '101호',
  },
  {
    label: '예시 10초 체험 · 동작구 사당동 1044-1 (건축HUB 실데이터)',
    address: '서울특별시 동작구 사당동 1044-1',
    unitName: '101호',
  },
];

interface AddressSearchFormProps {
  initialAddress?: string;
  initialUnitName?: string;
  hideSamples?: boolean;
  onResultChange?: (result: LookupSuccessData | null, unitName: string) => void;
  hideInlineResult?: boolean;
}

export default function AddressSearchForm({
  initialAddress = '',
  initialUnitName = '',
  hideSamples = false,
  onResultChange,
  hideInlineResult = false,
}: AddressSearchFormProps) {
  const [address, setAddress] = useState(initialAddress);
  const [unitName, setUnitName] = useState(initialUnitName);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNonSeoulError, setIsNonSeoulError] = useState(false);
  const [result, setResult] = useState<LookupSuccessData | null>(null);

  async function runLookup(targetAddress: string, targetUnit: string) {
    setErrorMsg(null);
    setIsNonSeoulError(false);
    setLoading(true);
    try {
      const res = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: targetAddress,
          unitName: targetUnit,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        onResultChange?.(null, targetUnit);
        setIsNonSeoulError(data.error === 'SEOUL_ONLY_SUPPORTED');
        setErrorMsg(data.message ?? '주소 조회에 실패했습니다.');
        return;
      }
      const typed = data as LookupSuccessData;
      setResult(typed);
      onResultChange?.(typed, targetUnit);
    } catch {
      setResult(null);
      onResultChange?.(null, targetUnit);
      setErrorMsg('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!address.trim()) {
      setErrorMsg('서울특별시 지번 또는 도로명 주소를 입력해 주세요.');
      return;
    }
    void runLookup(address, unitName);
  }

  function handleSampleClick(preset: (typeof SAMPLE_PRESETS)[number]) {
    setAddress(preset.address);
    setUnitName(preset.unitName);
    void runLookup(preset.address, preset.unitName);
  }

  return (
    <div className="space-y-3.5">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-sm space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-8">
            <label htmlFor="seoul-address" className="sr-only">
              서울 지번 또는 도로명 주소
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="seoul-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="서울 지번 또는 도로명 주소 입력 (예: 영등포구 신길동 116-1)"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 sm:py-3 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="unit-name" className="sr-only">
              동 · 호수 (선택)
            </label>
            <input
              id="unit-name"
              type="text"
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              placeholder="동 · 호수 (선택)"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 sm:py-3 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-3.5 text-sm sm:text-[15px] font-extrabold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              서울시보 DB · 브이월드 · 건축HUB 실시간 대조 중...
            </>
          ) : (
            '내 매물 구역 · 권리산정기준일 무료 조회하기'
          )}
        </button>

        {/* Zero-PII 안심 마이크로카피 */}
        <p className="flex items-start sm:items-center gap-1.5 text-[11px] font-medium text-slate-500 leading-snug">
          <Lock className="h-3.5 w-3.5 text-[#059669] shrink-0 mt-0.5 sm:mt-0" />
          <span>
            로그인 없이 10초 완료 · 등기부 업로드 시 개인정보는 내 브라우저 안에서 자동 마스킹(서버 미저장)
          </span>
        </p>

        {!hideSamples && (
          <div className="pt-1 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
            <span className="sr-only">원클릭 실조회 예시</span>
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleSampleClick(preset)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#1D4ED8]/40 hover:bg-blue-50/50 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-[#1D4ED8] shrink-0" />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        )}
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 flex items-start gap-3 text-[#DC2626]"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-[#DC2626]" />
          <div className="space-y-1 text-sm">
            <p className="font-bold">
              {isNonSeoulError ? '서울특별시 25개 자치구 전용 안내' : '주소 조회 오류'}
            </p>
            <p className="text-red-700">{errorMsg}</p>
          </div>
        </div>
      )}

      {!hideInlineResult && result && (
        <FreeLookupResultCard data={result} unitName={unitName} />
      )}
    </div>
  );
}
