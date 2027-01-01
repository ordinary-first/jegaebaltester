'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import LocalPdfMaskUploader, {
  type GeneralBuildingMaskedBundle,
  type ManualLedgerUploadState,
} from '@/components/LocalPdfMaskUploader';
import BlindSpotQuestions, {
  type BlindSpotAnswers,
} from '@/components/BlindSpotQuestions';
import KakaoAddressSearchModal from '@/components/KakaoAddressSearchModal';
import type { LocalPdfMaskResult } from '@/lib/parsers/maskPiiClient';
import type { LookupSuccessData } from '@/components/FreeLookupResultCard';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

interface SanityModalState {
  flags: Array<{ field: string; reason: string }>;
  currentOwnerAcquiredDate: string;
  landShareM2: string;
  conversionDate: string;
}

const PLAN_LABELS: Record<string, { badge: string; planQuery: 'single' | 'pack3' }> = {
  pack3: {
    badge: '임장 후보 3건 60일 패스 (59,000원) · 결제 전 요약 확인 무료',
    planQuery: 'pack3',
  },
  single: {
    badge: '단건 정밀 X-ray 리포트 (29,000원) · 결제 전 요약 확인 무료',
    planQuery: 'single',
  },
};

function InspectNewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addressInputRef = useRef<HTMLInputElement | null>(null);
  const viewTrackedRef = useRef(false);

  const rawPlanParam = (searchParams.get('plan') ?? '').toLowerCase();
  const selectedPlanInfo =
    rawPlanParam === 'single'
      ? PLAN_LABELS.single
      : rawPlanParam === 'pack3'
        ? PLAN_LABELS.pack3
        : null;

  const initialAddressParam = searchParams.get('address') ?? '';
  const initialUnitParam = searchParams.get('unitName') ?? '';

  const [address, setAddress] = useState(initialAddressParam);
  const [unitName, setUnitName] = useState(initialUnitParam);
  const [editingAddress, setEditingAddress] = useState(!initialAddressParam);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [lookupMeta, setLookupMeta] = useState<LookupSuccessData | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [maskedPdf, setMaskedPdf] = useState<LocalPdfMaskResult | null>(null);
  const [generalBundle, setGeneralBundle] = useState<GeneralBuildingMaskedBundle>({
    land: null,
    building: null,
    ownerNameHashMatch: null,
  });
  const [manualLedger, setManualLedger] = useState<ManualLedgerUploadState | null>(null);
  const [cancellationBlocked, setCancellationBlocked] = useState(false);

  const [useSampleDemo, setUseSampleDemo] = useState(false);
  const [answers, setAnswers] = useState<BlindSpotAnswers>({
    sellerMultiPropertyConfirmed: 'UNKNOWN',
    buyerReWinningWithin5Yr: false,
    isResidentialPurchase: true,
    sellerHoldYears: null,
    sellerResideYears: null,
    priorOwnerAppliedForUnit: 'UNKNOWN',
  });

  const [submitting, setSubmitting] = useState(false);
  const [progressStep, setProgressStep] = useState<1 | 2 | 3>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sanityModal, setSanityModal] = useState<SanityModalState | null>(null);

  useEffect(() => {
    if (viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    trackFunnelEvent('inspect_start_view', {
      plan: rawPlanParam || 'default',
      hasPrefillAddress: Boolean(initialAddressParam),
    });
  }, [rawPlanParam, initialAddressParam]);

  // 선택 플랜을 티저 페이월 단계까지 유실되지 않도록 sessionStorage에 보존
  useEffect(() => {
    if (!selectedPlanInfo) return;
    try {
      window.sessionStorage.setItem('mtj_preferred_plan', selectedPlanInfo.planQuery);
    } catch {
      // 무시
    }
  }, [selectedPlanInfo]);

  // 주소 파라미터 없이 진입한 경우 빈 주소 입력창에 자동 포커스
  useEffect(() => {
    if (!initialAddressParam) {
      addressInputRef.current?.focus();
    }
  }, [initialAddressParam]);

  useEffect(() => {
    if (!address.trim()) {
      setLookupMeta(null);
      setLookupError(null);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, unitName }),
      })
        .then(async (r) => {
          const json = await r.json().catch(() => null);
          return { ok: r.ok, json };
        })
        .then(({ ok, json }) => {
          if (!active) return;
          if (ok && json && 'parcel' in json) {
            setLookupMeta(json as LookupSuccessData);
            setLookupError(null);
          } else if (!ok && json && typeof json.message === 'string') {
            setLookupMeta(null);
            setLookupError(json.message);
          }
        })
        .catch(() => {});
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [address, unitName]);

  // P0-2: 일반건축물(단독·다가구·단독 근생) 자동 판별
  const isGeneralBuilding = Boolean(
    lookupMeta?.building &&
      lookupMeta.building.source !== 'UNAVAILABLE' &&
      lookupMeta.building.isCollectiveBuilding === false
  );

  // 집합건물 호수 피커 노출 조건: availableUnits가 존재하고 unitName 미입력 또는 표기 불일치
  const availableUnits = lookupMeta?.building?.availableUnits ?? [];
  const showCollectiveUnitPicker = Boolean(
    !isGeneralBuilding &&
      lookupMeta?.building?.isCollectiveBuilding &&
      availableUnits.length > 0 &&
      (lookupMeta.building.unitMatchStatus === 'MANUAL_SELECT_REQUIRED' || !unitName.trim())
  );

  const showQ4 = Boolean(
    lookupMeta?.zone?.isSpeculativeZone &&
      (((lookupMeta.zone.projectLaw === 'URBAN_REDEV' ||
        lookupMeta.zone.projectLaw === 'PROMOTION_DISTRICT') &&
        lookupMeta.zone.currentStage === 'MGMT_DISPOSAL') ||
        (lookupMeta.zone.projectLaw === 'MOA_TOWN' &&
          [
            'UNION_OR_TRUST',
            'CONTRACTOR_SELECTED',
            'PROJECT_APPROVED',
            'MGMT_DISPOSAL',
          ].includes(lookupMeta.zone.currentStage)))
  );

  const showQ5 = Boolean(
    lookupMeta?.zone &&
      ['PROJECT_APPROVED', 'MGMT_DISPOSAL'].includes(lookupMeta.zone.currentStage)
  );

  const isRegistryReady = isGeneralBuilding
    ? Boolean(generalBundle.land && generalBundle.building)
    : Boolean(maskedPdf);

  function fillSampleAddress() {
    setAddress('서울특별시 영등포구 신길동 116-1');
    setUnitName('');
    setEditingAddress(false);
  }

  async function submitInspection(confirmedOverrides?: {
    currentOwnerAcquiredDate?: string | null;
    landShareM2?: number | null;
    conversionDate?: string | null;
    skipSanityModal?: boolean;
  }) {
    const effectiveAddress =
      address.trim() || (useSampleDemo ? '서울특별시 영등포구 신길동 116-1' : '');
    const effectiveUnit = isGeneralBuilding
      ? ''
      : unitName.trim() || (useSampleDemo ? '101호' : '');

    if (!effectiveAddress) {
      setErrorMsg('검사할 서울 지번 또는 도로명 주소를 먼저 입력해 주세요.');
      setEditingAddress(true);
      addressInputRef.current?.focus();
      return;
    }

    if (!useSampleDemo) {
      if (isGeneralBuilding && (!generalBundle.land || !generalBundle.building)) {
        setErrorMsg(
          '일반건축물(단독·다가구)은 토지 등기부등본 PDF와 건물 등기부등본 PDF 2장을 모두 올려주셔야 분리 취득 여부를 정확히 대조할 수 있습니다.'
        );
        return;
      }
      if (!isGeneralBuilding && !maskedPdf) {
        setErrorMsg(
          '등기부등본 PDF를 업로드해 주세요. 등기부가 없다면 [등기부 없이 30초 샘플 리포트 먼저 보기]에서 100% 공개 완성본을 바로 확인하실 수 있습니다.'
        );
        return;
      }
      if (cancellationBlocked) {
        setErrorMsg(
          '현재 유효사항 등기부 경고 안내를 확인하시고 [말소사항 포함] PDF로 재업로드하거나 아래 인지 체크박스에 동의해 주세요.'
        );
        return;
      }
    }

    setErrorMsg(null);
    setSubmitting(true);
    setProgressStep(1);

    const t2 = setTimeout(() => setProgressStep(2), 600);
    const t3 = setTimeout(() => setProgressStep(3), 1600);

    try {
      const combinedImages = isGeneralBuilding
        ? [
            ...(generalBundle.land?.pages.map((p) => p.dataUrl) ?? []),
            ...(generalBundle.building?.pages.map((p) => p.dataUrl) ?? []),
          ].slice(0, 15)
        : maskedPdf
          ? maskedPdf.pages.map((p) => p.dataUrl)
          : [];

      const combinedAuditTokens = isGeneralBuilding
        ? Array.from(
            new Set([
              ...(generalBundle.land?.nonPiiAuditTokens ?? []),
              ...(generalBundle.building?.nonPiiAuditTokens ?? []),
            ])
          ).slice(0, 500)
        : maskedPdf
          ? maskedPdf.nonPiiAuditTokens
          : [];

      const combinedPdfSha256 = isGeneralBuilding
        ? generalBundle.land?.pdfSha256 && generalBundle.building?.pdfSha256
          ? `${generalBundle.land.pdfSha256.slice(0, 32)}_${generalBundle.building.pdfSha256.slice(0, 32)}`
          : undefined
        : maskedPdf?.pdfSha256 || undefined;

      const registryPurposeHint = isGeneralBuilding
        ? generalBundle.building?.registryPurposeHint ??
          generalBundle.land?.registryPurposeHint ??
          null
        : maskedPdf?.registryPurposeHint ?? null;

      const res = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: effectiveAddress,
          unitName: effectiveUnit,
          maskedImages: combinedImages,
          nonPiiAuditTokens: combinedAuditTokens,
          pdfSha256: combinedPdfSha256,
          ownerNameHashMatch: isGeneralBuilding ? generalBundle.ownerNameHashMatch : null,
          registryPurposeHint,
          buildingLedgerSource: manualLedger ? 'MANUAL_PDF' : 'API_ONLY',
          manualLedgerExtract: manualLedger?.result.manualLedgerExtract ?? null,
          useSampleDemoRegistry: useSampleDemo,
          sellerMultiPropertyConfirmed: answers.sellerMultiPropertyConfirmed,
          buyerReWinningWithin5Yr: answers.buyerReWinningWithin5Yr,
          isResidentialPurchase: answers.isResidentialPurchase,
          sellerHoldYears: answers.sellerHoldYears,
          sellerResideYears: answers.sellerResideYears,
          priorOwnerAppliedForUnit: answers.priorOwnerAppliedForUnit,
          confirmedOverrides,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message ?? '정밀 검사 요청 처리에 실패했습니다.');
        return;
      }

      if (data.requiresUserConfirmation && data.extractedPreview) {
        setSanityModal({
          flags: data.sanityCheck?.flags ?? [],
          currentOwnerAcquiredDate: data.extractedPreview.currentOwnerAcquiredDate ?? '',
          landShareM2:
            data.extractedPreview.landShareM2 !== null &&
            data.extractedPreview.landShareM2 !== undefined
              ? String(data.extractedPreview.landShareM2)
              : '',
          conversionDate: data.extractedPreview.conversionDate ?? '',
        });
        return;
      }

      if (data.reportId) {
        const planSuffix = selectedPlanInfo ? `?plan=${selectedPlanInfo.planQuery}` : '';
        router.push(`/report/${data.reportId}${planSuffix}`);
      }
    } catch {
      setErrorMsg('서버 통신 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      clearTimeout(t2);
      clearTimeout(t3);
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-28 md:py-8 space-y-5">
      {/* Section 3.3 선택 플랜 향기 유지 배지 바 */}
      {selectedPlanInfo && (
        <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#111827]">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#111827]">
            <Tag className="h-3.5 w-3.5 text-[#475569]" />
            선택 플랜: {selectedPlanInfo.badge}
          </span>
          <span className="text-[11px] font-medium text-[#64748B]">
            위험 등급 요약 확인 후 결제 여부를 결정하실 수 있습니다
          </span>
        </div>
      )}

      {/* 상단 대상 물건 요약 / 입력 바 */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#0F172A] shrink-0" />
          <p className="text-xs font-bold text-[#475569]">정밀 검사 대상 서울 주소</p>
        </div>

        {editingAddress ? (
          <div className="space-y-2.5">
            <div className="flex flex-col md:flex-row md:items-center gap-2">
              <div className="flex items-center gap-1.5 w-full md:flex-1">
                <input
                  ref={addressInputRef}
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="서울 지번·도로명 입력 또는 [주소 검색] 선택"
                  className="rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm w-full focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                />
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(true)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#0F172A] bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-[#0F172A] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>주소 검색</span>
                </button>
              </div>
              {/* 일반건축물(단독·다가구)은 동·호수 입력창 자동 숨김 */}
              {!isGeneralBuilding && (
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="동 · 호수 (선택)"
                  className="rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm w-full md:w-36 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                />
              )}
              <div className="flex items-center gap-2 shrink-0">
                {address.trim() && (
                  <button
                    type="button"
                    onClick={() => setEditingAddress(false)}
                    className="rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    주소 확정
                  </button>
                )}
                <Link
                  href="/"
                  className="rounded-lg border border-[#E5E7EB] bg-[#F6F7F9] px-3.5 py-2.5 text-xs font-semibold text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A] transition-colors whitespace-nowrap"
                >
                  1차 조회로
                </Link>
              </div>
            </div>

            {!address.trim() && (
              <button
                type="button"
                onClick={fillSampleAddress}
                className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-[#F6F7F9] px-2.5 py-1 text-[11px] font-semibold text-[#334155] hover:border-[#0F172A] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-[#0F172A]" />
                샘플 주소로 먼저 채우기 (영등포구 신길동 116-1)
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm sm:text-base font-extrabold text-[#0F172A] truncate">
                {address}
                {!isGeneralBuilding && unitName ? ` ${unitName}` : ''}
              </p>
              {lookupMeta?.zone && (
                <p className="text-xs text-[#64748B] font-mono-num">
                  {lookupMeta.zone.zoneName} · 권리산정기준일{' '}
                  {lookupMeta.zone.rightsCutoffDate ?? '미지정(소급 주의)'}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAddressModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0F172A] bg-white px-3 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#0F172A] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>주소 검색</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingAddress(true)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#334155] hover:border-[#0F172A] hover:text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
              >
                직접 수정
              </button>
              <Link
                href="/"
                className="rounded-lg border border-[#E5E7EB] bg-[#F6F7F9] px-3 py-2 text-xs font-semibold text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A] transition-colors whitespace-nowrap"
              >
                1차 조회로
              </Link>
            </div>
          </div>
        )}

        {lookupError && (
          <div
            role="alert"
            className="rounded-[12px] border border-red-200 bg-[#FEF2F2] px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#DC2626]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="font-semibold leading-relaxed">{lookupError}</span>
            </div>
            <button
              type="button"
              onClick={() => setAddressModalOpen(true)}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <MapPin className="h-3 w-3" />
              <span>목록에서 주소 선택</span>
            </button>
          </div>
        )}

        <KakaoAddressSearchModal
          open={addressModalOpen}
          initialQuery={address}
          onClose={() => setAddressModalOpen(false)}
          onSelect={(selected) => {
            setAddress(selected.address);
            setUnitName('');
            setLookupError(null);
            setEditingAddress(false);
          }}
        />

        {/* P0-2 #2: 집합건물 호수 미입력/불일치 시 실제 건축물대장 호수 드롭다운 피커 */}
        {showCollectiveUnitPicker && (
          <div
            data-testid="inspect-unit-picker"
            className="rounded-[12px] border border-amber-200 bg-[#FFFBEB] p-3.5 space-y-2 text-xs"
          >
            <p className="font-bold text-amber-950">
              건축물대장 전유부 호수를 선택해 주세요 (층·호수별 근생/주택 정확한 교차 대조)
            </p>
            <div className="relative max-w-sm">
              <select
                aria-label="정밀 검사 대상 동·호수 선택"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="w-full appearance-none rounded-[10px] border border-[#0F172A] bg-white py-2 pl-3 pr-8 text-xs font-bold text-[#111827] cursor-pointer font-mono-num"
              >
                <option value="">
                  실제 동·호수 선택하기 (총 {availableUnits.length}개 호수)
                </option>
                {availableUnits.map((u) => (
                  <option key={u.key} value={u.label}>
                    {u.label}
                    {u.floorNo !== null
                      ? ` (${u.floorNo < 0 ? `지하${Math.abs(u.floorNo)}` : `${u.floorNo}`}층)`
                      : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#111827]" />
            </div>
          </div>
        )}
      </div>

      {/* 1단계: 로컬 PII 마스킹 업로더 (P0-1 스캔차단·말소사항 검증 + P0-2 일반 2슬롯·건축물대장 PDF 슬롯) */}
      <LocalPdfMaskUploader
        onMaskedReady={setMaskedPdf}
        isGeneralBuilding={isGeneralBuilding}
        onGeneralMaskedReady={setGeneralBundle}
        onManualLedgerReady={setManualLedger}
        onCancellationBlockedChange={setCancellationBlocked}
        useSampleDemo={useSampleDemo}
        onToggleSampleDemo={setUseSampleDemo}
        showManualLedgerHint={Boolean(
          address.trim() && lookupMeta && lookupMeta.requiresManualBuildingLedger
        )}
        manualLedgerReason={lookupMeta?.manualBuildingLedgerReason}
        onConfirmStartInspection={() => void submitInspection()}
        submitting={submitting}
      />

      {/* 2단계: 사각지대 3~5문항 */}
      <BlindSpotQuestions
        value={answers}
        onChange={setAnswers}
        showTransferExceptionQ4={showQ4}
        showPriorOwnerApplicationQ5={showQ5}
        projectLaw={lookupMeta?.zone?.projectLaw ?? null}
      />

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[14px] border border-red-200 bg-[#FEF2F2] p-4 flex items-start gap-2.5 text-sm text-[#DC2626]"
        >
          <AlertCircle className="h-5 w-5 text-[#DC2626] shrink-0 mt-0.5" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* 3단계: 정밀 검사 실행 CTA */}
      <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
        <button
          type="button"
          disabled={submitting || cancellationBlocked}
          onClick={() => void submitInspection()}
          className="w-full flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-6 py-4 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              17대 물딱지 정밀 X-ray 분석 중...
            </>
          ) : (
            <>
              <ShieldCheck className="h-5 w-5" />
              {isRegistryReady
                ? '개인정보 가림 확인 후 검사 시작 (요약 무료)'
                : '17대 정밀 X-ray 실행하기 (요약 무료)'}
            </>
          )}
        </button>
        <p className="text-center text-xs text-[#64748B]">
          검사 실행 및 입주권 탈락 사유·현장 확인 요약 보기까지는 무료입니다.
        </p>
      </div>

      {/* 모바일(390px) 하단 고정 Sticky Bottom CTA 바 */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E2E8F0] bg-white/95 backdrop-blur px-4 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          disabled={submitting || cancellationBlocked}
          onClick={() => void submitInspection()}
          className="w-full flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-4 py-3.5 text-sm font-extrabold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              17대 X-ray 분석 중...
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              {isRegistryReady
                ? '개인정보 가림 확인 후 검사 시작'
                : '17대 정밀 X-ray 실행하기 (요약 무료)'}
            </>
          )}
        </button>
      </div>

      {/* 3단계 진행 오버레이 */}
      {submitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-slate-900" />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  법원 등기부 × 구청 대장 정밀 대조 진행 중
                </h3>
                <p className="text-xs text-slate-500">
                  취소선 추출과 결정론적 법령·교차 검증 규칙을 분리 실행합니다.
                </p>
              </div>
            </div>
            <ol className="space-y-3 text-sm">
              {[
                { step: 1, label: '① 브라우저 로컬 PII 마스킹 전송' },
                { step: 2, label: '② 등기부 취소선·보존등기·권리 정밀 추출 중...' },
                { step: 3, label: '③ 법원×구청 교차 대조 및 서울시 조례 17대 규칙 대조 중...' },
              ].map((s) => {
                const done = progressStep > s.step;
                const active = progressStep === s.step;
                return (
                  <li
                    key={s.step}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 ${
                      active
                        ? 'bg-[#0F172A] text-white font-semibold'
                        : done
                          ? 'bg-[#F6F7F9] text-[#0F172A] font-medium'
                          : 'bg-slate-50 text-slate-400'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-[#0F172A] shrink-0" />
                    ) : active ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span>{s.label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}

      {/* Vision Sanity Check 확인 모달 */}
      {sanityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              등기부 추출 수치 1초 확인 (인식 오류 방지)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              등기부등본 원문 상태에 따라 아래 수치를 확인해 주세요. 수정 후 확정하시면 17대 규칙 대조에 정확히 반영됩니다.
            </p>
            <ul className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 space-y-1">
              {sanityModal.flags.map((f, idx) => (
                <li key={idx}>• {f.reason}</li>
              ))}
            </ul>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  현 소유자 취득일 (YYYY-MM-DD)
                </label>
                <input
                  type="text"
                  value={sanityModal.currentOwnerAcquiredDate}
                  onChange={(e) =>
                    setSanityModal({
                      ...sanityModal,
                      currentOwnerAcquiredDate: e.target.value,
                    })
                  }
                  placeholder="예: 2020-05-15"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  대지지분 (㎡)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={sanityModal.landShareM2}
                  onChange={(e) =>
                    setSanityModal({ ...sanityModal, landShareM2: e.target.value })
                  }
                  placeholder="예: 24.82"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSanityModal(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  const overrides = {
                    currentOwnerAcquiredDate:
                      sanityModal.currentOwnerAcquiredDate.trim() || null,
                    landShareM2: sanityModal.landShareM2
                      ? Number(sanityModal.landShareM2)
                      : null,
                    conversionDate: sanityModal.conversionDate.trim() || null,
                    skipSanityModal: true,
                  };
                  setSanityModal(null);
                  void submitInspection(overrides);
                }}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                확인 후 검사 완료하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InspectNewPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-500">
          정밀 검사 화면을 불러오는 중입니다...
        </div>
      }
    >
      <InspectNewContent />
    </Suspense>
  );
}
