'use client';

import { useState } from 'react';
import { AlertTriangle, CalendarClock, FileCheck2, FileText, ShieldAlert } from 'lucide-react';
import XrayTimelinePreview from './XrayTimelinePreview';
import RegistryStrikethroughMock from './RegistryStrikethroughMock';

type MockTab = 'timeline' | 'strikethrough' | 'clause';

export default function XrayReportMockCard() {
  const [tab, setTab] = useState<MockTab>('timeline');

  return (
    <div className="rounded-2xl border border-slate-700/60 bg-[#0B1220] p-4 sm:p-5 text-[#F8FAFC] shadow-xl space-y-3.5">
      {/* 최상단 한 줄 적발 배너 */}
      <div className="rounded-xl border border-red-500/40 bg-red-950/50 px-3 py-2 flex items-start gap-2 text-[11px] font-bold text-red-200 leading-snug">
        <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0 mt-0.5" />
        <span>
          등기부는 깨끗했지만 2004년 지분 쪼개기(R02)로 현금청산 고위험 포착
        </span>
      </div>

      {/* 다크 인스펙션 상단 바 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-400">
            <ShieldAlert className="h-3.5 w-3.5" />
            실제 리포트 X-ray 미리보기
          </div>
          <p className="text-xs font-semibold text-slate-300">
            서울 영등포구 ○○동 · 신통기획 후보지 (비식별 샘플)
          </p>
        </div>

        {/* 요약 신호등 칩 (PASS 12 영구 삭제 → 1단계 미검출 15 교정) */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold font-mono-num">
          <span className="rounded-md bg-red-600/20 border border-red-500/40 px-2 py-0.5 text-red-300">
            RED 1
          </span>
          <span className="rounded-md bg-orange-600/20 border border-orange-500/40 px-2 py-0.5 text-orange-300">
            ORANGE 1
          </span>
          <span className="rounded-md bg-blue-500/20 border border-blue-400/40 px-2 py-0.5 text-sky-200">
            1단계 미검출 15
          </span>
        </div>
      </div>

      {/* 3개 인터랙티브 탭 */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-900/90 p-1 border border-slate-800">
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
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 탭 본문 */}
      {tab === 'timeline' && (
        <XrayTimelinePreview
          cutoffDate="2003-12-30"
          cutoffLabel="서울 조례 부칙 기준"
          eventDate="2004-06-15"
          eventLabel="다가구→다세대 전환"
          deltaBadge="부칙 경과 · R02 RED"
          lawChip="서울시 도시정비조례 부칙"
          theme="dark"
          compact
        />
      )}

      {tab === 'strikethrough' && <RegistryStrikethroughMock theme="dark" compact />}

      {tab === 'clause' && (
        <div className="rounded-xl border border-slate-700/60 bg-slate-900/70 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-emerald-300">계약서 복붙용 제1방어 특약</span>
            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 font-semibold">
              실전 서식 포함
            </span>
          </div>
          <div className="rounded-lg border border-slate-700/80 bg-[#0B1220] p-3 text-[11px] leading-relaxed text-slate-200 space-y-1.5">
            <p className="font-semibold text-white">
              [분양자격 결격 시 원상회복 해제 특약]
            </p>
            <p className="text-slate-300">
              매도인은 본 물건이 해당 정비구역의 권리산정기준일 위반, 2003.12.30 이후 다가구→다세대 전환 및 동일 세대 다물권자 귀속 사유에 해당하지 않음을 확인한다. 잔금 전 관할 구청 확인 결과 현금청산 대상 사유가 판명될 경우 매수인은 본 계약을 즉시 해제하고 매도인은 수령한 계약금 전액을 3영업일 내 반환한다.
            </p>
          </div>
          <p className="text-[10px] text-slate-400">
            ※ 검출된 위험 신호(RED/ORANGE)에 맞춰 특약 3~5조항과 구청 30초 전화 대본이 자동 생성됩니다.
          </p>
        </div>
      )}

      {/* Section 3.5 위젯 전환 직결 푸터 바 */}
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
              input.classList.add('ring-4', 'ring-[#1D4ED8]/40', 'border-[#1D4ED8]');
              setTimeout(() => {
                input.classList.remove('ring-4', 'ring-[#1D4ED8]/40');
              }, 1400);
            }, 300);
          }
        }}
        className="w-full rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-center text-xs font-extrabold text-sky-300 hover:bg-sky-500/20 hover:text-white transition-colors cursor-pointer"
      >
        내 매물도 이렇게 1분 만에 판독하기 ↑
      </button>
    </div>
  );
}
