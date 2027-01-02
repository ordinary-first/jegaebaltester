'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
  X,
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
import type { BuildingHubSpec } from '@/lib/external/buildingHub';
import type { LocalPdfMaskResult } from '@/lib/parsers/maskPiiClient';
import type { LockedReportDTO, ReportResponseDTO } from '@/lib/reports/paywallDto';
import {
  buildPreliminary17Checklist,
  type PreliminaryRuleItem,
} from '@/lib/reports/preliminary17Checklist';
import { resolveTransferRestrictionPolicy } from '@/lib/rules/policies';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

interface SanityModalState {
  flags: Array<{ field: string; reason: string }>;
  currentOwnerAcquiredDate: string;
  landShareM2: string;
  conversionDate: string;
}

interface Progressive17ChecklistPanelProps {
  lookupData: LookupSuccessData;
  activeBuilding: BuildingHubSpec | null;
  effectiveUnit: string;
  isLedgerUnavailable: boolean;
  isUnitLocked: boolean;
}

export default function Progressive17ChecklistPanel({
  lookupData,
  activeBuilding,
  effectiveUnit,
  isLedgerUnavailable,
  isUnitLocked,
}: Progressive17ChecklistPanelProps) {
  const router = useRouter();
  const panelTopRef = useRef<HTMLDivElement | null>(null);

  // 서류 첨부 통합 모달 상태
  const [modalOpen, setModalOpen] = useState(false);
  const [modalFocusLabel, setModalFocusLabel] = useState<string | null>(null);
  const [modalOpenGuide, setModalOpenGuide] = useState(false);
  const [modalSessionKey, setModalSessionKey] = useState(0);
  const [questionsOpen, setQuestionsOpen] = useState(false);

  // 업로더 상태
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

  // ESC 키로 모달 닫기
  useEffect(() => {
    if (!modalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) {
        setModalOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, submitting]);

  const preliminary = buildPreliminary17Checklist({
    parcel: lookupData.parcel,
    zone: lookupData.zone,
    building: activeBuilding,
    isRoadParcelToheoje: lookupData.isRoadParcelToheoje,
    isUnassignedZone: lookupData.isUnassignedZone,
    isLedgerUnavailable,
    isUnitLocked,
  });

  const isGeneralBuilding = Boolean(
    activeBuilding &&
      activeBuilding.source !== 'UNAVAILABLE' &&
      activeBuilding.isCollectiveBuilding === false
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

  function openAttachModal(opts?: { focusLabel?: string; openGuide?: boolean }) {
    setErrorMsg(null);
    setModalFocusLabel(opts?.focusLabel ?? null);
    setModalOpenGuide(Boolean(opts?.openGuide));
    setModalSessionKey((k) => k + 1);
    setModalOpen(true);
  }

  async function submitInspection(confirmedOverrides?: {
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
      mode: 'lookup_progressive_modal',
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
        setModalOpen(false);
        setLockedReportDto(reportDto);
        setTimeout(() => {
          panelTopRef.current?.scrollIntoView({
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

  function renderAttachButton(item: PreliminaryRuleItem) {
    if (item.requiredDoc === 'NONE') return null;
    const label =
      item.requiredDoc === 'LEDGER'
        ? '건축물대장·등기부 첨부'
        : '등기부 첨부';
    return (
      <button
        type="button"
        onClick={() =>
          openAttachModal({
            focusLabel: item.title,
            openGuide: false,
          })
        }
        className="shrink-0 inline-flex items-center gap-1 rounded-[8px] border border-[#0F172A] bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#0F172A] hover:bg-[#0F172A] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        <FileUp className="h-3 w-3" />
        <span>{label}</span>
      </button>
    );
  }

  // 서류 첨부 및 17대 진단 완료 시: 같은 진단표 영역이 모자이크 리포트 + 인적 사항 방어 키트 + 결제 박스로 실시간 진화
  if (lockedReportDto) {
    return (
      <div
        ref={panelTopRef}
        className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-[#047857] inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            <span>첨부 서류 반영 완료 · 17대 항목별 판정이 모두 채워졌습니다</span>
          </p>
          <button
            type="button"
            onClick={() => openAttachModal({ openGuide: false })}
            className="text-xs font-bold text-[#475569] underline underline-offset-4 hover:text-[#111827] cursor-pointer"
          >
            서류 다시 첨부하기
          </button>
        </div>

        <LockedReportMosaicView dto={lockedReportDto} inline />
      </div>
    );
  }

  return (
    <div
      ref={panelTopRef}
      data-testid="progressive-17-checklist"
      className="border-t border-[#E2E8F0] bg-white p-5 space-y-5"
    >
      {/* 진단표 상단 진행 상태 바 (3단계 느낌 없이 바로 17대 체크리스트 진입) */}
      <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#111827]">
              <ShieldCheck className="h-4 w-4 text-[#0F172A]" />
              <span>이 집 17대 물딱지 X-ray 진단표 (무료)</span>
            </span>
            <span className="rounded-full bg-white border border-[#CBD5E1] px-2.5 py-0.5 text-[11px] font-bold text-[#334155] font-mono-num">
              자동 확인 {preliminary.autoCheckedCount}건 · 서류 필요 {preliminary.needsDocCount}건
            </span>
          </div>
          <p className="text-xs text-[#475569] leading-relaxed">
            주소·공공 대장으로 확인된 항목은 바로 보여드리고, 등기부가 필요한 항목은 서류를 첨부하면 이 표에서 즉시 채워집니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="open-attach-modal-btn"
            onClick={() => openAttachModal({ openGuide: false })}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0F172A] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>등기부 PDF 첨부</span>
          </button>
          <button
            type="button"
            onClick={() => openAttachModal({ openGuide: true })}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-bold text-[#334155] hover:border-[#0F172A] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>발급 방법 (1,100원)</span>
          </button>
        </div>
      </div>

      {/* 그룹 1: 주소·공공 대장에서 이미 감지된 주의·위험 항목 */}
      {preliminary.dangerAndWarnItems.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-[#DC2626] flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>지금 바로 확인된 주의 · 위험 항목 ({preliminary.dangerAndWarnItems.length}건)</span>
          </p>
          <ul className="space-y-2">
            {preliminary.dangerAndWarnItems.map((item) => {
              const isDanger = item.state === 'DANGER';
              return (
                <li
                  key={item.ruleId}
                  data-testid={`prelim-rule-${item.ruleId}`}
                  className={`rounded-[12px] border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 ${
                    isDanger
                      ? 'border-[#FCA5A5] bg-[#FEF2F2]/70'
                      : 'border-[#FCD34D] bg-[#FFFBEB]/70'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                          isDanger
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-[#D97706] text-white'
                        }`}
                      >
                        {item.badgeLabel}
                      </span>
                      <p className="text-xs sm:text-[13.5px] font-extrabold text-[#111827]">
                        {item.title}
                      </p>
                    </div>
                    <p className="text-xs text-[#334155] leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                  {renderAttachButton(item)}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* 그룹 2: 등기부·건축물대장 첨부가 필요한 항목 (항목 바로 옆에 첨부 버튼 배치) */}
      {preliminary.needsDocItems.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-[#0F172A] flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-[#475569]" />
            <span>등기부 · 건축물대장 첨부 시 즉시 판독되는 항목 ({preliminary.needsDocItems.length}건)</span>
          </p>
          <ul className="divide-y divide-[#E2E8F0] rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC]/60 overflow-hidden">
            {preliminary.needsDocItems.map((item) => (
              <li
                key={item.ruleId}
                data-testid={`prelim-rule-${item.ruleId}`}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 bg-white hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full border border-[#CBD5E1] bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-bold text-[#334155]">
                      {item.badgeLabel}
                    </span>
                    <p className="text-xs sm:text-[13px] font-extrabold text-[#111827]">
                      {item.title}
                    </p>
                  </div>
                  <p className="text-[11.5px] text-[#475569] leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                {renderAttachButton(item)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 그룹 3: 주소·공공 대장으로 이미 결격 없음 확인된 항목 */}
      {preliminary.clearItems.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-[#047857] flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>주소 · 공공 대장으로 1차 확인 완료 ({preliminary.clearItems.length}건)</span>
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {preliminary.clearItems.map((item) => (
              <li
                key={item.ruleId}
                data-testid={`prelim-rule-${item.ruleId}`}
                className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#111827] leading-snug">
                    {item.title}
                  </p>
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    {item.badgeLabel}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#475569] leading-relaxed">
                  {item.summary}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 하단 1줄 조용한 안내 (인적 사항 2건은 등기부 진단 완성 후 리포트와 함께 제공) */}
      <p className="text-[11.5px] text-[#64748B] leading-relaxed pt-1 border-t border-[#F1F5F9]">
        ※ 등기부를 첨부해 위 공부 항목 판정이 완료되면, 등기부로 알 수 없는 인적 사항 {preliminary.deferredHumanCount}건(집주인 다물권자 · 5년 재당첨) 확인 방법과 상세 판정 결과가 이 화면에 이어서 열립니다.
      </p>

      {/* 통합 서류 첨부 & 인터넷등기소 1,100원 발급 가이드 모달 */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="등기부등본 및 건축물대장 PDF 첨부"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setModalOpen(false);
            }
          }}
        >
          <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden">
            {/* 모달 상단 헤더 */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 shrink-0">
              <div className="space-y-1 min-w-0">
                <p className="text-sm sm:text-base font-extrabold text-[#111827] flex items-center gap-1.5">
                  <FileUp className="h-4 w-4 text-[#0F172A] shrink-0" />
                  <span>등기부 · 건축물대장 PDF 첨부 (17대 무료 판정 채우기)</span>
                </p>
                <p className="text-xs text-[#475569] truncate">
                  {lookupData.parcel.fullAddress}
                  {!isGeneralBuilding && effectiveUnit ? ` ${effectiveUnit}` : ''}
                  {modalFocusLabel ? ` · 확인 항목: ${modalFocusLabel}` : ''}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                aria-label="첨부 창 닫기"
                className="rounded-lg p-1.5 text-[#475569] hover:bg-[#E2E8F0] hover:text-[#111827] cursor-pointer disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 모달 본문 (스크롤 영역) */}
            <div className="overflow-y-auto px-5 py-4 space-y-4">
              {isUnitLocked && (
                <div className="rounded-[10px] border border-amber-200 bg-[#FFFBEB] px-3.5 py-2.5 text-xs font-semibold text-amber-950">
                  ※ 아직 동·호수가 선택되지 않았습니다. 첨부 후 진단하거나 창을 닫고 위에서 내 호수를 먼저 선택하면 전유부 용도·면적까지 더 정확하게 대조됩니다.
                </div>
              )}

              <LocalPdfMaskUploader
                key={modalSessionKey}
                defaultIrosOpen={modalOpenGuide}
                onMaskedReady={setMaskedPdf}
                isGeneralBuilding={isGeneralBuilding}
                onGeneralMaskedReady={setGeneralBundle}
                onManualLedgerReady={setManualLedger}
                onCancellationBlockedChange={setCancellationBlocked}
                useSampleDemo={useSampleDemo}
                onToggleSampleDemo={setUseSampleDemo}
                showManualLedgerHint={lookupData.requiresManualBuildingLedger}
                manualLedgerReason={lookupData.manualBuildingLedgerReason}
                onConfirmStartInspection={() => void submitInspection()}
                submitting={submitting}
              />

              {/* 선택 입력: 이미 알고 있는 집주인·매수 조건 (기본 접힘) */}
              <div className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuestionsOpen((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#334155]">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>[선택] 이미 알고 있는 집주인·매수 조건 함께 입력하기</span>
                  </span>
                  {questionsOpen ? (
                    <ChevronUp className="h-4 w-4 text-[#475569] shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#475569] shrink-0" />
                  )}
                </button>
                {questionsOpen && (
                  <div className="border-t border-[#E2E8F0] p-3 bg-[#F8FAFC]">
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
            </div>

            {/* 모달 하단 고정 실행 푸터 */}
            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="rounded-[10px] border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-bold text-[#475569] hover:border-[#0F172A] cursor-pointer disabled:opacity-50"
              >
                닫기
              </button>
              <button
                type="button"
                disabled={
                  submitting || (!useSampleDemo && (!isRegistryReady || cancellationBlocked))
                }
                onClick={() => void submitInspection()}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#0F172A] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      {progressStep === 1
                        ? '1/3 · 등기부 취소선·날짜 분석 중...'
                        : progressStep === 2
                          ? '2/3 · 17대 법령 자동 대조 중...'
                          : '3/3 · 진단표 채우는 중...'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>첨부 완료 · 17대 진단표 채우기 (무료)</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sanity Check 확인 모달 */}
      {sanityModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/65 p-4">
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
                  void submitInspection(payload);
                }}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
              >
                확인 후 진단표 채우기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
