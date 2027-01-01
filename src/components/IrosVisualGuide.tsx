'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutList,
  Maximize2,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';

interface GuideStep {
  stepNo: number;
  shortLabel: string;
  title: string;
  badge?: string;
  imageSrc: string;
  imageAlt: string;
  bullets: string[];
  warning?: string;
}

const PC_STEPS: GuideStep[] = [
  {
    stepNo: 1,
    shortLabel: '사이트 접속',
    title: '1단계 · 대한민국 법원 인터넷등기소 접속 → [부동산 열람·발급] 클릭',
    imageSrc: '/images/iros-guide/pc-step-1.png',
    imageAlt: '인터넷등기소 PC 메인 화면에서 부동산 열람·발급 버튼에 빨간 테두리가 표시된 안내 이미지',
    bullets: [
      '위 [인터넷등기소 새창 열기 ↗] 버튼을 눌러 iros.go.kr에 크롬(Chrome) 또는 엣지(Edge)로 접속하세요.',
      '화면 중앙 [주요 서비스 바로가기]에서 빨간 박스 쳐진 [부동산 열람·발급]을 클릭하세요.',
    ],
    warning: '회원가입이 필요 없습니다! 다음 화면에서 바로 비회원으로 10초 만에 들어갈 수 있어요.',
  },
  {
    stepNo: 2,
    shortLabel: '비회원 로그인',
    title: '2단계 · 회원가입 건너뛰고 아래로 스크롤 → [비회원 로그인]',
    imageSrc: '/images/iros-guide/pc-step-2.png',
    imageAlt: '인터넷등기소 로그인 화면 하단 비회원 로그인에 휴대폰 번호와 4자리 비밀번호 입력 위치를 표시한 안내 이미지',
    bullets: [
      '위쪽 아이디 로그인·공동인증서·회원가입은 전부 건너뛰고 화면 아래 [비회원 로그인]으로 내려오세요.',
      '① 휴대폰 번호(-없이 숫자만), ② 기억할 숫자 4자리 비밀번호, ③ 보안문자 6자리를 입력하고 [비회원 로그인]을 누르세요.',
    ],
  },
  {
    stepNo: 3,
    shortLabel: '건물 선택',
    title: '3단계 · 주소 검색 후 빌라는 [집합건물] 1통, 단독·다가구는 [토지+건물] 2통 체크',
    imageSrc: '/images/iros-guide/pc-step-3.png',
    imageAlt: '인터넷등기소 부동산 검색 결과에서 집합건물 1건 선택과 단독·다가구 토지+건물 2건 선택을 비교한 안내 이미지',
    bullets: [
      '빌라(다세대·연립)·아파트·오피스텔: [집합건물] 목록에서 내가 살 동·호수 딱 1개만 체크하세요(1,100원). 토지 지분까지 같이 나옵니다.',
      '단독주택·다가구주택(호수 없음): 같은 주소에 [토지]와 [건물]이 따로 뜹니다. 2개 모두 체크해 각각 PDF로 저장하세요(총 2,200원).',
    ],
    warning: '단독·다가구는 땅 주인과 건물 주인이 다른 ‘분리 취득 물딱지’를 잡기 위해 토지·건물 등기부 2장이 모두 필요합니다.',
  },
  {
    stepNo: 4,
    shortLabel: '열람 선택 ★',
    title: '4단계 · [용도 및 추가사항 선택] — 반드시 [열람(1,100원)] 클릭 · 추가사항 미체크!',
    badge: '가장 중요',
    imageSrc: '/images/iros-guide/pc-step-4.png',
    imageAlt: '용도 및 추가사항 선택 화면에서 열람(1,100원)에 빨간 테두리, 발급(출력) 1,400원에 X 표시, 추가사항 3종 미체크를 안내한 이미지',
    bullets: [
      '용도 * 에서 기본 선택된 [발급(출력) 1,400원] 대신 반드시 왼쪽 [열람 (1,100원)]을 클릭하세요.',
      '아래 [추가사항]의 공동담보/전세목록 · 매매목록 · 영구보존문서목록 3개는 전부 체크하지 말고 빈칸 그대로 [다음]을 누르세요.',
    ],
    warning: '[발급(출력) 1,400원]은 은행·관공서 종이 제출용이라 가상 PDF 저장이 막히고 300원 더 비쌉니다. 반드시 [열람 1,100원]을 선택하세요!',
  },
  {
    stepNo: 5,
    shortLabel: '말소 포함 ★',
    title: '5단계 · [등기기록 유형]에서 반드시 [전부 · 말소사항 포함] 체크!',
    badge: '필수 체크',
    imageSrc: '/images/iros-guide/pc-step-5.png',
    imageAlt: '등기기록 유형에서 전부·말소사항 포함에 빨간 테두리, 현재 유효사항에 X 표시, 주민등록번호 미공개 유지를 표시한 안내 이미지',
    bullets: [
      '등기기록 유형 * 에서 반드시 [전부 · 말소사항 포함]을 선택하세요.',
      '(주민)등록번호 공개 여부는 기본값인 [미공개] 그대로 두고 [다음]을 눌러 1,100원 결제로 이동하세요.',
    ],
    warning: '[현재 유효사항]을 고르면 과거 다가구→다세대 전환일, 집주인의 과거 임차권등기·압류 취소선이 싹 지워져 위험 신호를 놓칠 수 있습니다!',
  },
  {
    stepNo: 6,
    shortLabel: 'PDF 저장',
    title: '6단계 · 1,100원 결제 후 [열람] 클릭 → [저장] 또는 [인쇄 → PDF로 저장]',
    imageSrc: '/images/iros-guide/pc-step-6.png',
    imageAlt: '결제 완료 후 열람 버튼 클릭 및 등기부 뷰어 상단 저장/인쇄 창에서 PDF로 저장하는 화면 안내 이미지',
    bullets: [
      '신용카드·간편결제·휴대폰으로 1,100원 결제 후 신청결과 화면의 파란 [열람] 버튼을 누르세요(최초 열람 후 1시간 무료 재열람 가능).',
      '등기부 창 상단의 [저장] 또는 [인쇄] → 프린터 대상을 [PDF로 저장]으로 바꿔 내 컴퓨터에 저장한 뒤 위 업로드 칸에 올려주세요.',
    ],
    warning: '종이로 인쇄해 휴대폰 카메라로 찍거나 스캔한 PDF는 보안상 업로드가 차단됩니다. 반드시 전자 PDF 파일 그대로 저장해 주세요.',
  },
];

