'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, AlertCircle, Lock, Loader2, MapPin } from 'lucide-react';
import FreeLookupResultCard, { type LookupSuccessData } from './FreeLookupResultCard';
import KakaoAddressSearchModal, {
  type SelectedSeoulAddress,
} from './KakaoAddressSearchModal';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

const SAMPLE_PRESETS = [
  {
    label: '상도15구역 구축 빌라',
    address: '서울특별시 동작구 상도동 279-100',
    unitName: '101호',
  },
  {
    label: '신길15구역 도심공공복합',
    address: '서울특별시 영등포구 신길동 255-1',
    unitName: '',
  },
  {
    label: '사당동 모아타운',
    address: '서울특별시 동작구 사당동 202-29',
    unitName: '201호',
  },
];

interface AddressSearchFormProps {
  initialAddress?: string;
  initialUnitName?: string;
  hideSamples?: boolean;
  onResultChange?: (result: LookupSuccessData | null, unitName: string) => void;
  hideInlineResult?: boolean;
  /** true(기본값): 조회 시 전용 결과 페이지(/lookup)로 깔끔하게 이동 */
  navigateToLookupPage?: boolean;
}

export default function AddressSearchForm({
  initialAddress = '',
  initialUnitName = '',
  hideSamples = false,
  onResultChange,
  hideInlineResult = false,
  navigateToLookupPage = true,
}: AddressSearchFormProps) {
  const router = useRouter();
  const [address, setAddress] = useState(initialAddress);
  const [unitName, setUnitName] = useState(initialUnitName);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNonSeoulError, setIsNonSeoulError] = useState(false);
  const [isAddressNotFound, setIsAddressNotFound] = useState(false);
  const [result, setResult] = useState<LookupSuccessData | null>(null);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  // 중간·하단 CTA 클릭 시 주소 검색 모달을 즉시 열기 위한 커스텀 이벤트 수신
  useEffect(() => {
    function handleOpenModal() {
      setSearchModalOpen(true);
    }
    window.addEventListener('open-seoul-address-modal', handleOpenModal);
    return () => window.removeEventListener('open-seoul-address-modal', handleOpenModal);
  }, []);

  const runLookup = useCallback(
    async (targetAddress: string, targetUnit: string) => {
      if (navigateToLookupPage) {
        setLoading(true);
        const params = new URLSearchParams();
        params.set('address', targetAddress.trim());
        if (targetUnit.trim()) {
          params.set('unitName', targetUnit.trim());
        }
        router.push(`/lookup?${params.toString()}`);
        return;
      }

      setErrorMsg(null);
      setIsNonSeoulError(false);
      setIsAddressNotFound(false);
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
          setIsAddressNotFound(data.error === 'ADDRESS_NOT_FOUND');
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
    },
    [navigateToLookupPage, onResultChange, router]
  );

  const handleModalSelect = useCallback(
    (selected: SelectedSeoulAddress) => {
      const preservedUnit = unitName.trim();
      setAddress(selected.address);
      trackFunnelEvent('free_lookup_submit', {
        mode: 'postcode_picker',
        hasUnit: Boolean(preservedUnit),
      });
      void runLookup(selected.address, preservedUnit);
    },
    [runLookup, unitName]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!address.trim()) {
      setSearchModalOpen(true);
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
      {/* P1 소프트 링 일체형 주소 검색바 (클릭 시 무조건 공식 주소 검색 모달에서 실존 주소 선택) */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[14px] border-[1.5px] border-[#CBD5E1] bg-white p-1.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all focus-within:border-[#0F172A] focus-within:shadow-[0_0_0_3px_rgba(15,23,42,0.08)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-0">
          <div className="relative flex-1 flex items-center gap-1.5 border-b sm:border-b-0 sm:border-r border-[#F1F5F9] pr-1.5">
            <label htmlFor="seoul-address" className="sr-only">
              서울 지번 또는 도로명 주소 선택
            </label>
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#64748B]" />
            <input
              id="seoul-address"
              type="text"
              readOnly
              value={address}
              onClick={() => setSearchModalOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSearchModalOpen(true);
                }
              }}
              placeholder="서울 도로명·지번 주소 검색하기"
              className="w-full bg-transparent py-2.5 pl-9 pr-2 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:outline-none cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="shrink-0 inline-flex items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#0F172A] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapPin className="h-3.5 w-3.5 text-[#0F172A]" />
              <span>{address ? '주소 변경' : '주소 검색'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="w-24 sm:w-28 flex items-center shrink-0">
              <label htmlFor="unit-name" className="sr-only">
                동 · 호수 (선택)
              </label>
              <input
                id="unit-name"
                type="text"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                placeholder="동·호수(선택)"
                className="w-full bg-transparent py-2.5 px-2 sm:px-2.5 text-[13px] sm:text-sm text-[#111827] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0F172A] px-3 sm:px-4 py-2.5 text-[13px] sm:text-sm font-bold text-white whitespace-nowrap hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>검증 중</span>
                </>
              ) : (
                <span>내 집 물딱지 여부 무료 검증</span>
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

      {/* Zero-PII & PDF 미보유 안심 1줄 캡션 */}
      <p className="flex items-start gap-1.5 text-[12px] sm:text-[12.5px] text-[#64748B] leading-snug break-keep">
        <Lock className="h-3.5 w-3.5 text-[#475569] shrink-0 mt-0.5" />
        <span>
          로그인·등기부 PDF 없이 주소만으로 10초 무료 확인 · PDF 첨부 시 개인정보 브라우저 자동 마스킹(원본 미저장)
        </span>
      </p>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[14px] border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[#DC2626]"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-[#DC2626]" />
            <div className="space-y-1 text-sm">
              <p className="font-bold">
                {isNonSeoulError
                  ? '서울특별시 25개 자치구 전용 안내'
                  : isAddressNotFound
                    ? '정확한 서울 주소를 목록에서 선택해 주세요'
                    : '주소 조회 오류'}
              </p>
              <p className="text-red-700">{errorMsg}</p>
            </div>
          </div>
          {!isNonSeoulError && (
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>주소 검색으로 선택하기</span>
            </button>
          )}
        </div>
      )}

      {!hideInlineResult && result && (
        <FreeLookupResultCard
          key={`${result.parcel.pnu}:${result.building?.hoName ?? ''}:${unitName}`}
          data={result}
          unitName={unitName}
        />
      )}

      <KakaoAddressSearchModal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onSelect={handleModalSelect}
      />
    </div>
  );
}

