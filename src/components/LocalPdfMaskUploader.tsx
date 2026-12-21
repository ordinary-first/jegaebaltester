'use client';

import { useState, useRef } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileUp,
  Loader2,
  Lock,
  MessageCircle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  maskPdfLocallyInBrowser,
  type LocalPdfMaskResult,
} from '@/lib/parsers/maskPiiClient';
import LocalMaskingVisual from '@/components/xray/LocalMaskingVisual';

const PDF_REQUEST_KAKAO_TEXT =
  '소장님, 오늘 본 매물 긍정적으로 검토 중입니다. 가족들과 같이 확인해보려고 하는데, 최신 등기부등본 PDF 파일 하나만 카톡으로 보내주실 수 있을까요?';

interface LocalPdfMaskUploaderProps {
  onMaskedReady: (result: LocalPdfMaskResult | null) => void;
  useSampleDemo: boolean;
  onToggleSampleDemo: (enabled: boolean) => void;
  showManualLedgerHint?: boolean;
  manualLedgerReason?: string | null;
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
    desc: '과거 임차권·가압류 취소선 판독을 위해 반드시 [말소사항 포함] 선택',
  },
  {
    no: '03',
    title: '700원 열람 후 PDF 저장',
    desc: '결제 후 [인쇄] → [PDF로 저장]해 위 영역에 업로드',
  },
];

export default function LocalPdfMaskUploader({
  onMaskedReady,
  useSampleDemo,
  onToggleSampleDemo,
  showManualLedgerHint,
  manualLedgerReason,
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
    onToggleSampleDemo(false);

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
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
          Step 1
        </span>
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
          등기부등본 PDF 1장 업로드 (말소사항 포함 권장)
        </h2>
      </div>

      {/* 핵심 블록 1: 좌측 Zero-PII 시각화 + 우측 PDF 업로드 드롭존 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5">
          <LocalMaskingVisual />
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between">
          {useSampleDemo ? (
            <div className="h-full rounded-xl border-2 border-[#1D4ED8] bg-blue-50/40 p-5 flex flex-col justify-center space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center justify-between gap-2">
                <p className="font-extrabold text-[#1D4ED8] flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  30초 샘플 등기부 체험 모드가 선택되었습니다
                </p>
                <button
                  type="button"
                  onClick={() => onToggleSampleDemo(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 underline cursor-pointer"
                >
                  해제
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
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
              className="h-full rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 sm:p-8 text-center hover:border-[#1D4ED8] hover:bg-blue-50/20 transition-colors flex flex-col items-center justify-center"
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
                <div className="w-full max-w-xs flex flex-col items-center gap-3 py-3">
                  <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
                  <p className="text-sm font-extrabold text-slate-900">{progressText}</p>
                  {/* Zero-PII 실시간 검은 블록 가림 처리 시각화 피드백 */}
                  <div className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left space-y-2 shadow-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 font-semibold">소유자 성명</span>
                      <span className="inline-block h-3.5 w-20 rounded bg-slate-900 animate-pulse" />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 font-semibold">주민등록번호</span>
                      <span className="inline-block h-3.5 w-28 rounded bg-slate-900 animate-pulse" />
                    </div>
                    <p className="text-[10px] font-bold text-[#059669] flex items-center gap-1 pt-0.5">
                      <Lock className="h-3 w-3" />
                      원본 PDF는 서버에 전송되지 않습니다
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white border border-slate-200 text-[#1D4ED8] shadow-xs">
                    <FileUp className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900">
                      등기부등본 PDF 파일을 끌어다 놓거나 선택하세요
                    </p>
                    <p className="text-xs text-slate-500">
                      최대 15페이지 · 브라우저 Canvas 200 DPI 자동 마스킹
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#1E40AF] cursor-pointer shadow-xs"
                  >
                    등기부등본 PDF 선택하기
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full rounded-xl border border-emerald-300 bg-emerald-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0" />
                  <span>
                    내 기기에서 개인정보 {maskResult.totalMaskedPiiCount}건 마스킹 완료 (
                    {maskResult.processedPages}페이지)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-[#DC2626] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  다시 올리기
                </button>
              </div>

              <p className="text-xs text-slate-600 font-mono-num">
                파일명: {fileName} · 추출된 비식별 감사 토큰 {maskResult.nonPiiAuditTokens.length}개
                {maskResult.truncated ? ' (15페이지 초과분은 자동 생략됨)' : ''}
              </p>

              {maskResult.pages[0] && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    1페이지 마스킹 미리보기 (검정 박스로 가려진 이미지만 판독에 전송)
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={maskResult.pages[0].dataUrl}
                    alt="로컬 마스킹된 등기부등본 1페이지 미리보기"
                    className="max-h-60 w-auto rounded-lg border border-slate-200 bg-white shadow-xs"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 핵심 블록 2: PDF가 아직 없는 유저 이탈 구제 2열 바 */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
        <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
          <MessageCircle className="h-3.5 w-3.5 text-amber-600" />
          PDF가 아직 없나요?
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopyPdfRequest()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-yellow-400 bg-[#FEFCE8] px-3.5 py-2.5 text-xs font-extrabold text-slate-900 hover:bg-yellow-100 transition-colors cursor-pointer"
          >
            {pdfRequestCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                요청 카톡 문구 복사 완료!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-amber-700" />
                중개사에게 PDF 요청 카톡 1초 복사
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!useSampleDemo) {
                handleReset();
                onToggleSampleDemo(true);
              } else {
                onToggleSampleDemo(false);
              }
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
              useSampleDemo
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:border-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {useSampleDemo
              ? '30초 샘플 체험 선택됨 (해제하려면 클릭)'
              : '등기부 없이 30초 샘플 리포트 먼저 보기'}
          </button>
        </div>
      </div>

      {/* 핵심 블록 3: 인터넷등기소 가이드 기본 접힘 아코디언 */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <button
          type="button"
          aria-expanded={irosOpen}
          onClick={() => setIrosOpen((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span>인터넷등기소에서 1분 만에 직접 뽑는 법 (열람용 700원)</span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform ${
              irosOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
        {irosOpen && (
          <div className="border-t border-slate-100 bg-slate-50/70 p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {IROS_STEPS.map((s) => (
              <div
                key={s.no}
                className="rounded-lg border border-slate-200 bg-white p-3 space-y-1"
              >
                <span className="inline-flex rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-extrabold text-white font-mono-num">
                  {s.no}
                </span>
                <p className="text-xs font-bold text-slate-900">{s.title}</p>
                <p className="text-[11px] text-slate-600 leading-snug">{s.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <p className="text-xs font-medium text-[#DC2626]" role="alert">
          {errorMsg}
        </p>
      )}

      {/* 조건부 노출: 실제 주소 조회 결과 표제부 미조회일 때만 표시 */}
      {showManualLedgerHint && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-xs text-orange-900 space-y-1">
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
