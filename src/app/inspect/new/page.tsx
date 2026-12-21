'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import LocalPdfMaskUploader from '@/components/LocalPdfMaskUploader';
import BlindSpotQuestions, {
  type BlindSpotAnswers,
} from '@/components/BlindSpotQuestions';
import MultiOwnerStoryCard from '@/components/MultiOwnerStoryCard';
import type { LocalPdfMaskResult } from '@/lib/parsers/maskPiiClient';
import type { LookupSuccessData } from '@/components/FreeLookupResultCard';

interface SanityModalState {
  flags: Array<{ field: string; reason: string }>;
  currentOwnerAcquiredDate: string;
  landShareM2: string;
  conversionDate: string;
}

function InspectNewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [address, setAddress] = useState(
    searchParams.get('address') ?? '서울특별시 영등포구 신길동 113-5'
  );
  const [unitName, setUnitName] = useState(searchParams.get('unitName') ?? '401호');
  const [editingAddress, setEditingAddress] = useState(!searchParams.get('address'));
  const [lookupMeta, setLookupMeta] = useState<LookupSuccessData | null>(null);

  const [maskedPdf, setMaskedPdf] = useState<LocalPdfMaskResult | null>(null);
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
    if (!address.trim()) return;
    let active = true;
    fetch('/api/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address, unitName }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && 'parcel' in data) {
          setLookupMeta(data as LookupSuccessData);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [address, unitName]);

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

  async function submitInspection(confirmedOverrides?: {
    currentOwnerAcquiredDate?: string | null;
    landShareM2?: number | null;
    conversionDate?: string | null;
    skipSanityModal?: boolean;
  }) {
    if (!maskedPdf && !useSampleDemo) {
      setErrorMsg(
        '등기부등본 PDF를 업로드하거나 우측 상단의 [PDF 없이 샘플 체험]을 선택해 주세요.'
      );
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    setProgressStep(1);

    const t2 = setTimeout(() => setProgressStep(2), 600);
    const t3 = setTimeout(() => setProgressStep(3), 1600);

    try {
      const res = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address,
          unitName,
          maskedImages: maskedPdf ? maskedPdf.pages.map((p) => p.dataUrl) : [],
          nonPiiAuditTokens: maskedPdf ? maskedPdf.nonPiiAuditTokens : [],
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
        router.push(`/report/${data.reportId}`);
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
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-28 md:py-8 space-y-6">
      {/* 상단 대상 물건 요약 바 */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <MapPin className="h-5 w-5 text-slate-900 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-slate-500">정밀 검사 대상 물건</p>
            {editingAddress ? (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="서울특별시 영등포구 신길동 113-5"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm w-full sm:w-72"
                />
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="401호"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm w-full sm:w-28"
                />
              </div>
            ) : (
              <p className="text-sm sm:text-base font-bold text-slate-900">
                {address} {unitName}
              </p>
            )}
            {lookupMeta?.zone && (
              <p className="text-xs text-slate-500 tabular-nums">
                {lookupMeta.zone.zoneName} · 권리산정기준일{' '}
                {lookupMeta.zone.rightsCutoffDate ?? '미고시'}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditingAddress((v) => !v)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {editingAddress ? '주소 확정' : '주소 변경'}
          </button>
          <Link
            href="/"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            1차 조회로
          </Link>
        </div>
      </div>

      {/* Step 1: 로컬 PII 마스킹 업로더 */}
      <LocalPdfMaskUploader
        onMaskedReady={setMaskedPdf}
        useSampleDemo={useSampleDemo}
        onToggleSampleDemo={setUseSampleDemo}
        showManualLedgerHint={lookupMeta?.requiresManualBuildingLedger}
        manualLedgerReason={lookupMeta?.manualBuildingLedgerReason}
      />

      {/* 5초 이해 초보자 스토리 카드 (왜 집주인의 숨은 집을 확인해야 하는가) */}
      <MultiOwnerStoryCard defaultOpen={false} compact />

      {/* Step 2: 사각지대 3~5문항 */}
      <BlindSpotQuestions
        value={answers}
        onChange={setAnswers}
        showTransferExceptionQ4={showQ4}
        showPriorOwnerApplicationQ5={showQ5}
      />

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 flex items-start gap-2.5 text-sm text-red-700"
        >
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Step 3: 정밀 검사 실행 CTA */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <button
          type="button"
          disabled={submitting}
          onClick={() => void submitInspection()}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-4 text-sm sm:text-base font-extrabold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              17대 물딱지 정밀 X-ray 분석 중...
            </>
          ) : (
            <>
              <ShieldCheck className="h-5 w-5" />
              17대 정밀 X-ray 실행하기 (요약 무료)
            </>
          )}
        </button>
        <p className="text-center text-xs text-slate-500">
          검사 실행 및 종합 위험 등급·적발 건수 요약 확인까지는 무료입니다.
        </p>
      </div>

      {/* 모바일(390px) 하단 고정 Sticky Bottom CTA 바 */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur px-4 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          disabled={submitting}
          onClick={() => void submitInspection()}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-3.5 text-sm font-extrabold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              17대 X-ray 분석 중...
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              17대 정밀 X-ray 실행하기 (요약 무료)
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
                  17대 정밀 X-ray 판독 진행 중
                </h3>
                <p className="text-xs text-slate-500">
                  취소선 판독과 결정론적 법령 룰(v2.0) 대조를 분리 실행합니다.
                </p>
              </div>
            </div>
            <ol className="space-y-3 text-sm">
              {[
                { step: 1, label: '① 브라우저 로컬 PII 마스킹 전송' },
                { step: 2, label: '② 등기부 취소선·보존등기·권리 Vision 정밀 판독 중...' },
                { step: 3, label: '③ 서울시 조례 5대 부칙 & 17대 룰셋(v2.0) 대조 중...' },
              ].map((s) => {
                const done = progressStep > s.step;
                const active = progressStep === s.step;
                return (
                  <li
                    key={s.step}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 ${
                      active
                        ? 'bg-slate-900 text-white font-semibold'
                        : done
                          ? 'bg-emerald-50 text-emerald-800 font-medium'
                          : 'bg-slate-50 text-slate-400'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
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
              등기부 추출 수치 1초 확인 (오파싱 방지)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              등기부등본 원문 스캔 상태에 따라 아래 수치를 확인해 주세요. 수정 후 확정하시면 17대 룰셋 판정에 정확히 반영됩니다.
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
