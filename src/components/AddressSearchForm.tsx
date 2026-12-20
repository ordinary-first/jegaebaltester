'use client';

import { useState } from 'react';
import { Search, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import FreeLookupResultCard, { type LookupSuccessData } from './FreeLookupResultCard';

const SAMPLE_PRESETS = [
  {
    label: '샘플1: 영등포구 신길동 113-5 (401호)',
    address: '서울특별시 영등포구 신길동 113-5',
    unitName: '401호',
    tag: '신통기획 · 소급기준일',
  },
  {
    label: '샘플2: 금천구 시흥동 869-43 (302호)',
    address: '서울특별시 금천구 시흥동 869-43',
    unitName: '302호',
    tag: '2004년 구축 · 전환 의심',
  },
];

interface AddressSearchFormProps {
  initialAddress?: string;
  initialUnitName?: string;
  hideSamples?: boolean;
}

export default function AddressSearchForm({
  initialAddress = '',
  initialUnitName = '',
  hideSamples = false,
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
        setIsNonSeoulError(data.error === 'SEOUL_ONLY_SUPPORTED');
        setErrorMsg(data.message ?? '주소 조회에 실패했습니다.');
        return;
      }
      setResult(data as LookupSuccessData);
    } catch {
      setResult(null);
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
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <label
              htmlFor="seoul-address"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              서울 지번 또는 도로명 주소 (로그인 불필요 · 10초 무료 조회)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="seoul-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="서울 지번 또는 도로명 입력 (예: 영등포구 신길동 113-5)"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="unit-name"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              동 / 호수 (선택)
            </label>
            <input
              id="unit-name"
              type="text"
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              placeholder="예: 401호"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              서울시보 DB · 브이월드 · 건축HUB 실시간 대조 중...
            </>
          ) : (
            '무료로 구역 · 권리산정기준일 조회하기'
          )}
        </button>

        {!hideSamples && (
          <div className="pt-1 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-slate-400" />
              즉시 체험:
            </span>
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleSampleClick(preset)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <span>{preset.label}</span>
                <span className="text-[11px] text-slate-400">({preset.tag})</span>
              </button>
            ))}
          </div>
        )}
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 flex items-start gap-3 text-red-700"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold">
              {isNonSeoulError ? '서울특별시 25개 자치구 전용 안내' : '주소 조회 오류'}
            </p>
            <p>{errorMsg}</p>
          </div>
        </div>
      )}

      {result && <FreeLookupResultCard data={result} unitName={unitName} />}
    </div>
  );
}