const MOBILE_STEPS: GuideStep[] = [
  {
    stepNo: 1,
    shortLabel: '앱·로그인',
    title: '1단계 · [대한민국 법원 인터넷등기소] 앱 실행 → [부동산 열람/전송] → [비회원 로그인]',
    imageSrc: '/images/iros-guide/mobile-step-1.png',
    imageAlt: '모바일 인터넷등기소 앱 첫 화면의 부동산 열람/전송과 비회원 로그인 입력 화면을 빨간 박스로 표시한 안내 이미지',
    bullets: [
      '구글 플레이스토어 또는 애플 앱스토어에서 「대한민국 법원 인터넷등기소」 공식 앱을 설치해 여세요.',
      '[부동산 열람/전송] 터치 → 회원가입 없이 [비회원 로그인](휴대폰 번호 + 기억할 숫자 4자리)으로 10초 만에 로그인하세요.',
    ],
    warning: '모바일 앱은 자동으로 열람용(1,100원)이 적용되어 PC처럼 1,400원 발급용과 헷갈릴 걱정이 없습니다!',
  },
  {
    stepNo: 2,
    shortLabel: '건물 선택',
    title: '2단계 · 주소 검색 후 빌라는 [집합건물] 1건, 단독·다가구는 [토지+건물] 2건 체크',
    imageSrc: '/images/iros-guide/mobile-step-2.png',
    imageAlt: '모바일 앱 부동산 검색 결과에서 집합건물 1건과 단독·다가구 토지+건물 2건 선택 위치를 표시한 안내 이미지',
    bullets: [
      '간편검색 또는 소재지번으로 주소를 검색하세요.',
      '빌라·아파트는 [집합건물] 내 동·호수 1건(1,100원), 단독·다가구는 [토지]+[건물] 2건 모두(2,200원) 체크 후 [다음]을 누르세요.',
    ],
  },
  {
    stepNo: 3,
    shortLabel: '말소 포함 ★',
    title: '3단계 · [전부 · 말소사항 포함] 필수 체크 · 추가사항은 체크 안 함!',
    badge: '가장 중요',
    imageSrc: '/images/iros-guide/mobile-step-3.png',
    imageAlt: '모바일 앱 열람 옵션 화면에서 말소사항 포함 필수 체크, 추가사항 미체크, 주민번호 미공개 유지를 표시한 안내 이미지',
    bullets: [
      '등기기록 유형에서 반드시 [전부 · 말소사항 포함]을 선택하세요([현재 유효사항] 금지!).',
      '공동담보/전세목록·매매목록 등 추가사항은 체크하지 않고, 주민번호는 [미공개] 그대로 두고 [다음]을 터치하세요.',
    ],
  },
  {
    stepNo: 4,
    shortLabel: '1,100원 결제',
    title: '4단계 · 열람 수수료 1,100원 결제 (카드·간편결제·휴대폰 가능)',
    imageSrc: '/images/iros-guide/mobile-step-4.png',
    imageAlt: '모바일 앱 결제 화면에서 1,100원 열람 수수료 확인과 바로 결제하기 버튼을 빨간 박스로 표시한 안내 이미지',
    bullets: [
      '대상 주소와 [말소사항 포함] 여부, 금액(1통 1,100원 / 단독·다가구 2통 2,200원)을 확인하고 결제하세요.',
      '결제 후 최초 열람 시점부터 1시간 동안 앱 하단 [열람내역]에서 무료로 다시 열어볼 수 있습니다.',
    ],
  },
  {
    stepNo: 5,
    shortLabel: 'PDF 저장',
    title: '5단계 · 뷰어에서 [PDF 저장] 후 업로드 (또는 중개사 카톡 PDF 바로 올리기!)',
    imageSrc: '/images/iros-guide/mobile-step-5.png',
    imageAlt: '모바일 앱 등기부 열람 화면에서 PDF 저장 위치와 화면 캡처 사진 업로드 불가 주의를 표시한 안내 이미지',
    bullets: [
      '열람 화면에서 [PDF 저장]으로 내 휴대폰(다운로드/파일 앱)에 .pdf 파일로 저장한 뒤 이 페이지 위 업로드 칸에서 선택하세요.',
      '스마트폰에서 PDF 저장이 번거로우면 위 [중개사에게 PDF 요청 카톡 1초 복사]로 중개사가 보내준 PDF 원본을 바로 올리시는 게 가장 빠릅니다!',
    ],
    warning: '휴대폰 화면 캡처 이미지(JPG/PNG)는 개인정보 자동 가림이 불가능해 보안상 차단됩니다. 반드시 전자 원본 .pdf 파일로 올려주세요.',
  },
];

