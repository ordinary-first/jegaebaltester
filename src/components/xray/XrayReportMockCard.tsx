'use client';

import { useState } from 'react';
import RegistryStrikethroughMock from './RegistryStrikethroughMock';

type MockTab = 'timeline' | 'strikethrough' | 'clause';

export default function XrayReportMockCard() {
  const [tab, setTab] = useState<MockTab>('timeline');

  return (
    <div className="rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] shadow-[0_20px_48px_-12px_rgba(15,23,42,0.10)] overflow-hidden">
      {/* 최상단 3px 딥 네이비 공식 진단서 악센트 바 */}
      <div className="h-[3px] w-full bg-[#0F172A]" />

      {/* 상단 문서 헤더 */}
      <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#64748B]">
          물딱지 X-ray 진단서 · 샘플
        </span>
        <span className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#DC2626]">
          현금청산 고위험
        </span>
      </div>

      {/* 본문: 1겹 평탄화 구조 (헤어라인 + 여백) */}
      <div className="px-5 pt-4 pb-5 space-y-4">
        {/* 위치 · 핵심 판정 1줄 · 요약 스트립 */}
        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[#64748B]">
            서울 영등포구 ○○동 · 신통기획 후보지
          </p>
          <p className="text-[17px] font-extrabold text-[#0F172A] leading-snug tracking-[-0.02em]">
            등기부는 깨끗하지만, 2004년 지분 쪼개기로{' '}
            <span className="text-[#DC2626]">입주권 탈락 위험</span>
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 text-xs font-mono-num">
            <span className="font-bold text-[#DC2626]">위험(RED) 1</span>
            <span className="text-[#CBD5E1]">·</span>
            <span className="font-bold text-[#D97706]">주의(ORANGE) 1</span>
            <span className="text-[#CBD5E1]">·</span>
            <span className="font-semibold text-[#334155]">1단계 미검출 15</span>
          </div>
        </div>

        {/* 미니멀 언더라인 탭 스위처 */}
        <div
          role="tablist"
          aria-label="진단서 샘플 보기 탭"
          className="flex items-center border-b border-[#E5E7EB] gap-5"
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
                className={`pb-2.5 text-xs transition-colors cursor-pointer whitespace-nowrap -mb-px border-b-2 ${
                  active
                    ? 'border-[#0F172A] font-bold text-[#0F172A]'
                    : 'border-transparent font-medium text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* 탭 1: "입주권 마지노선 돌파" 2분할 면적 다이어그램 */}
        {tab === 'timeline' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#64748B]">
                서울시 도시정비조례 부칙 경계 대조
              </span>
              <span className="font-bold text-[#DC2626] font-mono-num">
                +168일 초과 · 기준선 돌파
              </span>
            </div>

            {/* 2분할 면적 다이어그램: 좌측 안전 구간(#F8FAFC) / 중앙 세로 점선 / 우측 위험 구간(#FEF2F2) */}
            <div className="relative rounded-lg border border-[#E5E7EB] overflow-hidden">
              <div className="grid grid-cols-2 h-[126px]">
                {/* 좌측 안전 구간 */}
                <div className="bg-[#F8FAFC] p-3 flex flex-col justify-between">
                  <span className="text-[11px] font-semibold text-[#64748B]">
                    안전 구간
                  </span>
                  <span className="text-[10px] text-[#94A3B8] font-mono-num">
                    2003.12.30 이전
                  </span>
                </div>

                {/* 우측 현금청산 위험 구간 */}
                <div className="bg-[#FEF2F2] p-3 flex flex-col justify-between items-end">
                  <span className="text-[11px] font-bold text-[#DC2626]">
                    현금청산 위험 구간
                  </span>
                  <span className="text-[10px] text-[#DC2626]/80 font-mono-num">
                    기준일 이후 전환
                  </span>
                </div>
              </div>

              {/* 중앙 세로 점선: 입주권 마지노선 (2003.12.30) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-[#0F172A]"
              />
              <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold text-white whitespace-nowrap">
                입주권 마지노선
              </div>

              {/* 가로 기준 축 + 우측 위험 구간 내 전환일 핀 마커 */}
              <div className="pointer-events-none absolute inset-x-4 top-[68px] flex items-center">
                <div className="w-1/2 h-[2px] bg-[#CBD5E1]" />
                <div className="w-1/2 h-[2px] bg-[#DC2626]" />
              </div>

              {/* 2003.12.30 경계 점 */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[68px] -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border-2 border-[#0F172A] bg-white"
              />

              {/* 2004.06.15 전환일 핀 마커 (+168일 초과) */}
              <div className="pointer-events-none absolute left-[74%] top-[68px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                <span className="h-3 w-3 rounded-full bg-[#DC2626] ring-4 ring-[#DC2626]/20" />
              </div>
              <div className="pointer-events-none absolute left-[74%] top-[80px] -translate-x-1/2 rounded bg-white/95 border border-[#FECACA] px-2 py-0.5 text-[10px] font-extrabold text-[#DC2626] whitespace-nowrap font-mono-num shadow-2xs">
                2004.06.15 전환 (+168일 초과)
              </div>
            </div>

            {/* 하단 기준일 비교: 테두리 박스 삭제 → 1px 수평선 아래 2열 클린 타이포 */}
            <div className="grid grid-cols-2 gap-4 border-t border-[#E5E7EB] pt-3.5 font-mono-num">
              <div className="space-y-0.5">
                <p className="text-[11px] font-medium text-[#64748B] font-sans">
                  입주권 마지노선
                </p>
                <p className="text-[15px] font-extrabold text-[#0F172A]">
                  2003.12.30
                </p>
              </div>
              <div className="space-y-0.5 border-l border-[#E5E7EB] pl-4">
                <p className="text-[11px] font-medium text-[#64748B] font-sans">
                  이 집 다세대 전환일
                </p>
                <p className="text-[15px] font-extrabold text-[#DC2626]">
                  2004.06.15
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'strikethrough' && <RegistryStrikethroughMock theme="light" compact />}

        {tab === 'clause' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#0F172A]">계약서 복붙용 제1방어 특약</span>
              <span className="text-[11px] font-medium text-[#64748B]">매수자 보호 표준안</span>
            </div>
            <p className="border-l-2 border-[#0F172A] pl-3.5 text-xs leading-[1.7] text-[#334155]">
              &ldquo;매도인은 본 물건이 해당 정비구역의 권리산정기준일 위반, 2003.12.30 이후 다가구→다세대 전환 및 동일 세대 다물권자 귀속 사유에 해당하지 않음을 확인한다. 잔금 전 관할 구청 확인 결과 현금청산 대상 사유가 판명될 경우 매수인은 본 계약을 즉시 해제하고 매도인은 수령한 계약금 전액을 3영업일 내 반환한다.&rdquo;
            </p>
          </div>
        )}
      </div>

      {/* 하단 액션 바: 연한 슬레이트 푸터(#F8FAFC) + #0F172A 볼드 텍스트 버튼 */}
      <button
        type="button"
        onClick={() => {
          const input = document.getElementById('seoul-address') as HTMLInputElement | null;
          const hero = document.getElementById('hero-lookup-section');
          if (hero) {
            hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          if (input) {
            setTimeout(() => {
              input.focus({ preventScroll: true });
              const form = input.closest('form');
              form?.classList.add('ring-4', 'ring-slate-900/20');
              setTimeout(() => {
                form?.classList.remove('ring-4', 'ring-slate-900/20');
              }, 1100);
            }, 250);
          }
        }}
        className="w-full border-t border-[#E5E7EB] bg-[#F8FAFC] hover:bg-[#F1F5F9] px-5 py-3.5 text-center text-xs font-extrabold text-[#0F172A] transition-colors cursor-pointer"
      >
        내 매물도 1분 만에 판독하기 ↑
      </button>
    </div>
  );
}
