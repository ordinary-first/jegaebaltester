'use client';

import { useState } from 'react';
import { CalendarClock, FileCheck2, FileText } from 'lucide-react';
import RegistryStrikethroughMock from './RegistryStrikethroughMock';

type MockTab = 'timeline' | 'strikethrough' | 'clause';

export default function XrayReportMockCard() {
  const [tab, setTab] = useState<MockTab>('timeline');

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0B1120] text-[#F8FAFC] shadow-2xl overflow-hidden">
      {/* 최상단 계측기 문서 코드 헤더 바 */}
      <div className="border-b border-slate-800 bg-slate-950/70 px-4 py-2.5 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
        <span className="tracking-wider">SPECIMEN #R02 · 17 RULES DETERMINISTIC ENGINE</span>
        <span className="text-red-400 font-bold">R02 RED</span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* 상단 대상 정보 & 신호등 요약 */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3.5">
          <div className="space-y-1">
            <p className="text-xs font-bold text-white">
              서울 영등포구 ○○동 · 신통기획 후보지
            </p>
            <p className="text-[11px] text-red-300 leading-snug">
              등기부는 깨끗했지만 2004년 지분 쪼개기(R02)로 현금청산 고위험 포착
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold font-mono-num">
            <span className="rounded-full bg-red-500/15 border border-red-500/40 px-2 py-0.5 text-red-300">
              RED 1
            </span>
            <span className="rounded-full bg-amber-500/15 border border-amber-500/40 px-2 py-0.5 text-amber-300">
              ORANGE 1
            </span>
            <span className="rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-slate-300">
              1단계 미검출 15
            </span>
          </div>
        </div>

        {/* 3개 인터랙티브 탭 */}
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
          {[
            { id: 'timeline' as const, label: '타임라인 충돌', icon: CalendarClock },
            { id: 'strikethrough' as const, label: '등기부 취소선', icon: FileText },
            { id: 'clause' as const, label: '복붙 방어 특약', icon: FileCheck2 },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F172A]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* 탭 1: 1px 수평 눈금선(Timeline Ruler) 계측기 시각화 */}
        {tab === 'timeline' && (
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 space-y-4">
            <div className="flex items-center justify-between text-[11px] font-mono-num">
              <span className="text-slate-400">서울시 도시정비조례 부칙 경계 대조</span>
              <span className="font-bold text-red-400">+168일 초과 · 충돌</span>
            </div>

            {/* 1px 수평 눈금선 계측기 */}
            <div className="relative pt-7 pb-5">
              {/* 눈금 마커 */}
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mb-1.5">
                <span>2003.01</span>
                <span>2003.12</span>
                <span>2004.06</span>
                <span>2005.01</span>
              </div>
              <div className="relative h-px w-full bg-slate-700">
                {/* 작은 눈금 틱 */}
                <div className="absolute left-0 -top-1 h-2 w-px bg-slate-600" />
                <div className="absolute left-1/3 -top-1.5 h-3 w-px bg-slate-400" />
                <div className="absolute left-2/3 -top-1.5 h-3 w-px bg-red-500" />
                <div className="absolute right-0 -top-1 h-2 w-px bg-slate-600" />
                {/* 초과 구간 빨간 바 */}
                <div className="absolute left-1/3 right-1/3 -top-[1px] h-[3px] bg-[#DC2626]" />
                {/* 기준일 점 */}
                <span className="absolute left-1/3 -top-1.5 -translate-x-1/2 h-3 w-3 rounded-full border-2 border-slate-200 bg-[#0B1120]" />
                {/* 전환일 충돌 점 */}
                <span className="absolute left-2/3 -top-1.5 -translate-x-1/2 h-3 w-3 rounded-full bg-[#DC2626] ring-4 ring-red-500/25" />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-mono-num">
                <div className="rounded-md border border-slate-800 bg-slate-900/80 px-2.5 py-2">
                  <p className="text-[10px] text-slate-400">부칙 기준일</p>
                  <p className="font-bold text-slate-100">2003.12.30</p>
                </div>
                <div className="rounded-md border border-red-500/40 bg-red-950/30 px-2.5 py-2">
                  <p className="text-[10px] text-red-300">다가구→다세대 전환</p>
                  <p className="font-bold text-red-300">2004.06.15</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'strikethrough' && <RegistryStrikethroughMock theme="dark" compact />}

        {tab === 'clause' && (
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-white">계약서 복붙용 제1방어 특약</span>
              <span className="text-[10px] text-slate-400 font-mono">CLAUSE #01</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              &ldquo;매도인은 본 물건이 해당 정비구역의 권리산정기준일 위반, 2003.12.30 이후 다가구→다세대 전환 및 동일 세대 다물권자 귀속 사유에 해당하지 않음을 확인한다. 잔금 전 관할 구청 확인 결과 현금청산 대상 사유가 판명될 경우 매수인은 본 계약을 즉시 해제하고 매도인은 수령한 계약금 전액을 3영업일 내 반환한다.&rdquo;
            </p>
          </div>
        )}
      </div>

      {/* 하단 전환 직결 푸터 바 */}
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
        className="w-full border-t border-slate-800 bg-slate-900/90 px-4 py-3 text-center text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
      >
        내 매물도 1분 만에 판독하기 ↑
      </button>
    </div>
  );
}
