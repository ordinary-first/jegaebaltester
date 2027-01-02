'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileUp,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import LocalPdfMaskUploader, {
  type GeneralBuildingMaskedBundle,
  type ManualLedgerUploadState,
} from '@/components/LocalPdfMaskUploader';
import BlindSpotQuestions, {
  type BlindSpotAnswers,
} from '@/components/BlindSpotQuestions';
import LockedReportMosaicView from '@/components/report/LockedReportMosaicView';
import type { LookupSuccessData } from '@/components/FreeLookupResultCard';
import type { LocalPdfMaskResult } from '@/lib/parsers/maskPiiClient';
import type { LockedReportDTO, ReportResponseDTO } from '@/lib/reports/paywallDto';
import { resolveTransferRestrictionPolicy } from '@/lib/rules/policies';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

interface SanityModalState {
  flags: Array<{ field: string; reason: string }>;
  currentOwnerAcquiredDate: string;
  landShareM2: string;
  conversionDate: string;
}

interface InlineLookupInspectionPanelProps {
  lookupData: LookupSuccessData;
  effectiveUnit: string;
  isUnitLocked: boolean;
}

export default function InlineLookupInspectionPanel({
  lookupData,
  effectiveUnit,
  isUnitLocked,
}: InlineLookupInspectionPanelProps) {
  const router = useRouter();
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const [uploaderOpen, setUploaderOpen] = useState(false);
  const [questionsOpen, setQuestionsOpen] = useState(false);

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
  const [lockedReportDto, setLockedReportDto] = useState<LockedReportDTO | null>(null);

  const isGeneralBuilding = Boolean(
    lookupData.building &&
      lookupData.building.source !== 'UNAVAILABLE' &&
      lookupData.building.isCollectiveBuilding === false
  );

  const showQ4 = Boolean(
    lookupData.zone &&
      resolveTransferRestrictionPolicy({
        projectLaw: lookupData.zone.projectLaw,
        currentStage: lookupData.zone.currentStage,
        isSpeculativeZone: lookupData.zone.isSpeculativeZone,
      }).isRestrictedNow
  );

  const showQ5 = Boolean(
    lookupData.zone &&
      lookupData.zone.projectLaw !== 'NON_REDEV' &&
      ['PROJECT_APPROVED', 'MGMT_DISPOSAL'].includes(lookupData.zone.currentStage)
  );

  const isRegistryReady = isGeneralBuilding
    ? Boolean(generalBundle.land && generalBundle.building)
    : Boolean(maskedPdf);

  async function submitInlineInspection(confirmedOverrides?: {
    currentOwnerAcquiredDate?: string | null;
    landShareM2?: number | null;
    conversionDate?: string | null;
    skipSanityModal?: boolean;
  }) {
    if (!useSampleDemo) {
      if (isGeneralBuilding && (!generalBundle.land || !generalBundle.building)) {
        setErrorMsg(
          '일반건축물(단독·다가구)은 토지 등기부등본 PDF와 건물 등기부등본 PDF 2장을 모두 올려주셔야 분리 취득 여부를 정확히 대조할 수 있습니다.'
        );
        return;
      }
      if (!isGeneralBuilding && !maskedPdf) {
        setErrorMsg(
          '등기부등본 PDF(열람 1,100원 · 말소사항 포함)를 먼저 올려주세요.'
        );
        return;
      }
      if (cancellationBlocked) {
        setErrorMsg(
          '현재 유효사항 등기부 경고 안내를 확인하시고 [말소사항 포함] PDF로 재업로드하거나 인지 체크박스에 동의해 주세요.'
        );
        return;
      }
    }

    setErrorMsg(null);
    setSubmitting(true);
    setProgressStep(1);
    trackFunnelEvent('inspect_start_view', {
      mode: 'lookup_inline',
      isGeneralBuilding,
      hasManualLedger: Boolean(manualLedger),
    });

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
          address: lookupData.parcel.fullAddress,
          unitName: isGeneralBuilding ? '' : effectiveUnit,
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

      const inspectJson = await res.json();
      if (!res.ok) {
        setErrorMsg(inspectJson.message ?? '정밀 진단 처리에 실패했습니다.');
        return;
      }

      if (inspectJson.requiresUserConfirmation && inspectJson.extractedPreview) {
        setSanityModal({
          flags: inspectJson.sanityCheck?.flags ?? [],
          currentOwnerAcquiredDate:
            inspectJson.extractedPreview.currentOwnerAcquiredDate ?? '',
          landShareM2:
            inspectJson.extractedPreview.landShareM2 !== null &&
            inspectJson.extractedPreview.landShareM2 !== undefined
              ? String(inspectJson.extractedPreview.landShareM2)
              : '',
          conversionDate: inspectJson.extractedPreview.conversionDate ?? '',
        });
        return;
      }

      if (inspectJson.reportId) {
        // 서버 사이드 보안 DTO를 조회해 같은 화면(/lookup) 아래에 즉시 모자이크 결과 확장
        const reportRes = await fetch(`/api/reports/${inspectJson.reportId}`, {
          cache: 'no-store',
        });
        if (!reportRes.ok) {
          router.push(`/report/${inspectJson.reportId}`);
          return;
        }
        const reportDto = (await reportRes.json()) as ReportResponseDTO;
        if (reportDto.isUnlocked) {
          router.push(`/report/${inspectJson.reportId}`);
          return;
        }
        setLockedReportDto(reportDto);
        setTimeout(() => {
          resultSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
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
    <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-5 space-y-5">
      {/* 무료 확장 안내 + 인라인 업로더 열기/접기 헤더 */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-[12px] border border-[#A7F3D0] bg-white px-3.5 py-3 space-y-1">
            <p className="font-extrabold text-[#047857]">
              무료 확장 · 이 화면에서 바로 서류 추가
            </p>
            <p className="text-[#334155] leading-relaxed">
              등기부(+필요 시 건축물대장) PDF를 올리면{' '}
              <strong className="text-[#111827]">17대 항목별 통과·주의·탈락 판정까지 무료</strong>로 바로 열립니다.
            </p>
          </div>
          <div className="rounded-[12px] border border-[#CBD5E1] bg-white px-3.5 py-3 space-y-1">
            <p className="font-extrabold text-[#111827] font-mono-num">
              유료 잠금 해제 · 단건 29,000원 (3건 패스 59,000원)
            </p>
            <p className="text-[#334155] leading-relaxed">
              모자이크된 <strong className="text-[#111827]">상세 판정 증거·취소선 판독</strong>과{' '}
              <strong className="text-[#111827]">자동화 불가 인적 사항 방어 키트(카톡·구청 대본·방어 특약)</strong> 전체 열람
            </p>
          </div>
        </div>

        {!uploaderOpen && !lockedReportDto && (
          <div className="space-y-3">
            {isUnitLocked && (
              <p className="text-xs font-semibold text-[#B45309]">
                ※ 위에서 내 동·호수를 먼저 선택해 두시면 전유부 용도·면적까지 더 정확하게 교차 대조됩니다.
              </p>
            )}
            <button
              type="button"
              data-testid="open-inline-uploader-btn"
              onClick={() => setUploaderOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <FileUp className="h-4 w-4 shrink-0" />
              <span>이 화면에 등기부·건축물대장 추가하고 17대 무료 판정 받기</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
              <Link
                href="/sample-report"
                className="inline-flex items-center gap-1 font-bold text-[#334155] underline underline-offset-4 hover:text-[#0F172A] transition-colors"
              >
                <span>유료 정밀 리포트에는 뭐가 나오나요? (실제 예시 보기)</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </Link>

              <Link
                href="/#pricing"
                className="inline-flex items-center gap-1 font-bold text-[#475569] hover:text-[#111827] transition-colors font-mono-num"
              >
                <span>임장 후보 3채 비교 · 3건 60일 패스 (건당 19,667원)</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* 인라인 업로더 섹션 (페이지 이탈 없이 같은 화면에서 등기부·건축물대장 추가) */}
      {uploaderOpen && (
        <div
          data-testid="inline-inspection-uploader"
          className="space-y-4 pt-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              <span>
                서류 추가 ({lookupData.parcel.fullAddress}
                {!isGeneralBuilding && effectiveUnit ? ` ${effectiveUnit}` : ''})
              </span>
            </p>
            <button
              type="button"
              onClick={() => setUploaderOpen(false)}
              className="text-xs font-semibold text-[#64748B] hover:text-[#111827] cursor-pointer"
            >
              업로더 접기
            </button>
          </div>

          <LocalPdfMaskUploader
            onMaskedReady={setMaskedPdf}
            isGeneralBuilding={isGeneralBuilding}
            onGeneralMaskedReady={setGeneralBundle}
            onManualLedgerReady={setManualLedger}
            onCancellationBlockedChange={setCancellationBlocked}
            useSampleDemo={useSampleDemo}
            onToggleSampleDemo={setUseSampleDemo}
            showManualLedgerHint={lookupData.requiresManualBuildingLedger}
            manualLedgerReason={lookupData.manualBuildingLedgerReason}
            onConfirmStartInspection={() => void submitInlineInspection()}
            submitting={submitting}
          />

          {/* 선택 입력 아코디언: 업로드 전 설문 마찰 제거 (기본 미확인으로 바로 검사 가능) */}
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setQuestionsOpen((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#334155]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#64748B]" />
                <span>
                  [선택] 이미 알고 있는 집주인·매수 조건 미리 입력하기 (다물권·갭투자·재당첨)
                </span>
              </div>
              {questionsOpen ? (
                <ChevronUp className="h-4 w-4 text-[#475569] shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#475569] shrink-0" />
              )}
            </button>
            {questionsOpen && (
              <div className="border-t border-[#E2E8F0] p-3 sm:p-4 bg-[#F8FAFC]">
                <BlindSpotQuestions
                  value={answers}
                  onChange={setAnswers}
                  showTransferExceptionQ4={showQ4}
                  showPriorOwnerApplicationQ5={showQ5}
                  projectLaw={lookupData.zone?.projectLaw ?? null}
                />
              </div>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-[12px] border border-red-200 bg-[#FEF2F2] px-4 py-3 flex items-start gap-2 text-xs font-semibold text-[#DC2626]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 무료 17대 진단 실행 버튼 */}
          <button
            type="button"
            disabled={submitting || (!useSampleDemo && (!isRegistryReady || cancellationBlocked))}
            onClick={() => void submitInlineInspection()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-5 py-4 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {progressStep === 1
                    ? '1/3 · 마스킹 등기부 취소선·날짜 분석 중...'
                    : progressStep === 2
                      ? '2/3 · 서울시 17대 법령·조례 자동 대조 중...'
                      : '3/3 · 항목별 판정 결과와 방어 키트 준비 중...'}
                </span>
              </>
            ) : (
              <>
                <span>17대 법령 무료 판정 바로 실행하기</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </>
            )}
          </button>
        </div>
      )}

      {/* 인라인 확장 결과: 17대 항목별 판정 + 상세 근거 모자이크 + 인적 사항 방어 키트 + 결제 박스 */}
      {lockedReportDto && (
        <div
          ref={resultSectionRef}
          className="pt-4 border-t-2 border-[#0F172A]/15 space-y-3"
        >
          <LockedReportMosaicView dto={lockedReportDto} inline />
        </div>
      )}

      {/* Sanity Check 확인 모달 */}
      {sanityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#111827]">
                등기부 숫자·날짜 1회 확인 요청
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                일부 날짜 또는 대지지분 인식 신뢰도가 낮아 정확도를 위해 한 번만 확인해 주세요.
              </p>
            </div>

            {sanityModal.flags.length > 0 && (
              <ul className="rounded-xl border border-amber-200 bg-[#FFFBEB] p-3 space-y-1 text-xs text-amber-950">
                {sanityModal.flags.map((f, idx) => (
                  <li key={`${f.field}-${idx}`}>· {f.reason}</li>
                ))}
              </ul>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#334155] mb-1">
                  현 소유자 등기 취득일 (YYYY-MM-DD, 선택)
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
                  placeholder="예: 2021-05-10"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold text-[#334155] mb-1">
                  대지지분 (㎡, 선택)
                </label>
                <input
                  type="text"
                  value={sanityModal.landShareM2}
                  onChange={(e) =>
                    setSanityModal({ ...sanityModal, landShareM2: e.target.value })
                  }
                  placeholder="예: 24.8"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold text-[#334155] mb-1">
                  다가구→다세대 전환일 (해당 시 YYYY-MM-DD)
                </label>
                <input
                  type="text"
                  value={sanityModal.conversionDate}
                  onChange={(e) =>
                    setSanityModal({ ...sanityModal, conversionDate: e.target.value })
                  }
                  placeholder="해당 없으면 비워두세요"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSanityModal(null)}
                className="rounded-lg border border-[#CBD5E1] px-4 py-2 text-xs font-bold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  const parsedArea = sanityModal.landShareM2.trim()
                    ? Number(sanityModal.landShareM2.trim())
                    : null;
                  const payload = {
                    currentOwnerAcquiredDate:
                      sanityModal.currentOwnerAcquiredDate.trim() || null,
                    landShareM2:
                      parsedArea !== null && !Number.isNaN(parsedArea) ? parsedArea : null,
                    conversionDate: sanityModal.conversionDate.trim() || null,
                    skipSanityModal: true,
                  };
                  setSanityModal(null);
                  void submitInlineInspection(payload);
                }}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
              >
                확인 후 진단 계속하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
