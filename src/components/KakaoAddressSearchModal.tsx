'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, MapPin, X } from 'lucide-react';

// 2026년 카카오 우편번호 서비스 공식 최신 CDN (레거시 daumcdn.net 종료 반영)
const KAKAO_POSTCODE_SCRIPT_SRC =
  'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
const KAKAO_POSTCODE_SCRIPT_ID = 'kakao-postcode-v2-script';

export interface SelectedSeoulAddress {
  /** 서버 조회에 사용할 정규화 서울 주소 (지번 우선, 미제공 시 도로명) */
  address: string;
  jibunAddress: string;
  roadAddress: string;
  buildingName: string;
  sido: string;
  sigungu: string;
  bname: string;
  isApartment: boolean;
}

interface KakaoPostcodeResult {
  zonecode?: string;
  address?: string;
  roadAddress?: string;
  jibunAddress?: string;
  autoRoadAddress?: string;
  autoJibunAddress?: string;
  buildingName?: string;
  apartment?: string;
  sido?: string;
  sigungu?: string;
  bname?: string;
  userSelectedType?: 'R' | 'J';
}

interface KakaoPostcodeConstructor {
  new (options: {
    oncomplete: (data: KakaoPostcodeResult) => void;
    width?: string | number;
    height?: string | number;
    maxSuggestItems?: number;
  }): {
    embed: (el: HTMLElement, options?: { q?: string; autoClose?: boolean }) => void;
  };
}

declare global {
  interface Window {
    kakao?: { Postcode?: KakaoPostcodeConstructor };
    daum?: { Postcode?: KakaoPostcodeConstructor };
  }
}

function loadKakaoPostcodeScript(): Promise<KakaoPostcodeConstructor> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('브라우저 환경에서만 주소 검색을 이용할 수 있습니다.'));
      return;
    }

    const existingCtor = window.kakao?.Postcode ?? window.daum?.Postcode;
    if (existingCtor) {
      resolve(existingCtor);
      return;
    }

    const existingScript = document.getElementById(
      KAKAO_POSTCODE_SCRIPT_ID
    ) as HTMLScriptElement | null;

    if (existingScript) {
      existingScript.addEventListener('load', () => {
        const ctor = window.kakao?.Postcode ?? window.daum?.Postcode;
        if (ctor) resolve(ctor);
        else reject(new Error('주소 검색 모듈 초기화에 실패했습니다.'));
      });
      existingScript.addEventListener('error', () => {
        reject(new Error('주소 검색 스크립트를 불러오지 못했습니다.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.id = KAKAO_POSTCODE_SCRIPT_ID;
    script.src = KAKAO_POSTCODE_SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      const ctor = window.kakao?.Postcode ?? window.daum?.Postcode;
      if (ctor) resolve(ctor);
      else reject(new Error('주소 검색 모듈 초기화에 실패했습니다.'));
    };
    script.onerror = () => {
      reject(new Error('주소 검색 서비스를 불러오지 못했습니다. 직접 입력으로 조회해 주세요.'));
    };
    document.head.appendChild(script);
  });
}

function normalizeSeoulPrefix(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  if (trimmed.startsWith('서울특별시 ')) return trimmed;
  if (trimmed.startsWith('서울 ')) return `서울특별시 ${trimmed.slice(3)}`;
  if (trimmed.startsWith('서울시 ')) return `서울특별시 ${trimmed.slice(4)}`;
  return trimmed;
}

interface KakaoAddressSearchModalProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSelect: (selected: SelectedSeoulAddress) => void;
  onNonSeoulSelected?: (rawAddress: string) => void;
}

