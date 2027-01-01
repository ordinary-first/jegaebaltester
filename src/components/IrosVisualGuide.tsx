'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';

interface IrosVisualGuideProps {
  isGeneralBuilding?: boolean;
}

export default function IrosVisualGuide({
  isGeneralBuilding = false,
}: IrosVisualGuideProps) {
  const [deviceTab, setDeviceTab] = useState<'pc' | 'mobile'>('pc');

  return (
    <div
      data-testid="iros-visual-guide"
      className="space-y-4 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 text-xs text-[#334155]"
    >
      {/* 상단 핵심 요약 + PC/모바일 전환 탭 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-[#E2E8F0] pb-3.5">
        <div className="space-y-1">
          <p className="text-sm font-extrabold text-[#111827]">
            초보자도 1분 만에 따라 하는 인터넷등기소 PDF 저장 가이드
          </p>
          <p className="text-[11.5px] text-[#475569] leading-relaxed">
            <strong className="text-[#111827]">2026년 11월 23일 대법원 수수료 개정</strong> 반영:
            인터넷 <strong className="text-[#0F172A]">열람 1,100원</strong> · 발급(출력) 1,400원 —
            물딱지 검사는 <strong className="text-[#DC2626]">반드시 [열람 1,100원]</strong>을 고르셔야 300원 저렴하고 PDF 저장도 막히지 않습니다.
          </p>
        </div>
        <div className="inline-flex rounded-full border border-[#CBD5E1] bg-white p-0.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setDeviceTab('pc')}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              deviceTab === 'pc'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            <Monitor className="h-3 w-3" />
            PC 화면 기준
          </button>
          <button
            type="button"
            onClick={() => setDeviceTab('mobile')}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              deviceTab === 'mobile'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            <Smartphone className="h-3 w-3" />
            모바일 앱 기준
          </button>
        </div>
      </div>

      {/* STEP 1: 어디서 떼나요? (집합건물 vs 일반건물 토지+건물) */}
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-extrabold text-white">
              1
            </span>
            <p className="text-xs sm:text-[13px] font-extrabold text-[#111827]">
              접속 경로와 &lsquo;부동산 구분&rsquo; 선택 (토지·건물 어디서 떼나요?)
            </p>
          </div>
          <a
            href="https://www.iros.go.kr"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F172A] underline underline-offset-2 hover:text-[#DC2626]"
          >
            인터넷등기소(iros.go.kr) 열기
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* 인터넷등기소 메뉴 경로 모형 */}
        <div className="rounded-[10px] border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#334155]">
            <span className="rounded bg-white border border-[#CBD5E1] px-2 py-0.5">
              {deviceTab === 'pc' ? 'iros.go.kr 접속' : '앱: 대한민국 법원 인터넷등기소'}
            </span>
            <span>→</span>
            <span className="rounded bg-[#0F172A] px-2 py-0.5 text-white">열람 · 발급</span>
            <span>→</span>
            <span className="rounded bg-[#0F172A] px-2 py-0.5 text-white">부동산</span>
            <span>→</span>
            <span className="rounded bg-white border border-[#CBD5E1] px-2 py-0.5">
              간편검색 / 소재지번 검색
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* 집합건물 */}
            <div
              className={`rounded-lg border p-3 space-y-1 ${
                !isGeneralBuilding
                  ? 'border-[#0F172A] bg-white ring-1 ring-[#0F172A]/15'
                  : 'border-[#E2E8F0] bg-white/70 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-[#111827]">
                  빌라(다세대·연립) · 아파트 · 오피스텔
                </span>
                {!isGeneralBuilding && (
                  <span className="rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold text-white">
                    이 집 해당
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-[#334155] leading-relaxed">
                부동산 구분에서 <strong className="text-[#0F172A]">[집합건물]</strong>을 선택하고 내{' '}
                <strong>동·호수 1통(1,100원)</strong>만 떼시면 토지 지분까지 같이 나옵니다.
              </p>
            </div>

            {/* 일반건축물 (토지 + 건물 각각) */}
            <div
              className={`rounded-lg border p-3 space-y-1 ${
                isGeneralBuilding
                  ? 'border-[#DC2626] bg-[#FEF2F2]/60 ring-1 ring-[#DC2626]/20'
                  : 'border-[#E2E8F0] bg-white/70'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-[#111827] flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5 text-[#DC2626]" />
                  단독주택 · 다가구주택 (일반건축물)
                </span>
                {isGeneralBuilding && (
                  <span className="rounded-full bg-[#DC2626] px-2 py-0.5 text-[10px] font-bold text-white">
                    이 집 필수!
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-[#334155] leading-relaxed">
                같은 주소로 검색하면 목록에 <strong className="text-[#DC2626]">[토지]</strong>와{' '}
                <strong className="text-[#DC2626]">[건물]</strong>이 따로 뜹니다.{' '}
                <strong>2통 모두(총 2,200원)</strong> 체크해서 각각 PDF로 저장하세요. (땅 주인과 건물 주인이 다른 물딱지 확인용)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 2: 용도 및 추가사항 선택 (실제 인터넷등기소 화면 모형) */}
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-extrabold text-white">
            2
          </span>
          <p className="text-xs sm:text-[13px] font-extrabold text-[#111827]">
            &lsquo;용도 및 추가사항 선택&rsquo; 화면 — 딱 이렇게 누르세요!
          </p>
        </div>

        {/* 실제 인터넷등기소 UI 모형 재현 */}
        <div className="rounded-[10px] border-2 border-[#CBD5E1] bg-white overflow-hidden">
          <div className="bg-[#F1F5F9] border-b border-[#E2E8F0] px-3 py-1.5 flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#111827]">
              인터넷등기소 실제 화면 미리 보기 · 용도 및 추가사항 선택
            </span>
            <span className="text-[10px] font-semibold text-[#64748B]">
              빨간 테두리대로 선택
            </span>
          </div>

          <div className="divide-y divide-[#E2E8F0] text-[11.5px]">
            {/* 용도 행 */}
            <div className="grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-3 bg-[#F8FAFC] px-3 py-3 font-bold text-[#111827] border-b sm:border-b-0 sm:border-r border-[#E2E8F0]">
                용도 <span className="text-[#DC2626]">*</span>
              </div>
              <div className="sm:col-span-9 p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* 열람 (정답) */}
                  <div className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] px-2.5 py-1.5 font-extrabold text-[#111827]">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#DC2626] text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                    <span>열람 (1,100원)</span>
                    <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] text-white">
                      여기 클릭!
                    </span>
                  </div>

                  {/* 발급(출력) (비추천) */}
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[#94A3B8] line-through">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#CBD5E1] bg-white">
                      <X className="h-2.5 w-2.5 text-[#94A3B8]" />
                    </span>
                    <span>발급(출력) 1,400원</span>
                  </div>

                  {/* 전자발급 */}
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[#94A3B8] line-through">
                    <span className="h-4 w-4 rounded-full border border-[#CBD5E1] bg-white inline-block" />
                    <span>전자발급</span>
                  </div>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed">
                  ※ <strong className="text-[#111827]">발급(출력) 1,400원</strong>은 은행·관공서 종이 제출용이라 가상 PDF 프린터 저장이 막히는 경우가 많습니다.{' '}
                  <strong className="text-[#DC2626]">[열람 1,100원]</strong>을 선택해야 300원 싸고 PDF 파일 저장도 쉽습니다.
                </p>
              </div>
            </div>

            {/* 추가사항 행 */}
            <div className="grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-3 bg-[#F8FAFC] px-3 py-3 font-bold text-[#111827] border-b sm:border-b-0 sm:border-r border-[#E2E8F0]">
                추가사항
              </div>
              <div className="sm:col-span-9 p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[#475569]">
                    <span className="h-3.5 w-3.5 rounded-[3px] border border-[#94A3B8] inline-block" />
                    공동담보/전세목록
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[#475569]">
                    <span className="h-3.5 w-3.5 rounded-[3px] border border-[#94A3B8] inline-block" />
                    매매목록
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[#475569]">
                    <span className="h-3.5 w-3.5 rounded-[3px] border border-[#94A3B8] inline-block" />
                    영구보존문서목록
                  </span>
                </div>
                <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 space-y-1 text-[11px] leading-relaxed text-[#334155]">
                  <p className="font-extrabold text-[#111827]">
                    추가사항 3개는 전부 체크 안 하고(빈칸 그대로) 넘어가셔도 됩니다!
                  </p>
                  <p>
                    · <strong>공동담보/전세목록</strong>: 집주인이 집 5채 이상을 한꺼번에 담보 잡힌 목록 (깡통 매물 확인용, 원하면 체크해도 20장 이하 추가요금 0원)
                  </p>
                  <p>
                    · <strong>매매목록</strong>: 여러 필지를 묶어 한 번에 거래한 매매가 목록 (물딱지 판정 필수 항목 아님)
                  </p>
                  <p>
                    · <strong>영구보존문서목록</strong>: 체크 불필요 (미체크 유지)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 3: 등기기록 유형 (말소사항 포함) & 주민번호 미공개 */}
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-extrabold text-white">
            3
          </span>
          <p className="text-xs sm:text-[13px] font-extrabold text-[#111827]">
            &lsquo;등기기록 유형&rsquo;에서 반드시 <span className="text-[#DC2626]">[말소사항 포함]</span> 체크!
          </p>
        </div>

        <div className="rounded-[10px] border-2 border-[#CBD5E1] bg-white overflow-hidden">
          <div className="bg-[#F1F5F9] border-b border-[#E2E8F0] px-3 py-1.5 text-[11px] font-extrabold text-[#111827]">
            인터넷등기소 실제 화면 미리 보기 · 등기기록 유형 &amp; 주민등록번호 공개 여부
          </div>
          <div className="divide-y divide-[#E2E8F0] text-[11.5px]">
            <div className="grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-3 bg-[#F8FAFC] px-3 py-3 font-bold text-[#111827] border-b sm:border-b-0 sm:border-r border-[#E2E8F0]">
                등기기록 유형 <span className="text-[#DC2626]">*</span>
              </div>
              <div className="sm:col-span-9 p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] px-2.5 py-1.5 font-extrabold text-[#111827]">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#DC2626] text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                    <span>전부 · 말소사항 포함</span>
                    <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] text-white">
                      필수 체크!
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[#94A3B8] line-through">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#CBD5E1] bg-white">
                      <X className="h-2.5 w-2.5 text-[#94A3B8]" />
                    </span>
                    <span>전부 · 현재 유효사항</span>
                  </div>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed">
                  <strong>왜 꼭 말소사항 포함인가요?</strong> 예전에 다가구에서 다세대로 쪼갠 날짜, 집주인이 보증금을 떼먹었던 과거 임차권등기·압류 취소선은{' '}
                  <strong>[현재 유효사항]에서는 싹 지워져서 안 보입니다.</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-3 bg-[#F8FAFC] px-3 py-3 font-bold text-[#111827] border-b sm:border-b-0 sm:border-r border-[#E2E8F0]">
                (주민)등록번호
              </div>
              <div className="sm:col-span-9 p-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F172A] bg-[#F8FAFC] px-2.5 py-1 font-bold text-[#111827]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F172A]" />
                  미공개 (기본값 그대로 두세요)
                </span>
                <span className="text-[11px] text-[#64748B]">
                  남의 집을 조회할 때는 원래 미공개로만 열람됩니다.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 4: 결제 후 PDF 파일 저장하기 (PC vs 모바일) */}
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-extrabold text-white">
            4
          </span>
          <p className="text-xs sm:text-[13px] font-extrabold text-[#111827]">
            {deviceTab === 'pc'
              ? 'PC에서 결제 후 전자 원본 PDF로 저장하기'
              : '모바일 앱에서 결제 후 PDF로 저장하기'}
          </p>
        </div>

        {deviceTab === 'pc' ? (
          <ol className="space-y-1.5 text-[11.5px] leading-relaxed text-[#334155] pl-1">
            <li>
              <strong>① 결제</strong>: 비회원 로그인(휴대폰 번호 입력)도 가능 · 신용카드/간편결제로{' '}
              <strong>1,100원</strong> 결제
            </li>
            <li>
              <strong>② 열람 화면 열기</strong>: 결제 완료 화면에서 <strong>[열람]</strong> 버튼 클릭
              (최초 열람 후 1시간 동안 무료 재열람 가능)
            </li>
            <li>
              <strong>③ PDF 파일 저장</strong>: 열린 등기부 창 상단의{' '}
              <strong className="text-[#0F172A]">[저장]</strong> 버튼 또는{' '}
              <strong className="text-[#0F172A]">[인쇄] → 프린터 대상을 &lsquo;PDF로 저장&rsquo;</strong>으로
              바꿔 내 컴퓨터에 저장 후 위 업로드 칸에 올려주세요!
            </li>
          </ol>
        ) : (
          <ol className="space-y-1.5 text-[11.5px] leading-relaxed text-[#334155] pl-1">
            <li>
              <strong>① 앱 설치</strong>: 구글플레이·앱스토어에서{' '}
              <strong>「대한민국 법원 인터넷등기소」</strong> 공식 앱 설치 (모바일은 자동으로 열람 1,100원 적용)
            </li>
            <li>
              <strong>② 검색·옵션 선택</strong>: 부동산 열람 → 주소 검색 →{' '}
              <strong>말소사항 포함</strong> 선택 → 1,100원 결제
            </li>
            <li>
              <strong>③ PDF 저장·업로드</strong>: 열람 화면에서 PDF 저장 또는 내 파일(다운로드)로 저장한 뒤 이 화면 위 업로드 칸에서 선택하세요. (휴대폰 화면 캡처 이미지가 아닌 PDF 원본 파일이어야 합니다)
            </li>
          </ol>
        )}

        <div className="rounded-lg border border-amber-200 bg-[#FFFBEB] px-3 py-2 flex items-start gap-2 text-[11px] text-amber-950">
          <AlertTriangle className="h-3.5 w-3.5 text-[#D97706] shrink-0 mt-0.5" />
          <span>
            <strong>주의:</strong> 종이로 뽑아서 휴대폰 카메라로 찍거나 스캔한 PDF는 글자 인식이 안 되어 개인정보 자동 가림이 불가능하므로 보안상 차단됩니다. 반드시{' '}
            <strong>인터넷등기소에서 바로 저장한 전자 PDF</strong> 또는 <strong>중개사가 카톡으로 보내준 PDF 원본</strong>을 올려주세요.
          </span>
        </div>
      </div>
    </div>
  );
}
