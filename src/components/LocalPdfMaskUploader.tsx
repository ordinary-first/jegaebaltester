'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileUp,
  Loader2,
  Lock,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  maskPdfLocallyInBrowser,
  type LocalPdfMaskResult,
} from '@/lib/parsers/maskPiiClient';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

const PDF_REQUEST_KAKAO_TEXT =
  '소장님, 오늘 본 매물 긍정적으로 검토 중입니다. 가족들과 같이 확인해보려고 하는데, 최신 등기부등본 PDF 파일 하나만 카톡으로 보내주실 수 있을까요?';

interface LocalPdfMaskUploaderProps {
  onMaskedReady: (result: LocalPdfMaskResult | null) => void;
  useSampleDemo?: boolean;
  onToggleSampleDemo?: (enabled: boolean) => void;
  showManualLedgerHint?: boolean;
  manualLedgerReason?: string | null;
  onConfirmStartInspection?: () => void;
  submitting?: boolean;
}

const IROS_STEPS = [
  {
    no: '01',
    title: '인터넷등기소 접속',
    desc: 'iros.go.kr 접속 후 [열람하기]에서 서울 지번·동·호수 검색',
  },
  {
    no: '02',
    title: '말소사항 포함 필수 체크',
    desc: '과거 임차권·가압류 취소선 확인을 위해 반드시 [말소사항 포함] 선택',
  },
  {
    no: '03',
    title: '700원 열람 후 PDF 저장',
    desc: '결제 후 [인쇄] → [PDF로 저장]해 위 영역에 업로드',
  },
];

export default function LocalPdfMaskUploader({
  onMaskedReady,
  useSampleDemo = false,
  onToggleSampleDemo,
  showManualLedgerHint,
  manualLedgerReason,
  onConfirmStartInspection,
  submitting = false,
}: LocalPdfMaskUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [maskResult, setMaskResult] = useState<LocalPdfMaskResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pdfRequestCopied, setPdfRequestCopied] = useState(false);
  const [irosOpen, setIrosOpen] = useState(false);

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
      setErrorMsg('등기부등본 PDF 파일(.pdf)만 업로드할 수 있습니다.');
      return;
    }

    setErrorMsg(null);
    setProcessing(true);
    setProgressText('내 브라우저에서 주민번호·성명 자동 마스킹 중...');
    setFileName(file.name);
    onToggleSampleDemo?.(false);

    const startedAt = Date.now();
    try {
      const masked = await maskPdfLocallyInBrowser(file, (curr, total) => {
        setProgressText(
          `내 브라우저에서 주민번호·성명 자동 마스킹 중... (${curr}/${total} 페이지)`
        );
      });
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1000) {
        await new Promise((resolve) => setTimeout(resolve, 1000 - elapsed));
      }
      setMaskResult(masked);
      onMaskedReady(masked);
      trackFunnelEvent('pdf_upload_masked', {
        pageCount: masked.processedPages,
        maskedRegions: masked.totalMaskedPiiCount,
      });
    } catch (err) {
      setMaskResult(null);
      onMaskedReady(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'PDF 로컬 렌더링에 실패했습니다. 인터넷등기소 열람용 PDF 파일인지 확인해 주세요.'
      );
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  }

  function handleReset() {
    setMaskResult(null);
    setFileName(null);
    setErrorMsg(null);
    onMaskedReady(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  return (
    <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
      <div className="space-y-1">
        <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
          1단계 · 등기부 PDF 로컬 마스킹 업로드
        </p>
        <h2 className="text-base sm:text-lg font-extrabold text-[#111827]">
          등기부등본 PDF 1장 업로드 (말소사항 포함 권장)
        </h2>
      </div>

      {/* P2 라이트 가로 스텝퍼 (드롭존 시선 집중) */}
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#334155]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white border border-[#CBD5E1] text-[10px] font-bold text-[#111827] shrink-0">
              1
            </span>
            <span className="font-semibold text-[#111827]">브라우저 로컬 마스킹</span>
          </div>
          <ArrowRight className="hidden md:block h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white border border-[#CBD5E1] text-[10px] font-bold text-[#111827] shrink-0">
              2
            </span>
            <span className="font-semibold text-[#111827]">개인정보 자동 삭제</span>
          </div>
          <ArrowRight className="hidden md:block h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white border border-[#CBD5E1] text-[10px] font-bold text-[#111827] shrink-0">
              3
            </span>
            <span className="font-semibold text-[#111827]">17대 법령 즉시 대조</span>
          </div>
        </div>
      </div>

      {/* 핵심 블록 1: 풀-와이드 주인공 PDF 드롭존 */}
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
                내 기기에서 성명·주민번호·호수 등 개인정보 {maskResult.totalMaskedPiiCount}건 가림 완료 (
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
                alt="성명·주민번호·호수가 검은 박스로 가려진 등기부등본 1페이지 축소 미리보기"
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
                disabled={submitting}
                onClick={onConfirmStartInspection}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0F172A] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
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

      {/* 핵심 블록 2: PDF 없는 유저 이탈 구제 2열 바 (모노크롬 정제) */}
      <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5">
        <p className="text-xs font-bold text-[#475569]">PDF가 아직 없나요?</p>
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

      {/* 핵심 블록 3: 인터넷등기소 가이드 기본 접힘 아코디언 */}
      <div className="border-t border-[#E2E8F0] pt-3">
        <button
          type="button"
          aria-expanded={irosOpen}
          onClick={() => setIrosOpen((v) => !v)}
          className="w-full py-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer"
        >
          <span>인터넷등기소에서 1분 만에 직접 뽑는 법 (열람용 700원)</span>
          <ChevronDown
            className={`h-4 w-4 text-[#64748B] transition-transform ${
              irosOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
        {irosOpen && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#F1F5F9] pt-3">
            {IROS_STEPS.map((s) => (
              <div key={s.no} className="space-y-1">
                <span className="text-[11px] font-bold text-[#64748B] font-mono-num">
                  {s.no}단계
                </span>
                <p className="text-xs font-bold text-[#0F172A]">{s.title}</p>
                <p className="text-xs text-[#475569] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <p className="text-xs font-semibold text-[#DC2626]" role="alert">
          {errorMsg}
        </p>
      )}

      {/* 조건부 노출: 실제 주소 조회 결과 표제부 미조회일 때만 표시 */}
      {showManualLedgerHint && (
        <div className="rounded-lg border border-amber-300 bg-amber-50/70 p-3.5 text-xs text-amber-950 space-y-1">
          <p className="font-bold">건축물대장 변동사항 교차 확인 권장</p>
          <p>
            {manualLedgerReason ??
              '공공 건축HUB 표제부가 미확인 상태입니다. 정부24 건축물대장 원문의 변동사항란을 함께 대조해 주세요.'}
          </p>
        </div>
      )}
    </section>
  );
}
