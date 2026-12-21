'use client';

import { useState } from 'react';
import { Search, AlertCircle, Lock, Loader2 } from 'lucide-react';
import FreeLookupResultCard, { type LookupSuccessData } from './FreeLookupResultCard';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

const SAMPLE_PRESETS = [
  {
    label: '사당17구역 소급 사례',
    address: '서울특별시 동작구 사당동 1044-1',
    unitName: '101호',
  },
  {
    label: '신길동 근생빌라 사례',
    address: '서울특별시 영등포구 신길동 116-1',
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
    trackFunnelEvent('free_lookup_submit', {
      mode: 'direct',
      hasUnit: Boolean(unitName.trim()),
    });
    void runLookup(address, unitName);
  }

  function handleSampleClick(preset: (typeof SAMPLE_PRESETS)[number]) {
    setAddress(preset.address);
    setUnitName(preset.unitName);
    trackFunnelEvent('free_lookup_submit', {
      mode: 'sample_chip',
      preset: preset.label,
    });
    void runLookup(preset.address, preset.unitName);
  }

  return (
    <div className="space-y-3">
      {/* P1 소프트 링 일체형 주소 검색바 (1.5px #CBD5E1 · 곡률 14px · 높이 54px · 내장 CTA) */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[14px] border-[1.5px] border-[#CBD5E1] bg-white p-1.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all focus-within:border-[#0F172A] focus-within:shadow-[0_0_0_3px_rgba(15,23,42,0.08)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-0">
          <div className="relative flex-1 flex items-center border-b sm:border-b-0 sm:border-r border-[#F1F5F9]">
            <label htmlFor="seoul-address" className="sr-only">
              서울 지번 또는 도로명 주소
            </label>
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#64748B]" />
            <input
              id="seoul-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="서울 지번 또는 도로명 주소 입력 (예: 영등포구 신길동 116-1)"
              className="w-full bg-transparent py-2.5 pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <div className="w-28 sm:w-28 flex items-center">
              <label htmlFor="unit-name" className="sr-only">
                동 · 호수 (선택)
              </label>
              <input
                id="unit-name"
                type="text"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                placeholder="동·호수(선택)"
                className="w-full bg-transparent py-2.5 px-2.5 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0F172A] px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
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

      {/* 클릭 가능한 알약형(Pill) 샘플 체험 칩 */}
      {!hideSamples && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[#64748B]">샘플 바로 보기</span>
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleSampleClick(preset)}
              className="inline-flex items-center rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#334155] hover:bg-[#E2E8F0] hover:text-[#111827] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* [신뢰 장치 1] 공공 1차 출처 신뢰 바 */}
      {!hideSamples && (
        <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] leading-snug">
          <p className="text-[#475569]">
            <strong className="font-semibold text-[#111827]">대조 기준:</strong> 서울시보 정비구역 고시 · 서울시 도시정비조례 · 국토부 건축HUB · 대법원 등기부 항목
          </p>
          <span className="text-[11px] font-semibold text-[#64748B] font-mono-num shrink-0">
            2026.12.21 검수
          </span>
        </div>
      )}

      {/* Zero-PII 1줄 안심 라인 */}
      <p className="flex items-start sm:items-center gap-1.5 text-[13px] text-[#64748B] leading-snug">
        <Lock className="h-3.5 w-3.5 text-[#475569] shrink-0 mt-0.5 sm:mt-0" />
        <span>
          로그인 불필요 · 10초 완료 · 등기부 개인정보는 내 브라우저 안에서 자동 마스킹(서버 미저장)
        </span>
      </p>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[14px] border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-[#DC2626]"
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