export default function KakaoAddressSearchModal({
  open,
  initialQuery = '',
  onClose,
  onSelect,
  onNonSeoulSelected,
}: KakaoAddressSearchModalProps) {
  const embedRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [nonSeoulWarning, setNonSeoulWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setNonSeoulWarning(null);

    loadKakaoPostcodeScript()
      .then((PostcodeCtor) => {
        if (cancelled || !embedRef.current) return;
        embedRef.current.innerHTML = '';

        const postcode = new PostcodeCtor({
          width: '100%',
          height: '100%',
          maxSuggestItems: 8,
          oncomplete: (data) => {
            const sido = (data.sido ?? '').trim();
            const jibunRaw = (data.jibunAddress || data.autoJibunAddress || '').trim();
            const roadRaw = (data.roadAddress || data.autoRoadAddress || '').trim();
            const fallbackRaw = (data.address || '').trim();

            const isSeoul =
              sido === '서울' ||
              sido === '서울특별시' ||
              jibunRaw.startsWith('서울') ||
              roadRaw.startsWith('서울');

            if (!isSeoul) {
              const chosen = roadRaw || jibunRaw || fallbackRaw;
              setNonSeoulWarning(
                `선택하신 '${chosen}'은(는) 서울 외 지역입니다. 현재 서울특별시 25개 자치구 매물만 조회할 수 있습니다.`
              );
              onNonSeoulSelected?.(chosen);
              return;
            }

            // 재개발 구역/건축물대장 PNU 조회는 지번 주소가 가장 정확하므로 지번 우선 사용
            const jibunAddress = normalizeSeoulPrefix(jibunRaw);
            const roadAddress = normalizeSeoulPrefix(roadRaw);
            const primaryAddress =
              jibunAddress || roadAddress || normalizeSeoulPrefix(fallbackRaw);

            onSelect({
              address: primaryAddress,
              jibunAddress,
              roadAddress,
              buildingName: (data.buildingName ?? '').trim(),
              sido: '서울특별시',
              sigungu: (data.sigungu ?? '').trim(),
              bname: (data.bname ?? '').trim(),
              isApartment: data.apartment === 'Y',
            });
            onClose();
          },
        });

        const cleanedQuery = initialQuery.trim();
        postcode.embed(embedRef.current, {
          q: cleanedQuery || undefined,
          autoClose: false,
        });
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoading(false);
        setLoadError(
          err instanceof Error
            ? err.message
            : '주소 검색 창을 불러오지 못했습니다. 주소를 직접 입력해 주세요.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [open, initialQuery, onSelect, onClose, onNonSeoulSelected]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="서울 도로명·지번 주소 검색"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-[16px] border border-[#E2E8F0] bg-white shadow-2xl overflow-hidden flex flex-col">
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="h-4 w-4 text-[#0F172A] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#111827] truncate">
                서울 도로명 · 지번 주소 검색
              </p>
              <p className="text-[11px] text-[#64748B] truncate">
                목록에서 실제 주소를 선택하면 오타·없는 지번 없이 정확히 매칭됩니다
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="주소 검색 창 닫기"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0F172A] hover:text-[#111827] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 서울 외 지역 선택 경고 */}
        {nonSeoulWarning && (
          <div
            role="alert"
            className="border-b border-red-200 bg-[#FEF2F2] px-4 py-2.5 flex items-start gap-2 text-xs font-semibold text-[#DC2626]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{nonSeoulWarning}</span>
          </div>
        )}

        {/* 임베드 컨테이너 (모바일 웹뷰 팝업 차단 방지) */}
        <div className="relative h-[460px] sm:h-[500px] w-full bg-white">
          {loading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white text-xs font-semibold text-[#475569]">
              <Loader2 className="h-5 w-5 animate-spin text-[#0F172A]" />
              <span>도로명 · 지번 주소 검색창을 불러오는 중...</span>
            </div>
          )}

          {loadError ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <AlertCircle className="h-7 w-7 text-[#DC2626]" />
              <p className="text-sm font-bold text-[#111827]">{loadError}</p>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                닫고 직접 입력하기
              </button>
            </div>
          ) : (
            <div ref={embedRef} className="h-full w-full" />
          )}
        </div>
      </div>
    </div>
  );
}
