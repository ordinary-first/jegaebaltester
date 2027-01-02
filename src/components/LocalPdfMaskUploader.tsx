'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  FileUp,
  Loader2,
  Lock,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  maskPdfLocallyInBrowser,
  SCAN_PDF_BLOCKED_CODE,
  type LocalPdfMaskResult,
} from '@/lib/parsers/maskPiiClient';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';
import IrosVisualGuide from '@/components/IrosVisualGuide';

const PDF_REQUEST_KAKAO_TEXT =
  '소장님, 오늘 본 매물 긍정적으로 검토 중입니다. 가족들과 같이 확인해보려고 하는데, 최신 등기부등본 PDF 파일(말소사항 포함) 하나만 카톡으로 보내주실 수 있을까요?';

const SCAN_PDF_BLOCKED_MESSAGE =
  "스캔·사진으로 저장된 PDF는 개인정보 자동 마스킹이 불가능해 보안상 업로드가 차단됩니다. 인터넷등기소(iros.go.kr)에서 '열람(1,100원) → PDF 저장'으로 내려받은 전자 원본 파일을 올려주세요.";

export interface GeneralBuildingMaskedBundle {
  land: LocalPdfMaskResult | null;
  building: LocalPdfMaskResult | null;
  ownerNameHashMatch: boolean | null;
}

export interface ManualLedgerUploadState {
  fileName: string;
  result: LocalPdfMaskResult;
}

interface LocalPdfMaskUploaderProps {
  onMaskedReady: (result: LocalPdfMaskResult | null) => void;
  isGeneralBuilding?: boolean;
  onGeneralMaskedReady?: (bundle: GeneralBuildingMaskedBundle) => void;
  onManualLedgerReady?: (ledger: ManualLedgerUploadState | null) => void;
  onCancellationBlockedChange?: (blocked: boolean) => void;
  useSampleDemo?: boolean;
  onToggleSampleDemo?: (enabled: boolean) => void;
  showManualLedgerHint?: boolean;
  manualLedgerReason?: string | null;
  onConfirmStartInspection?: () => void;
  submitting?: boolean;
  defaultIrosOpen?: boolean;
}

function formatMaskError(err: unknown): { message: string; isScanBlocked: boolean } {
  if (err instanceof Error && err.message === SCAN_PDF_BLOCKED_CODE) {
    return { message: SCAN_PDF_BLOCKED_MESSAGE, isScanBlocked: true };
  }
  return {
    message:
      err instanceof Error
        ? err.message
        : 'PDF 로컬 렌더링에 실패했습니다. 인터넷등기소 열람용 PDF 파일인지 확인해 주세요.',
    isScanBlocked: false,
  };
}

