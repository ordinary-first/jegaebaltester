'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  MapPin,
  Search,
} from 'lucide-react';
import FreeLookupResultCard, {
  type LookupSuccessData,
} from '@/components/FreeLookupResultCard';
import KakaoAddressSearchModal, {
  type SelectedSeoulAddress,
} from '@/components/KakaoAddressSearchModal';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

const QUICK_SAMPLE_LINKS = [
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

export default function LookupPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const addressParam = (searchParams.get('address') ?? '').trim();
  const unitParam = (searchParams.get('unitName') ?? '').trim();

  const [loading, setLoading] = useState(Boolean(addressParam));
  const [data, setData] = useState<LookupSuccessData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNonSeoulError, setIsNonSeoulError] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  const fetchLookup = useCallback(async (targetAddress: string, targetUnit: string) => {
    setLoading(true);
    setErrorMsg(null);
    setIsNonSeoulError(false);

    try {
      const res = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: targetAddress,
          unitName: targetUnit,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setData(null);
        setIsNonSeoulError(json.error === 'SEOUL_ONLY_SUPPORTED');
        setErrorMsg(json.message ?? '주소 조회에 실패했습니다.');
        return;
      }
      setData(json as LookupSuccessData);
    } catch {
      setData(null);
      setErrorMsg('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!addressParam) {
      setData(null);
      setErrorMsg(null);
      setLoading(false);
      return;
    }
    void fetchLookup(addressParam, unitParam);
  }, [addressParam, unitParam, fetchLookup]);

  const navigateToAddress = useCallback(
    (nextAddress: string, nextUnit = '') => {
      const params = new URLSearchParams();
      params.set('address', nextAddress);
      if (nextUnit.trim()) {
        params.set('unitName', nextUnit.trim());
      }
      router.push(`/lookup?${params.toString()}`);
    },
    [router]
  );

  const handleModalSelect = useCallback(
    (selected: SelectedSeoulAddress) => {
      setSearchModalOpen(false);
      trackFunnelEvent('free_lookup_submit', {
        mode: 'lookup_page_research',
        hasUnit: false,
      });
      navigateToAddress(selected.address, '');
    },
    [navigateToAddress]
  );

  return (
    <div className="min-h-[75vh] bg-[#F8FAFC] py-6 sm:py-8 px-4 pb-24 lg:pb-12">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* 상단 전용 내비게이션 바: 메인으로 + 다른 주소 다시 검색하기 */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#334155] hover:border-[#0F172A] hover:text-[#111827] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>메인으로</span>
          </Link>

          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[10px] border-[1.5px] border-[#0F172A] bg-white px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#0F172A] hover:bg-[#0F172A] hover:text-white transition-colors cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span>다른 주소 다시 검색하기</span>
          </button>
        </div>

        {/* 주소 파라미터 없이 직접 진입한 경우 */}
        {!addressParam && !loading && (
          <section className="rounded-[16px] border border-[#E2E8F0] bg-white p-6 sm:p-8 text-center space-y-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F9] text-[#0F172A]">
              <MapPin className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827]">
                조회할 서울 주소를 선택해 주세요
              </h1>
              <p className="text-sm text-[#475569] leading-relaxed">
                정비구역 지정 여부, 권리산정기준일, 토지거래허가구역, 건축물대장 기본 정보를 10초 만에 무료로 확인합니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-6 py-3.5 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>서울 도로명·지번 주소 검색하기</span>
            </button>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-medium text-[#64748B]">샘플 바로 보기</span>
              {QUICK_SAMPLE_LINKS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigateToAddress(item.address, item.unitName)}
                  className="rounded-full bg-[#F1F5F9] px-3 py-1 font-semibold text-[#334155] hover:bg-[#E2E8F0] hover:text-[#111827] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 로딩 상태 */}
        {loading && (
          <section className="rounded-[16px] border border-[#E2E8F0] bg-white p-8 sm:p-10 text-center space-y-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0F172A]" />
            <div className="space-y-1">
              <p className="text-base font-extrabold text-[#111827]">
                서울시 정비구역·건축물대장 공식 정보를 조회하고 있습니다
              </p>
              <p className="text-xs sm:text-sm text-[#64748B]">
                {addressParam}
                {unitParam ? ` ${unitParam}` : ''}
              </p>
            </div>
          </section>
        )}

        {/* 에러 상태 */}
        {!loading && errorMsg && (
          <section
            role="alert"
            className="rounded-[16px] border border-red-200 bg-white p-6 space-y-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            <div className="flex items-start gap-3 text-[#DC2626]">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h1 className="text-base font-extrabold">
                  {isNonSeoulError
                    ? '서울특별시 25개 자치구 전용 안내'
                    : '주소를 다시 선택해 주세요'}
                </h1>
                <p className="text-sm text-[#334155] leading-relaxed">{errorMsg}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0F172A] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <MapPin className="h-4 w-4" />
                <span>서울 주소 다시 검색하기</span>
              </button>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#334155] hover:border-[#0F172A] transition-colors"
              >
                <span>메인으로 돌아가기</span>
              </Link>
            </div>
          </section>
        )}

        {/* 1단계 전용 조회 결과 카드 (랜딩·딴 동네 샘플·플로팅 바 완전 분리) */}
        {!loading && data && (
          <FreeLookupResultCard
            key={`${data.parcel.pnu}:${unitParam}`}
            data={data}
            unitName={unitParam}
          />
        )}
      </div>

      <KakaoAddressSearchModal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onSelect={handleModalSelect}
      />
    </div>
  );
}
