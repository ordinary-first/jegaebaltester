'use client';

import { useState } from 'react';
import { Search, AlertCircle, Lock, Loader2 } from 'lucide-react';
import FreeLookupResultCard, { type LookupSuccessData } from './FreeLookupResultCard';

const SAMPLE_PRESETS = [
  {
    label: '영등포구 신길동 116-1 (신통기획)',
    address: '서울특별시 영등포구 신길동 116-1',
    unitName: '101호',
  },
  {
    label: '동작구 사당동 1044-1 (건축HUB)',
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
    <div className="space-y-3">
      {/* P0-2 단일 통합 커맨드 조회 바 (외곽 1.5px #0F172A 보더 · 이중 박스 제거) */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border-[1.5px] border-[#0F172A] bg-white overflow-hidden transition-shadow focus-within:ring-4 focus-within:ring-slate-900/10"
      >
        <div className="flex flex-col sm:flex-row sm:items-stretch">
          <div className="relative flex-1 flex items-center border-b sm:border-b-0 sm:border-r border-[#E5E7EB]">
            <label htmlFor="seoul-address" className="sr-only">
              서울 지번 또는 도로명 주소
            </label>
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#64748B]" />
            <input
              id="seoul-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="서울 지번 또는 도로명 주소 입력 (예: 영등포구 신길동 116-1)"
              className="w-full bg-transparent py-3.5 pl-10 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
            />
          </div>

          <div className="flex items-stretch">
            <div className="w-28 sm:w-32 border-r border-[#E5E7EB] flex items-center">
              <label htmlFor="unit-name" className="sr-only">
                동 · 호수 (선택)
              </label>
              <input
                id="unit-name"
                type="text"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                placeholder="동·호수(선택)"
                className="w-full bg-transparent py-3.5 px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-[#0F172A] px-5 py-3.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>조회 중</span>
                </>
              ) : (
                <span>무료 1차 조회</span>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* 샘플 체험 얇은 텍스트 링크 2개 */}
      {!hideSamples && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569]">
          <span className="font-semibold text-[#64748B]">바로 체험:</span>
          {SAMPLE_PRESETS.map((preset, idx) => (
            <span key={preset.label} className="inline-flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleSampleClick(preset)}
                className="font-semibold text-[#0F172A] underline decoration-[#CBD5E1] underline-offset-4 hover:decoration-[#0F172A] transition-colors cursor-pointer"
              >
                {preset.label} ↗
              </button>
              {idx === 0 && <span className="text-[#CBD5E1]">·</span>}
            </span>
          ))}
        </div>
      )}

      {/* Zero-PII 1줄 안심 라인 */}
      <p className="flex items-start sm:items-center gap-1.5 text-xs text-[#64748B] leading-snug">
        <Lock className="h-3.5 w-3.5 text-[#0F172A] shrink-0 mt-0.5 sm:mt-0" />
        <span>
          로그인 불필요 · 10초 완료 · 등기부 개인정보는 내 브라우저 안에서 자동 마스킹(서버 미저장)
        </span>
      </p>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-4 flex items-start gap-3 text-[#DC2626]"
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
