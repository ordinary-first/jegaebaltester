'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

type LegalModalType = 'terms' | 'privacy' | 'business' | 'contact' | null;

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'ordinaryindividuality@gmail.com';

const BIZ_NAME = process.env.NEXT_PUBLIC_BIZ_NAME?.trim() || '톡로그 (서비스명: 물딱지검사기)';
const BIZ_OWNER = process.env.NEXT_PUBLIC_BIZ_OWNER?.trim() || '문영조';
const BIZ_REG_NO = process.env.NEXT_PUBLIC_BIZ_REG_NO?.trim() || '822-65-00845';
const BIZ_ECOMMERCE_NO = process.env.NEXT_PUBLIC_BIZ_ECOMMERCE_NO?.trim() || '';
const BIZ_ADDRESS =
  process.env.NEXT_PUBLIC_BIZ_ADDRESS?.trim() ||
  '경기도 안산시 상록구 석삼말로 143, 4층 401호(이동)';
const BIZ_PHONE =
  process.env.NEXT_PUBLIC_BIZ_PHONE?.trim() ||
  '이메일 접수 (영업일 기준 24시간 이내 회신)';

const BIZ_INFO_ROWS: Array<{ label: string; value: string; muted?: boolean }> = [
  {
    label: '상호명 (서비스명)',
    value: BIZ_NAME,
  },
  {
    label: '대표자명',
    value: BIZ_OWNER,
  },
  {
    label: '사업자등록번호',
    value: BIZ_REG_NO,
  },
  ...(BIZ_ECOMMERCE_NO
    ? [
        {
          label: '통신판매업 신고번호',
          value: BIZ_ECOMMERCE_NO,
        },
      ]
    : []),
  {
    label: '사업장 주소',
    value: BIZ_ADDRESS,
  },
  {
    label: '고객센터 연락처',
    value: BIZ_PHONE,
    muted: !process.env.NEXT_PUBLIC_BIZ_PHONE?.trim(),
  },
  {
    label: '문의 이메일',
    value: SUPPORT_EMAIL,
  },
  {
    label: '결제 처리',
    value: '래피드(Latpeed) 원화 결제 연동 (VAT 포함가 표시)',
  },
  {
    label: '운영 원칙',
    value: '매물 알선·중개 수수료·분양 광고를 일절 받지 않는 독립 공부 대조 소프트웨어',
  },
];

const MODAL_CONTENT: Record<
  Exclude<LegalModalType, null | 'business'>,
  { title: string; items: string[] }
> = {
  terms: {
    title: '이용약관 및 서비스 고지',
    items: [
      '1. 서비스 성격: 《물딱지검사기》는 사용자가 입력한 서울 지번·공부 자료와 공개된 국가법령·서울시보 고시를 자동 대조해 위험 신호를 표시하는 참고용 분석 소프트웨어(SaaS)입니다.',
      '2. 법적 한계: 본 리포트는 변호사법상 법률 감정이나 조합원 입주권 배정에 대한 법적 보증이 아니며, 최종 분양자격은 반드시 관할 구청 주거정비과 및 조합 정관을 통해 확인하셔야 합니다.',
      '3. 청약철회 및 환불: 리포트 열람 전에는 결제일로부터 7일 이내 전액 환불이 가능합니다. 열람 후에는 디지털 콘텐츠 특성상 단순 변심 환불이 제한되며, 등기부 날짜·취소선·면적·기준일 등 인식·대조 오류가 확인된 경우 24시간 이내 무료 재검사 또는 100% 전액 환불해 드립니다.',
    ],
  },
  privacy: {
    title: '개인정보처리방침 (Zero-PII 원칙)',
    items: [
      '1. 등기부등본 원본 비저장: 사용자가 업로드하는 등기부등본 PDF의 소유자 성명 및 주민등록번호는 브라우저(클라이언트) 메모리 내 Canvas에서 즉시 검정 박스로 마스킹되며, 원본 PDF 파일은 서버에 저장되지 않습니다.',
      '2. 수집 정보 최소화: 무료 1차 조회는 로그인 없이 이용 가능하며, 결제 및 CS 처리를 위해 결제 대행사(래피드)를 통해 최소한의 연락처·이메일 및 리포트 ID만 처리합니다.',
      '3. 비식별 분석 데이터: 리포트 조회 링크 유지와 3건 비교표 제공을 위해 비식별 처리된 지번·판정 결과만 암호화 DB에 보관합니다.',
    ],
  },
  contact: {
    title: '고객 문의 · 오류 환불 및 재검사 접수',
    items: [
      `이메일 문의: ${SUPPORT_EMAIL}`,
      '환불 기준: 리포트 열람 전에는 결제일로부터 7일 이내 전액 환불이 가능합니다. 열람 후에는 디지털 콘텐츠 특성상 단순 변심 환불이 제한되며, 등기부 날짜·취소선·면적·기준일 등 인식·대조 오류가 확인된 경우 24시간 이내 무료 재검사 또는 100% 전액 환불해 드립니다.',
      '인식·대조 오류 환불 및 재검사 신청 시 리포트 번호(예: #59fd96d7)와 오류가 발생한 항목을 함께 보내주시면 영업일 기준 24시간 내 처리해 드립니다.',
    ],
  },
};