interface IrosVisualGuideProps {
  isGeneralBuilding?: boolean;
}

export default function IrosVisualGuide({
  isGeneralBuilding = false,
}: IrosVisualGuideProps) {
  const [deviceTab, setDeviceTab] = useState<'pc' | 'mobile'>('pc');
  const [stepIndex, setStepIndex] = useState(0);
  const [showAllSteps, setShowAllSteps] = useState(false);
  const [zoomedStep, setZoomedStep] = useState<GuideStep | null>(null);

  // 접속 기기에 맞춰 모바일이면 모바일 탭, PC면 PC 탭 자동 선택
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setDeviceTab('mobile');
    }
  }, []);

  const steps = deviceTab === 'pc' ? PC_STEPS : MOBILE_STEPS;
  const currentStep = steps[Math.min(stepIndex, steps.length - 1)] ?? steps[0]!;

  function switchDevice(next: 'pc' | 'mobile') {
    setDeviceTab(next);
    setStepIndex(0);
  }

  return (
    <div
      id="iros-step-guide"
      data-testid="iros-visual-guide"
      className="space-y-4 rounded-[14px] border border-[#CBD5E1] bg-[#F8FAFC] p-4 sm:p-5 text-xs text-[#334155] scroll-mt-20"
    >
      {/* 상단: 제목 + 공식 사이트 새창 바로가기 + PC/모바일 전환 탭 */}
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="space-y-1">
            <p className="text-sm sm:text-[15px] font-extrabold text-[#111827]">
              처음 떼보셔도 1분 완성 · 화면 보고 1단계씩 따라하기
            </p>
            <p className="text-xs text-[#475569] leading-relaxed">
              {isGeneralBuilding ? (
                <>
                  이 집은 <strong className="text-[#DC2626]">단독·다가구(일반건축물)</strong>이므로
                  인터넷등기소에서 <strong className="text-[#111827]">[토지] + [건물] 열람 2통(총 2,200원)</strong>을
                  각각 PDF로 저장해 주세요.
                </>
              ) : (
                <>
                  2026년 11월 23일 대법원 개정 기준: 인터넷{' '}
                  <strong className="text-[#DC2626]">열람 1,100원</strong> (발급 1,400원 선택 금지!) ·
                  아래 그림의 빨간 박스만 그대로 누르세요.
                </>
              )}
            </p>
          </div>

          <a
            href="https://www.iros.go.kr"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#1D4ED8] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
          >
            <span>대한민국 법원 인터넷등기소 새창 열기</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>

        {/* PC vs 모바일 대형 전환 탭 + 전체 쭉 보기 토글 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-[10px] border border-[#CBD5E1] bg-white p-1">
            <button
              type="button"
              onClick={() => switchDevice('pc')}
              className={`inline-flex items-center gap-1.5 rounded-[7px] px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                deviceTab === 'pc'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#111827]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>PC 화면 따라하기 (6단계)</span>
            </button>
            <button
              type="button"
              onClick={() => switchDevice('mobile')}
              className={`inline-flex items-center gap-1.5 rounded-[7px] px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                deviceTab === 'mobile'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#111827]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>모바일 앱 따라하기 (5단계)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAllSteps((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-[11.5px] font-bold text-[#334155] hover:border-[#0F172A] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <LayoutList className="h-3.5 w-3.5" />
            <span>{showAllSteps ? '1단계씩 크게 보기' : `전체 ${steps.length}단계 한 번에 쭉 보기`}</span>
          </button>
        </div>

        {/* 모바일 탭 전용 앱 스토어 바로가기 안내 바 */}
        {deviceTab === 'mobile' && (
          <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[11.5px] text-[#334155]">
            <span className="font-extrabold text-[#111827]">공식 앱 바로 설치:</span>
            <a
              href="https://play.google.com/store/apps/details?id=kr.go.iros"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 font-bold text-[#0F172A] hover:border-[#0F172A]"
            >
              안드로이드(Play 스토어)
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://apps.apple.com/kr/app/%EC%9D%B8%ED%84%B0%EB%84%B7%EB%93%B1%EA%B8%B0%EC%86%8C/id416695716"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 font-bold text-[#0F172A] hover:border-[#0F172A]"
            >
              아이폰(App Store)
              <ExternalLink className="h-3 w-3" />
            </a>
            <span className="text-[11px] text-[#64748B]">
              (앱에서 「부동산 열람/전송」 이용 · 자동 1,100원)
            </span>
          </div>
        )}
      </div>

      {/* 본문 모드 A: 1단계씩 크게 넘겨보기 (기본) */}
      {!showAllSteps ? (
        <div className="space-y-3.5">
          {/* 단계 번호 스텝퍼 바 */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {steps.map((s, idx) => {
              const active = idx === stepIndex;
              const isCritical = Boolean(s.badge);
              return (
                <button
                  key={`${deviceTab}-${s.stepNo}`}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  className={`rounded-[9px] border px-2 py-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#DC2626] bg-[#DC2626] text-white shadow-xs'
                      : isCritical
                        ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] hover:border-[#DC2626]'
                        : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#0F172A]'
                  }`}
                >
                  <p className={`text-[10px] font-extrabold font-mono-num ${active ? 'text-red-100' : 'text-[#64748B]'}`}>
                    STEP {s.stepNo}
                  </p>
                  <p className="text-[11.5px] font-extrabold truncate">{s.shortLabel}</p>
                </button>
              );
            })}
          </div>

          {/* 현재 단계 카드 */}
          <div className="rounded-[12px] border border-[#CBD5E1] bg-white overflow-hidden shadow-xs">
            {/* 카드 헤더 */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] bg-[#F8FAFC] px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-6 px-2 items-center justify-center rounded-full bg-[#DC2626] text-[11px] font-extrabold text-white font-mono-num">
                  {currentStep.stepNo} / {steps.length}단계
                </span>
                <h3 className="text-xs sm:text-sm font-extrabold text-[#111827]">
                  {currentStep.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomedStep(currentStep)}
                className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-bold text-[#334155] hover:border-[#0F172A] hover:text-[#111827] cursor-pointer"
              >
                <Maximize2 className="h-3 w-3" />
                화면 크게 보기
              </button>
            </div>

            {/* 실제 화면 스타일 가이드 이미지 */}
            <div className="p-3 sm:p-4 bg-[#F1F5F9]/70">
              <button
                type="button"
                onClick={() => setZoomedStep(currentStep)}
                className="block w-full overflow-hidden rounded-[10px] border border-[#CBD5E1] bg-white shadow-xs hover:ring-2 hover:ring-[#DC2626]/40 transition-all cursor-zoom-in"
                title="클릭하면 화면을 크게 확대해 볼 수 있습니다"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentStep.imageSrc}
                  alt={currentStep.imageAlt}
                  className="w-full h-auto block"
                />
              </button>
            </div>

            {/* 이미지 아래 쉬운 행동 설명 + 실수 방지 경고 */}
            <div className="p-4 space-y-2.5 border-t border-[#E2E8F0]">
              <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#1E293B] leading-relaxed">
                {currentStep.bullets.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-extrabold text-white">
                      {i + 1}
                    </span>
                    <span className="font-medium">{line}</span>
                  </li>
                ))}
              </ul>

              {currentStep.warning && (
                <div className="rounded-[9px] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2.5 flex items-start gap-2 text-xs font-bold text-[#B91C1C] leading-relaxed">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#DC2626]" />
                  <span>{currentStep.warning}</span>
                </div>
              )}

              {/* 이전/다음 큰 버튼 */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-bold text-[#334155] hover:border-[#0F172A] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  이전 단계
                </button>

                <span className="text-[11.5px] font-bold text-[#64748B] font-mono-num">
                  {deviceTab === 'pc' ? 'PC' : '모바일'} {stepIndex + 1} / {steps.length}
                </span>

                {stepIndex < steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    다음 단계 ({stepIndex + 2}단계)
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <a
                    href="#pdf-upload-zone"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-extrabold text-white hover:bg-red-700"
                  >
                    저장한 PDF 올리러 가기 ↑
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* 본문 모드 B: 전체 단계 한 번에 쭉 보기 */
        <div className="space-y-4">
          {steps.map((s) => (
            <div
              key={`${deviceTab}-all-${s.stepNo}`}
              className="rounded-[12px] border border-[#CBD5E1] bg-white overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] bg-[#F8FAFC] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 px-2 items-center justify-center rounded-full bg-[#DC2626] text-[10.5px] font-extrabold text-white">
                    {s.stepNo}단계
                  </span>
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#111827]">{s.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomedStep(s)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#475569] hover:text-[#111827] cursor-pointer"
                >
                  <Maximize2 className="h-3 w-3" />
                  확대
                </button>
              </div>
              <div className="p-3 bg-[#F1F5F9]/70">
                <button
                  type="button"
                  onClick={() => setZoomedStep(s)}
                  className="block w-full overflow-hidden rounded-lg border border-[#CBD5E1] bg-white cursor-zoom-in"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.imageSrc} alt={s.imageAlt} className="w-full h-auto block" />
                </button>
              </div>
              <div className="p-3.5 space-y-1.5 text-xs text-[#334155]">
                {s.bullets.map((b, i) => (
                  <p key={i} className="leading-relaxed">
                    <strong>{i + 1}.</strong> {b}
                  </p>
                ))}
                {s.warning && (
                  <p className="mt-1.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] px-2.5 py-2 text-[11.5px] font-bold text-[#B91C1C]">
                    ⚠️ {s.warning}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 이미지 클릭 시 확대 보기 라이트박스 */}
      {zoomedStep && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedStep.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6 backdrop-blur-[2px]"
          onClick={() => setZoomedStep(null)}
        >
          <div
            className="w-full max-w-5xl rounded-[14px] border border-slate-700 bg-white overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 bg-[#0F172A] px-4 py-3 text-white">
              <p className="text-xs sm:text-sm font-extrabold truncate">{zoomedStep.title}</p>
              <button
                type="button"
                onClick={() => setZoomedStep(null)}
                aria-label="확대 화면 닫기"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-2 sm:p-4 bg-[#F1F5F9] max-h-[80vh] overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={zoomedStep.imageSrc}
                alt={zoomedStep.imageAlt}
                className="w-full h-auto rounded-lg border border-[#CBD5E1] bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
