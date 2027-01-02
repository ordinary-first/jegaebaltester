'use client';

import { useState } from 'react';
import Link from 'next/link';
import RegistryStrikethroughMock from './RegistryStrikethroughMock';

type MockTab = 'timeline' | 'strikethrough' | 'clause';

export default function XrayReportMockCard() {
  const [tab, setTab] = useState<MockTab>('timeline');

  return (
    <div className="rounded-[14px] border border-[#E2E8F0] bg-white text-[#111827] shadow-[0_8px_24px_rgba(15,23,42,0.06)] overflow-hidden">
      {/* 상단 문서 헤더: 유료 정밀 X-ray 리포트 실제 예시임을 명확히 표기 */}
      <div className="px-5 py-3 border-b border-[#F1F5F9] space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#111827] font-mono-num">
            유료 정밀 X-ray 리포트 (29,000원) · 실제 예시
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#DC2626] shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
            계약 보류 권고
          </span>
        </div>
        <p className="text-[11px] font-medium text-[#64748B] leading-snug">
          주소로 공부 15개 무료 · 등기부 첨부 시 17개 요약 무료 / 결제 시 상세 법령 근거 · 추출 날짜 · 방어 특약 · 카톡·전화 대본 전체 공개
        </p>
      </div>

      {/* 본문 */}
      <div className="px-5 pt-4 pb-4 space-y-3.5">
        {/* 위치 · 핵심 판정 1줄 · 3칸 행동 판정 필 */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#64748B]">
            서울 동작 ○○동 · 신통기획 예시 (기준일 이후 신축 사례)
          </p>
          <p className="text-[16px] sm:text-[17px] font-extrabold text-[#111827] leading-snug tracking-[-0.02em]">
            입주권 탈락 사유가 확인되었습니다.{' '}
            <span className="text-[#DC2626] whitespace-nowrap">가계약금 송금을 보류하세요.</span>
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] font-mono-num">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 font-bold text-[#DC2626]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
              탈락 사유 1
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 font-bold text-[#334155]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
              조건 유의 1
            </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-0.5 font-semibold text-[#475569]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />
                결격 없음 15
              </span>
          </div>
        </div>

        {/* 미니멀 언더라인 탭 스위처 */}
        <div
          role="tablist"
          aria-label="진단서 샘플 보기 탭"
          className="flex items-center border-b border-[#F1F5F9] gap-5"
        >
          {[
            { id: 'timeline' as const, label: '타임라인 충돌' },
            { id: 'strikethrough' as const, label: '등기부 취소선' },
            { id: 'clause' as const, label: '복붙 방어 특약' },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`pb-2 text-xs transition-colors cursor-pointer whitespace-nowrap -mb-px border-b-2 ${
                  active
                    ? 'border-[#0F172A] font-bold text-[#111827]'
                    : 'border-transparent font-medium text-[#64748B] hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* 탭 1: 사업유형별 법정 기준 시점 2분할 면적 다이어그램 */}
        {tab === 'timeline' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <span className="font-medium text-[#64748B]">
                사업유형별 법정 기준 시점(보존등기·착공·전환) 자동 대조
              </span>
              <span className="font-bold text-[#DC2626] font-mono-num shrink-0">
                보존등기 +188일 초과 · 기준선 돌파
              </span>
            </div>

            <div className="relative rounded-xl border border-[#E2E8F0] overflow-hidden">
              <div className="grid grid-cols-2 h-[142px]">
                <div className="bg-[#F8FAFC] p-3 flex flex-col justify-between">
                  <span className="text-[11px] font-semibold text-[#64748B]">
                    안전 구간
                  </span>
                  <span className="text-[10px] text-[#94A3B8] font-mono-num">
                    2022.01.28 이전
                  </span>
                </div>

                <div className="bg-[#FEF2F2] p-3 flex flex-col justify-start items-end">
                  <span className="text-[11px] font-bold text-[#DC2626]">
                    입주권 탈락 구간
                  </span>
                </div>
              </div>

              {/* 중앙 세로 점선: 입주권 마지노선 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 border-l border-dashed border-[#0F172A]"
              />
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[10px] font-bold text-white whitespace-nowrap">
                입주권 마지노선
              </div>

              {/* 가로 기준 축 */}
              <div className="pointer-events-none absolute inset-x-4 top-[74px] flex items-center">
                <div className="w-1/2 h-[2px] bg-[#CBD5E1]" />
                <div className="w-1/2 h-[2px] bg-[#DC2626]" />
              </div>

              {/* 2022.01.28 경계 점 */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[74px] -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border-[1.5px] border-[#0F172A] bg-white"
              />

              {/* 2022.08.04 소유권보존등기일 핀 마커 */}
              <div className="pointer-events-none absolute left-[74%] top-[74px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                <span className="h-3 w-3 rounded-full bg-[#DC2626] ring-4 ring-[#DC2626]/20" />
              </div>
              <div className="pointer-events-none absolute right-2.5 top-[92px] rounded-full bg-white/95 border border-[#FECACA] px-2.5 py-0.5 text-[10px] font-bold text-[#DC2626] whitespace-nowrap font-mono-num">
                2022.08.04 보존등기 (+188일)
              </div>
            </div>

            {/* 하단 법정 기준 시점 비교 */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 border-t border-[#F1F5F9] pt-3 font-mono-num">
              <div className="space-y-0.5">
                <p className="text-[11px] font-medium text-[#64748B] font-sans">
                  입주권 마지노선 (소급 기준일)
                </p>
                <p className="text-[15px] font-extrabold text-[#111827]">
                  2022.01.28
                </p>
              </div>
              <div className="space-y-0.5 border-l border-[#F1F5F9] pl-3 sm:pl-4">
                <p className="text-[11px] font-medium text-[#64748B] font-sans">
                  이 집 최초 등기일 (소유권보존등기)
                </p>
                <p className="text-[15px] font-extrabold text-[#DC2626]">
                  2022.08.04
                </p>
                <p className="text-[10.5px] font-medium text-[#64748B] leading-tight">
                  착공 2022.02.18 (+21일) · 준공 2022.07.15 (+168일)
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'strikethrough' && <RegistryStrikethroughMock theme="light" compact />}

        {tab === 'clause' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#111827]">계약서 복붙용 제1방어 특약</span>
              <span className="text-[11px] font-medium text-[#64748B]">매수자 보호 표준안</span>
            </div>
            <p className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs leading-[1.65] text-[#334155]">
              &ldquo;매도인은 본 물건이 해당 정비구역의 소급 권리산정기준일 위반, 사도 지분 분할 및 1세대 다물권자 귀속 사유에 해당하지 않음을 확인한다. 잔금 전 관할 구청 확인 결과 현금청산 대상 사유가 판명될 경우 매수인은 본 계약을 즉시 해제하고 매도인은 수령한 계약금 전액을 3영업일 내 반환한다.&rdquo;
            </p>
          </div>
        )}
      </div>

      {/* 하단 액션 바: 100% 공개 유료 리포트 샘플 직통 연결 */}
      <Link
        href="/sample-report"
        className="block w-full border-t border-[#F1F5F9] bg-[#F8FAFC] hover:bg-[#F1F5F9] px-5 py-3 text-center text-xs font-extrabold text-[#111827] transition-colors font-mono-num"
      >
        유료 정밀 리포트(29,000원) 완성본 예시 전체 보기 →
      </Link>
    </div>
  );
}