export default function LocalPdfMaskUploader({
  onMaskedReady,
  isGeneralBuilding = false,
  onGeneralMaskedReady,
  onManualLedgerReady,
  onCancellationBlockedChange,
  useSampleDemo = false,
  onToggleSampleDemo,
  showManualLedgerHint,
  manualLedgerReason,
  onConfirmStartInspection,
  submitting = false,
  defaultIrosOpen = true,
}: LocalPdfMaskUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const landInputRef = useRef<HTMLInputElement | null>(null);
  const buildingInputRef = useRef<HTMLInputElement | null>(null);
  const ledgerInputRef = useRef<HTMLInputElement | null>(null);

  // 집합건물 단일 슬롯 상태
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [maskResult, setMaskResult] = useState<LocalPdfMaskResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  // 일반건축물(단독·다가구) 2슬롯 상태 (토지 + 건물)
  const [landProcessing, setLandProcessing] = useState(false);
  const [landResult, setLandResult] = useState<LocalPdfMaskResult | null>(null);
  const [landFileName, setLandFileName] = useState<string | null>(null);
  const [bldgProcessing, setBldgProcessing] = useState(false);
  const [bldgResult, setBldgResult] = useState<LocalPdfMaskResult | null>(null);
  const [bldgFileName, setBldgFileName] = useState<string | null>(null);

  // 정부24 건축물대장 PDF 보조 업로드 슬롯 상태
  const [ledgerProcessing, setLedgerProcessing] = useState(false);
  const [ledgerUpload, setLedgerUpload] = useState<ManualLedgerUploadState | null>(null);
  const [ledgerError, setLedgerError] = useState<{ message: string; isScanBlocked: boolean } | null>(
    null
  );

  // 말소사항 미포함 경고 인지 체크박스
  const [cancellationAck, setCancellationAck] = useState(false);

  const [errorState, setErrorState] = useState<{ message: string; isScanBlocked: boolean } | null>(
    null
  );
  const [pdfRequestCopied, setPdfRequestCopied] = useState(false);
  const [irosOpen, setIrosOpen] = useState(defaultIrosOpen);

  // PDF 업로드가 완료되면 화면이 깔끔해지도록 발급 가이드를 자동으로 접음
  useEffect(() => {
    const done = isGeneralBuilding ? Boolean(landResult && bldgResult) : Boolean(maskResult);
    if (done) {
      setIrosOpen(false);
    }
  }, [isGeneralBuilding, landResult, bldgResult, maskResult]);

  // 말소사항 미포함 여부 집계 (단일 슬롯 또는 일반건축물 2슬롯 중 하나라도 미포함 시 경고)
  const hasCancellationWarning = isGeneralBuilding
    ? Boolean(
        (landResult && !landResult.isCancellationIncluded) ||
          (bldgResult && !bldgResult.isCancellationIncluded)
      )
    : Boolean(maskResult && !maskResult.isCancellationIncluded);

  const isBlockedByCancellation = hasCancellationWarning && !cancellationAck;

  useEffect(() => {
    onCancellationBlockedChange?.(isBlockedByCancellation);
  }, [isBlockedByCancellation, onCancellationBlockedChange]);

  // 일반건축물 토지·건물 소유자 로컬 해시 비교 (실명 미전송)
  const ownerNameHashMatch: boolean | null =
    landResult?.ownerNamesSha256 && bldgResult?.ownerNamesSha256
      ? landResult.ownerNamesSha256 === bldgResult.ownerNamesSha256
      : null;

  function notifyGeneralBundle(
    nextLand: LocalPdfMaskResult | null,
    nextBldg: LocalPdfMaskResult | null
  ) {
    const match =
      nextLand?.ownerNamesSha256 && nextBldg?.ownerNamesSha256
        ? nextLand.ownerNamesSha256 === nextBldg.ownerNamesSha256
        : null;
    onGeneralMaskedReady?.({
      land: nextLand,
      building: nextBldg,
      ownerNameHashMatch: match,
    });
  }

  async function handleCopyPdfRequest() {
    try {
      await navigator.clipboard.writeText(PDF_REQUEST_KAKAO_TEXT);
      setPdfRequestCopied(true);
      setTimeout(() => setPdfRequestCopied(false), 2500);
    } catch {
      // 클립보드 미지원 환경 무시
    }
  }

  async function handleFileSelect(file: File) {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorState({
        message: '등기부등본 PDF 파일(.pdf)만 업로드할 수 있습니다.',
        isScanBlocked: false,
      });
      return;
    }

    setErrorState(null);
    setCancellationAck(false);
    setProcessing(true);
    setProgressText('내 브라우저에서 주민번호·성명 자동 마스킹 중...');
    setFileName(file.name);
    onToggleSampleDemo?.(false);

    const startedAt = Date.now();
    try {
      const masked = await maskPdfLocallyInBrowser(
        file,
        (curr, total) => {
          setProgressText(
            `내 브라우저에서 주민번호·성명 자동 마스킹 중... (${curr}/${total} 페이지)`
          );
        },
        { documentKind: 'REGISTRY' }
      );
      const elapsed = Date.now() - startedAt;
      if (elapsed < 700) {
        await new Promise((resolve) => setTimeout(resolve, 700 - elapsed));
      }
      setMaskResult(masked);
      onMaskedReady(masked);
      trackFunnelEvent('pdf_upload_masked', {
        pageCount: masked.processedPages,
        maskedRegions: masked.totalMaskedPiiCount,
        isCancellationIncluded: masked.isCancellationIncluded,
      });
    } catch (err) {
      setMaskResult(null);
      setFileName(null);
      onMaskedReady(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setErrorState(formatMaskError(err));
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  }

  async function handleGeneralSlotSelect(slot: 'land' | 'building', file: File) {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorState({
        message: '등기부등본 PDF 파일(.pdf)만 업로드할 수 있습니다.',
        isScanBlocked: false,
      });
      return;
    }

    setErrorState(null);
    setCancellationAck(false);
    onToggleSampleDemo?.(false);

    if (slot === 'land') {
      setLandProcessing(true);
      setLandFileName(file.name);
    } else {
      setBldgProcessing(true);
      setBldgFileName(file.name);
    }

    try {
      const masked = await maskPdfLocallyInBrowser(file, undefined, {
        documentKind: 'REGISTRY',
      });
      if (slot === 'land') {
        setLandResult(masked);
        notifyGeneralBundle(masked, bldgResult);
      } else {
        setBldgResult(masked);
        notifyGeneralBundle(landResult, masked);
      }
      trackFunnelEvent('pdf_upload_masked', {
        slot,
        pageCount: masked.processedPages,
        maskedRegions: masked.totalMaskedPiiCount,
      });
    } catch (err) {
      if (slot === 'land') {
        setLandResult(null);
        setLandFileName(null);
        notifyGeneralBundle(null, bldgResult);
        if (landInputRef.current) landInputRef.current.value = '';
      } else {
        setBldgResult(null);
        setBldgFileName(null);
        notifyGeneralBundle(landResult, null);
        if (buildingInputRef.current) buildingInputRef.current.value = '';
      }
      setErrorState(formatMaskError(err));
    } finally {
      if (slot === 'land') setLandProcessing(false);
      else setBldgProcessing(false);
    }
  }

  async function handleManualLedgerSelect(file: File) {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setLedgerError({
        message: '정부24 건축물대장 PDF 파일(.pdf)만 업로드할 수 있습니다.',
        isScanBlocked: false,
      });
      return;
    }
    setLedgerError(null);
    setLedgerProcessing(true);
    try {
      const masked = await maskPdfLocallyInBrowser(file, undefined, {
        documentKind: 'BUILDING_LEDGER',
      });
      const next: ManualLedgerUploadState = { fileName: file.name, result: masked };
      setLedgerUpload(next);
      onManualLedgerReady?.(next);
    } catch (err) {
      setLedgerUpload(null);
      onManualLedgerReady?.(null);
      if (ledgerInputRef.current) ledgerInputRef.current.value = '';
      setLedgerError(formatMaskError(err));
    } finally {
      setLedgerProcessing(false);
    }
  }

  function handleReset() {
    setMaskResult(null);
    setFileName(null);
    setCancellationAck(false);
    setErrorState(null);
    onMaskedReady(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleGeneralReset(slot: 'land' | 'building') {
    setErrorState(null);
    setCancellationAck(false);
    if (slot === 'land') {
      setLandResult(null);
      setLandFileName(null);
      notifyGeneralBundle(null, bldgResult);
      if (landInputRef.current) landInputRef.current.value = '';
    } else {
      setBldgResult(null);
      setBldgFileName(null);
      notifyGeneralBundle(landResult, null);
      if (buildingInputRef.current) buildingInputRef.current.value = '';
    }
  }

  const isGeneralReady = Boolean(landResult && bldgResult);

  return (
    <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
            1단계 · 등기부 PDF 로컬 마스킹 업로드
          </p>
          {isGeneralBuilding && (
            <span
              data-testid="general-building-badge"
              className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-bold text-[#0F172A]"
            >
              <Building2 className="h-3 w-3" />
              일반건축물(단독·다가구) · 토지+건물 2슬롯
            </span>
          )}
        </div>
        <h2 className="text-base sm:text-lg font-extrabold text-[#111827]">
          {isGeneralBuilding
            ? '토지·건물 등기부등본 PDF 2장 업로드 (말소사항 포함 권장)'
            : '등기부등본 PDF 1장 업로드 (말소사항 포함 권장)'}
        </h2>
      </div>

      {/* 초보자 필수 준비 안내 3열 카드 (항상 노출 · 새창 바로가기 포함) */}
      <div className="rounded-[12px] border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs sm:text-[13px] font-extrabold text-[#111827]">
              등기부등본 PDF, 처음 떼시나요? 딱 3가지만 지켜서 받으세요
            </p>
            <p className="text-[11.5px] text-[#475569]">
              회원가입 없이 1분 만에 끝납니다. 아래 PC·모바일 화면 이미지 가이드를 보면서 그대로 따라 하세요.
            </p>
          </div>
          <a
            href="https://www.iros.go.kr"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-[9px] bg-[#1D4ED8] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
          >
            <span>인터넷등기소(iros.go.kr) 새창 열기</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          {/* 규칙 1: 어디서 · 몇 통 */}
          <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-3 space-y-1">
            <p className="text-[11px] font-extrabold text-[#1D4ED8]">① 어디서 · 몇 통 받나요?</p>
            <p className="font-extrabold text-[#111827]">
              {isGeneralBuilding
                ? '단독·다가구: 토지+건물 2통 (2,200원)'
                : '빌라·아파트: 집합건물 1통 (1,100원)'}
            </p>
            <p className="text-[11.5px] text-[#475569] leading-relaxed">
              {isGeneralBuilding
                ? '인터넷등기소 [부동산 열람·발급] → 비회원 로그인 → 같은 주소의 [토지]와 [건물] 2개를 모두 선택하세요.'
                : '인터넷등기소 [부동산 열람·발급] → 비회원 로그인(휴대폰번호+4자리 비번) → 내 동·호수 1통만 선택하세요.'}
            </p>
          </div>

          {/* 규칙 2: 열람 O / 발급 X */}
          <div className="rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2]/60 p-3 space-y-1">
            <p className="text-[11px] font-extrabold text-[#DC2626]">② 용도 선택 (가장 많이 실수!)</p>
            <p className="font-extrabold text-[#111827]">
              발급(1,400원) ❌ → <span className="text-[#DC2626]">열람(1,100원) ✅</span>
            </p>
            <p className="text-[11.5px] text-[#7F1D1D] leading-relaxed">
              <strong>발급(출력)</strong>은 은행 종이 제출용이라 PDF 저장이 막히고 300원 더 비쌉니다. 반드시 <strong>[열람]</strong>으로 받아 PDF로 저장하세요.
            </p>
          </div>

          {/* 규칙 3: 말소사항 포함 O / 추가사항 X */}
          <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-3 space-y-1">
            <p className="text-[11px] font-extrabold text-[#0F172A]">③ 옵션 체크 정답</p>
            <p className="font-extrabold text-[#111827]">
              <span className="text-[#DC2626]">말소사항 포함 ✅</span> · 추가사항 미체크
            </p>
            <p className="text-[11.5px] text-[#475569] leading-relaxed">
              과거 압류·임차권·전환 취소선 확인을 위해 <strong>[말소사항 포함]</strong> 필수! 공동담보·매매목록·영구보존문서는 빈칸 그대로 넘어가세요.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px]">
          <span className="text-[#475569] font-medium">
            <Lock className="inline h-3.5 w-3.5 text-[#0F172A] mr-1 -mt-0.5" />
            올리신 PDF는 내 브라우저에서 주민번호·성명을 즉시 가린 뒤 분석하며 원본은 서버에 저장되지 않습니다.
          </span>
          <a
            href="#iros-step-guide"
            onClick={() => setIrosOpen(true)}
            className="font-extrabold text-[#DC2626] underline underline-offset-4 hover:text-[#991B1B] whitespace-nowrap"
          >
            PC·모바일 화면 이미지 따라하기 ↓
          </a>
        </div>
      </div>

      {/* 핵심 블록 1: 업로드 영역 (일반건축물 2슬롯 vs 집합건물 1슬롯) */}
      <div id="pdf-upload-zone" className="scroll-mt-20">
      {useSampleDemo ? (
        <div className="rounded-[14px] border border-[#CBD5E1] bg-[#F8FAFC] p-5 flex flex-col justify-center space-y-2 text-sm text-[#334155]">
          <div className="flex items-center justify-between gap-2">
            <p className="font-extrabold text-[#111827] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#0F172A]" />
              30초 샘플 등기부 체험 모드가 선택되었습니다
            </p>
            <button
              type="button"
              onClick={() => onToggleSampleDemo?.(false)}
              className="text-xs font-bold text-[#64748B] hover:text-[#111827] underline cursor-pointer"
            >
              해제
            </button>
          </div>
          <p className="text-xs text-[#475569] leading-relaxed">
            실제 PDF를 준비하기 전에 17대 물딱지 X-ray 리포트와 2단계 집주인 방어 키트 전체 흐름을 바로 체험할 수 있습니다. 하단 실행 버튼을 눌러 결과를 확인하세요.
          </p>
        </div>
      ) : isGeneralBuilding ? (
        <div data-testid="general-two-slot-uploader" className="space-y-3">
          <p className="text-xs text-[#475569] leading-relaxed">
            단독·다가구 등 일반건축물은 토지와 건물 등기부가 분리되어 있습니다. 두 등기부를 모두 올리면 브라우저에서 소유자 일치 여부를 실명 전송 없이 자동 대조해 토지·건물 분리 취득(현금청산) 위험을 바로 잡아냅니다.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* 슬롯 1: 토지 등기부등본 */}
            <div className="rounded-[14px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/80 p-4 space-y-2.5">
              <input
                ref={landInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleGeneralSlotSelect('land', f);
                }}
                className="hidden"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#111827]">
                  슬롯 1 (필수) · 토지 등기부등본 PDF
                </span>
                {landResult && (
                  <button
                    type="button"
                    onClick={() => handleGeneralReset('land')}
                    className="text-[11px] font-semibold text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                  >
                    변경
                  </button>
                )}
              </div>
              {landProcessing ? (
                <div className="flex items-center gap-2 py-4 text-xs font-bold text-[#0F172A]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>토지 등기부 로컬 마스킹 중...</span>
                </div>
              ) : landResult ? (
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 space-y-1 text-xs">
                  <p className="font-bold text-[#111827] flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#0F172A] shrink-0" />
                    <span className="truncate">{landFileName}</span>
                  </p>
                  <p className="text-[11px] text-[#64748B] font-mono-num">
                    개인정보 {landResult.totalMaskedPiiCount}건 가림 · {landResult.processedPages}페이지
                  </p>
                </div>
              ) : (
                <div className="space-y-2 py-2">
                  <p className="text-[11.5px] text-[#64748B]">
                    말소사항 포함 전자 원본 PDF를 올려주세요.
                  </p>
                  <button
                    type="button"
                    onClick={() => landInputRef.current?.click()}
                    className="w-full rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    토지 등기부등본 PDF 선택
                  </button>
                </div>
              )}
            </div>

            {/* 슬롯 2: 건물 등기부등본 */}
            <div className="rounded-[14px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/80 p-4 space-y-2.5">
              <input
                ref={buildingInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleGeneralSlotSelect('building', f);
                }}
                className="hidden"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#111827]">
                  슬롯 2 (필수) · 건물 등기부등본 PDF
                </span>
                {bldgResult && (
                  <button
                    type="button"
                    onClick={() => handleGeneralReset('building')}
                    className="text-[11px] font-semibold text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                  >
                    변경
                  </button>
                )}
              </div>
              {bldgProcessing ? (
                <div className="flex items-center gap-2 py-4 text-xs font-bold text-[#0F172A]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>건물 등기부 로컬 마스킹 중...</span>
                </div>
              ) : bldgResult ? (
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 space-y-1 text-xs">
                  <p className="font-bold text-[#111827] flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#0F172A] shrink-0" />
                    <span className="truncate">{bldgFileName}</span>
                  </p>
                  <p className="text-[11px] text-[#64748B] font-mono-num">
                    개인정보 {bldgResult.totalMaskedPiiCount}건 가림 · {bldgResult.processedPages}페이지
                  </p>
                </div>
              ) : (
                <div className="space-y-2 py-2">
                  <p className="text-[11.5px] text-[#64748B]">
                    말소사항 포함 전자 원본 PDF를 올려주세요.
                  </p>
                  <button
                    type="button"
                    onClick={() => buildingInputRef.current?.click()}
                    className="w-full rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    건물 등기부등본 PDF 선택
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 토지·건물 소유자 해시 불일치 즉시 경고 */}
          {ownerNameHashMatch === false && (
            <div
              role="alert"
              className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-xs font-bold text-[#DC2626] leading-relaxed"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                토지·건물 소유자 불일치 감지: 토지 등기부와 건물 등기부의 현 소유자가 다르게 감지되었습니다. 도시정비법 제77조 토지·건축물 분리 취득(입주권 탈락 사유) 규칙이 자동 반영됩니다.
              </span>
            </div>
          )}

          {isGeneralReady && onConfirmStartInspection && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <p className="text-xs text-[#475569]">
                토지·건물 등기부 2종의 개인정보 마스킹이 완료되었습니다.
              </p>
              <button
                type="button"
                disabled={submitting || isBlockedByCancellation}
                onClick={onConfirmStartInspection}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0F172A] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    17대 대조 진행 중...
                  </>
                ) : (
                  <>
                    <span>개인정보 가림 확인 후 검사 시작</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      ) : !maskResult ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) void handleFileSelect(f);
          }}
          className="w-full rounded-[14px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/70 px-6 py-9 sm:py-10 text-center hover:border-[#0F172A] hover:bg-[#F8FAFC] transition-colors flex flex-col items-center justify-center"
        >
          <input
            ref={fileInputRef}
            data-testid="registry-pdf-input"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileSelect(f);
            }}
            className="hidden"
          />

          {processing ? (
            <div className="w-full max-w-sm flex flex-col items-center gap-3 py-2">
              <Loader2 className="h-7 w-7 animate-spin text-[#0F172A]" />
              <p className="text-sm font-extrabold text-[#0F172A]">{progressText}</p>
              <div className="w-full rounded-lg border border-[#E5E7EB] bg-white p-3.5 text-left space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#64748B] font-semibold">소유자 성명</span>
                  <span className="inline-block h-3.5 w-24 rounded-xs bg-[#0F172A] animate-pulse" />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#64748B] font-semibold">주민등록번호</span>
                  <span className="inline-block h-3.5 w-32 rounded-xs bg-[#0F172A] animate-pulse" />
                </div>
                <p className="text-[11px] font-semibold text-[#475569] flex items-center gap-1 pt-0.5">
                  <Lock className="h-3 w-3 text-[#0F172A]" />
                  원본 PDF는 서버에 전송되지 않습니다
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-white border border-[#E5E7EB] text-[#0F172A]">
                <FileUp className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-bold text-[#0F172A]">
                  등기부등본 PDF 파일을 여기에 끌어다 놓거나 선택하세요
                </p>
                <p className="text-xs text-[#64748B] font-mono-num">
                  최대 15페이지 · 브라우저 Canvas 200 DPI 자동 마스킹 · 원본 미저장
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 rounded-lg bg-[#0F172A] px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 cursor-pointer transition-colors"
              >
                등기부등본 PDF 선택하기
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[14px] border border-[#CBD5E1] bg-[#F8FAFC] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#111827]">
              <CheckCircle2 className="h-4 w-4 text-[#0F172A] shrink-0" />
              <span>
                내 기기에서 성명·주민번호 등 개인정보 {maskResult.totalMaskedPiiCount}건 가림 완료 (
                {maskResult.processedPages}페이지)
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-medium text-[#475569] hover:text-[#DC2626] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              다시 올리기
            </button>
          </div>

          <p className="text-xs text-[#64748B] font-mono-num">
            파일명: {fileName} · 서버 전송 전 로컬 마스킹 상태 확인 (원본 PDF는 서버에 전송되지 않습니다)
            {maskResult.truncated ? ' · 15페이지 초과분 자동 생략' : ''}
          </p>

          {maskResult.pages[0] && (
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#111827]">
                  실시간 마스킹 1페이지 미리보기 (검은 박스로 가려진 이미지만 전송)
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#334155]">
                  <Lock className="h-3 w-3 text-[#475569]" />
                  서버 원본 미저장
                </span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={maskResult.pages[0].dataUrl}
                alt="성명·주민번호가 검은 박스로 가려진 등기부등본 1페이지 축소 미리보기"
                className="max-h-64 w-auto rounded-lg border border-[#E2E8F0] bg-white"
              />
            </div>
          )}

          {onConfirmStartInspection && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-[#E2E8F0] pt-3">
              <p className="text-xs text-[#475569]">
                위 1페이지 미리보기에서 개인정보가 검은 박스로 가려진 것을 확인하신 뒤 검사를 시작하세요.
              </p>
              <button
                type="button"
                disabled={submitting || isBlockedByCancellation}
                onClick={onConfirmStartInspection}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0F172A] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    17대 대조 진행 중...
                  </>
                ) : (
                  <>
                    <span>개인정보 가림 확인 후 검사 시작</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
      </div>

      {/* P0-1 #1: 스캔·사진 PDF 차단 빨간 경고 박스 */}
      {errorState && (
        <div
          role="alert"
          data-testid={errorState.isScanBlocked ? 'scan-pdf-blocked-alert' : 'pdf-upload-error'}
          className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3.5 flex items-start gap-2.5 text-xs sm:text-[13px] font-bold text-[#DC2626] leading-relaxed"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#DC2626]" />
          <span>{errorState.message}</span>
        </div>
      )}

      {/* P0-1 #2: '말소사항 포함' 미감지 주의 배너 + 인지 체크박스 */}
      {hasCancellationWarning && (
        <div
          role="alert"
          data-testid="cancellation-warning-banner"
          className="rounded-[12px] border border-amber-300 bg-[#FFFBEB] p-4 space-y-3 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
            <p className="font-semibold leading-relaxed">
              &lsquo;말소사항 포함&rsquo;이 아닌 현재 유효사항 등기부로 감지되었습니다. 과거 임차권·가압류·지분 변동 취소선이 누락될 수 있으니 인터넷등기소에서 [열람 1,100원 · 말소사항 포함]으로 다시 저장해 올리시길 권장합니다.
            </p>
          </div>
          <label className="flex items-start gap-2 cursor-pointer rounded-lg border border-amber-200 bg-white px-3 py-2.5 text-xs font-bold text-[#111827]">
            <input
              type="checkbox"
              checked={cancellationAck}
              onChange={(e) => setCancellationAck(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0F172A] cursor-pointer"
            />
            <span>현재 유효사항만으로 진행할 경우 과거 이력이 누락됨을 이해했습니다</span>
          </label>
        </div>
      )}

      {/* P0-2 #1: 조건부 건축물대장 PDF 스마트 업로드 슬롯 (유령 배너 제거) */}
      {showManualLedgerHint && (
        <div
          data-testid="manual-ledger-upload-slot"
          className="rounded-[12px] border border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-950 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="space-y-1">
              <p className="font-extrabold text-[#111827] flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-[#D97706]" />
                정부24 건축물대장 PDF 업로드 (선택 권장 · 인터넷 무료 발급)
              </p>
              <p className="leading-relaxed text-amber-950">
                {manualLedgerReason ??
                  '공공 건축HUB 표제부가 미확인 상태입니다. 정부24 건축물대장 PDF를 함께 올리시면 용도·위반건축물·전유면적·변동사항란을 자동으로 교차 대조합니다.'}
              </p>
            </div>
            <a
              href="https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=15000000098"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center justify-center gap-1 rounded-lg border border-[#D97706] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#92400E] hover:bg-amber-100 transition-colors whitespace-nowrap"
            >
              <span>정부24 건축물대장 새창 열기</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <input
            ref={ledgerInputRef}
            data-testid="manual-ledger-file-input"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleManualLedgerSelect(f);
            }}
            className="hidden"
          />

          {ledgerProcessing ? (
            <div className="rounded-lg border border-amber-200 bg-white px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-[#0F172A]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>건축물대장 PDF 로컬 마스킹 및 용도·위반·면적 추출 중...</span>
            </div>
          ) : ledgerUpload ? (
            <div className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <p className="font-bold text-[#111827] flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F172A] shrink-0" />
                  <span className="truncate">{ledgerUpload.fileName}</span>
                </p>
                <p className="text-[11px] text-[#475569] font-mono-num">
                  추출 용도: {ledgerUpload.result.manualLedgerExtract?.mainPurposeName ?? '확인 중'} ·{' '}
                  {ledgerUpload.result.manualLedgerExtract?.hasViolationFlag
                    ? '위반건축물 표기 감지'
                    : '위반건축물 표기 없음'}
                  {ledgerUpload.result.manualLedgerExtract?.exclusiveAreaM2
                    ? ` · 전유 ${ledgerUpload.result.manualLedgerExtract.exclusiveAreaM2}㎡`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLedgerUpload(null);
                  onManualLedgerReady?.(null);
                  if (ledgerInputRef.current) ledgerInputRef.current.value = '';
                }}
                className="text-[11px] font-semibold text-[#64748B] hover:text-[#DC2626] cursor-pointer"
              >
                삭제
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => ledgerInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F172A] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#0F172A] hover:text-white transition-colors cursor-pointer"
              >
                <FileUp className="h-3.5 w-3.5" />
                정부24 건축물대장 PDF 선택 (선택 권장)
              </button>
              <span className="text-[11px] text-amber-900">
                미제출 시에도 검사는 진행되며 대장 원본 확인 경고가 함께 안내됩니다.
              </span>
            </div>
          )}

          {ledgerError && (
            <p className="text-xs font-bold text-[#DC2626]" role="alert">
              {ledgerError.message}
            </p>
          )}
        </div>
      )}

      {/* 핵심 블록 2: PDF 없는 유저 이탈 구제 2열 바 */}
      <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5">
        <p className="text-xs font-bold text-[#475569]">직접 떼기 번거롭거나 PDF가 아직 없나요?</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopyPdfRequest()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:border-[#0F172A] hover:bg-[#F6F7F9] transition-colors cursor-pointer"
          >
            {pdfRequestCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#0F172A]" />
                요청 카톡 문구 복사 완료
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#475569]" />
                중개사에게 PDF 요청 카톡 1초 복사
              </>
            )}
          </button>

          <Link
            href="/sample-report"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:border-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            등기부 없이 30초 샘플 리포트 먼저 보기
          </Link>
        </div>
      </div>

      {/* 핵심 블록 3: 초보자용 인터넷등기소 PC·모바일 화면 이미지 가이드 (기본 펼침) */}
      <div className="border-t border-[#E2E8F0] pt-3">
        <button
          type="button"
          aria-expanded={irosOpen}
          onClick={() => setIrosOpen((v) => !v)}
          className="w-full rounded-[10px] border border-[#0F172A]/20 bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold text-[#0F172A] hover:border-[#0F172A] hover:bg-white transition-colors cursor-pointer"
        >
          <span className="text-left">
            PC·모바일 화면 이미지 보고 1단계씩 따라하기 (
            {isGeneralBuilding
              ? '토지+건물 열람 2통 · 총 2,200원'
              : '열람 1,100원 · 발급 1,400원 X · 말소사항 포함'}
            )
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#475569] shrink-0">
            <span>{irosOpen ? '접기' : '펼치기'}</span>
            <ChevronDown
              className={`h-4 w-4 text-[#0F172A] transition-transform ${
                irosOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>
        {irosOpen && (
          <div className="mt-3">
            <IrosVisualGuide isGeneralBuilding={isGeneralBuilding} />
          </div>
        )}
      </div>
    </section>
  );
}