export default function FooterLegalLinks() {
  const [openModal, setOpenModal] = useState<LegalModalType>(null);

  return (
    <>
      {/* 실존 사업자 표기 및 문의·환불 창구 직접 노출 */}
      <div className="pt-2.5 mt-2.5 border-t border-[#E2E8F0] space-y-2 text-[11.5px] text-[#475569]">
        <p className="text-[#475569] leading-relaxed font-mono-num">
          상호: <strong className="font-semibold text-[#111827]">톡로그</strong> · 대표자:{' '}
          <strong className="font-semibold text-[#111827]">{BIZ_OWNER}</strong> · 사업자등록번호:{' '}
          <strong className="font-semibold text-[#111827]">{BIZ_REG_NO}</strong> · 사업장:{' '}
          {BIZ_ADDRESS}
        </p>

        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <strong className="font-bold text-[#111827]">문의 · 오류 환불 창구</strong>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold text-[#111827] underline underline-offset-4 hover:text-[#475569] font-mono-num"
          >
            {SUPPORT_EMAIL}
          </a>
          <span className="text-[#64748B]">
            (평일 10:00~18:00 운영 · 영업일 기준 24시간 이내 답변)
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-[#475569]">
          <button
            type="button"
            onClick={() => setOpenModal('terms')}
            className="hover:text-[#0F172A] underline-offset-4 hover:underline cursor-pointer"
          >
            이용약관
          </button>
          <button
            type="button"
            onClick={() => setOpenModal('privacy')}
            className="hover:text-[#0F172A] underline-offset-4 hover:underline cursor-pointer font-semibold text-[#0F172A]"
          >
            개인정보처리방침
          </button>
          <button
            type="button"
            onClick={() => setOpenModal('business')}
            className="hover:text-[#0F172A] underline-offset-4 hover:underline cursor-pointer"
          >
            사업자 정보
          </button>
          <button
            type="button"
            onClick={() => setOpenModal('contact')}
            className="hover:text-[#0F172A] underline-offset-4 hover:underline cursor-pointer"
          >
            고객 문의 · 오류 환불 접수
          </button>
        </div>
      </div>

      {openModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setOpenModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xl space-y-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
              <h3 className="text-base font-extrabold text-[#0F172A]">
                {openModal === 'business'
                  ? '사업자 정보'
                  : MODAL_CONTENT[openModal].title}
              </h3>
              <button
                type="button"
                onClick={() => setOpenModal(null)}
                aria-label="닫기"
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F6F7F9] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {openModal === 'business' ? (
              <div className="space-y-3">
                <dl className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] text-xs">
                  {BIZ_INFO_ROWS.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-3 py-2.5"
                    >
                      <dt className="font-bold text-[#334155]">{row.label}</dt>
                      <dd
                        className={`sm:col-span-2 leading-relaxed ${
                          row.muted ? 'text-[#94A3B8]' : 'text-[#0F172A] font-medium'
                        }`}
                      >
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  본 서비스는 공개 법령·서울시보 고시 및 공부 자료를 자동 대조하는 독립 소프트웨어이며, 매물 알선·중개 수수료를 일절 받지 않습니다.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5 text-xs text-[#475569] leading-relaxed">
                {MODAL_CONTENT[openModal].items.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setOpenModal(null)}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
