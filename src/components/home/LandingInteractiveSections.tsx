'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  PhoneCall,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import XrayTimelinePreview from '@/components/xray/XrayTimelinePreview';

const CONTRAST_ROWS = [
  {
    criteria: '이해충돌 여부',
    agent: '계약 성사 시 수수료 수취 (매수 권유 편향)',
    chatgpt: '중립적이나 책임 구조 부재',
    ours: '이해충돌 0% (매물 알선·분양 광고 없음)',
  },
  {
    criteria: '서울시보 최신 고시',
    agent: '소급 추천일·사도 토허제 누락 빈번',
    chatgpt: '지난주 목요일 서울시보 고시 데이터 없음',
    ours: '매주 목요일 서울시보 검수 DB 반영',
  },
  {
    criteria: '등기부 취소선 판독',
    agent: '육안 확인 (말소 이력 누락 위험)',
    chatgpt: '텍스트 추출 시 취소선(말소) 오인식 잦음',
    ours: '로컬 PII 마스킹 + Vision 취소선 전용 파싱',
  },
  {
    criteria: '서울 조례 5대 부칙',
    agent: '1989·2003·2008·2010 경과규정 혼동',
    chatgpt: '날짜 경계값·예외에서 환각 발생',
    ours: '100% 결정론적 코드 (v2.1 · 23대 경계값 검증)',
  },
  {
    criteria: '계약 직전 실행 무기',
    agent: '구두 설명 위주 (집주인 숨은 집 조회 불가)',
    chatgpt: '일반론 조언',
    ours: '중개사 카톡 3종 + 거짓말 탐지기 + 안전 특약·확인서 PDF + 구청 30초 대본',
  },
];

const TOP_4_TRAPS = [
  {
    code: 'R01 · RED',
    title: '권리산정기준일 +1일 착공·지분쪼개기',
    desc: '자치구 추천일 소급 고시 기준일 당일·이후 신축 및 분할을 1일 단위로 대조합니다.',
  },
  {
    code: 'R02 · RED',
    title: '2003.12.30 부칙 다가구→다세대 전환',
    desc: '건축물대장 위반 표기가 없어도 부칙 이후 전환된 빌라의 분양자격 제한을 점검합니다.',
  },
  {
    code: 'R04 · RED',
    title: '서울 전역 사도(지목: 도로) 토허제 함정',
    desc: '브이월드 토지대장 지목 조회로 도로 필지 지분 쪼개기 및 토허제 대상 여부를 포착합니다.',
  },
  {
    code: 'R13 · ORANGE',
    title: '등기부 말소 취소선·가처분·신탁·임차권',
    desc: '취소선이 그어진 과거 말소 이력과 현재 유효한 권리 하자를 Vision으로 정밀 분리합니다.',
  },
];

const ALL_17_RULES = [
  'R01. 권리산정기준일 4시점(허가·착공·사용승인·보존등기) 대조',
  'R02. 다가구→다세대 전환 (2003.12.30 부칙 · 60㎡ 기준)',
  'R03. 도심공공주택복합사업 우선공급기준일',
  'R04. 필지 분할 및 서울 전역 사도(지목: 도로) 토허제',
  'R05. 투기과열지구 조합원 지위 양도 제한 (2018.1.24·지연 예외)',
  'R06. 동일인 다물권자 · 세대 중첩(분리 배우자) · 결합개발 합산',
  'R07. 투기과열지구 5년 재당첨 제한 여부',
  'R08. 근린생활시설 불법 주거 (근생빌라)',
  'R09. 토지 단독 30~90㎡ 과소필지 및 2010.07.16 삭제 부칙',
  'R10. 공유지분 지분별 양도제한(일부 청산) 및 대표 1인 기준',
  "R11. 무허가건축물('뚜껑') 1989.01.24 관리대장 부칙",
  'R12. 위반건축물 등재 및 대출·이행강제금 리스크',
  'R13. 취소선 구분 가처분·경매·신탁·과거 임차권등기',
  'R14. 토허제 2년 실거주·구역 경계·탑층·최신 서울시보',
  'R15. 토지·건축물 소유자 분리 취득 (도정법 제77조 3호 합산)',
  'R16. 재정비촉진지구 존치구역 2008.07.30 신축 합산',
  'R17. 전 소유자 분양신청 미신청 · 민간도심복합 · 점선 구역 좌초',
];

type WeaponTab = 'rules' | 'timeline' | 'clause' | 'script';

export function ContrastAndRulesSection() {
  const [mobileCompare, setMobileCompare] = useState<'agent' | 'chatgpt'>('agent');
  const [showAll14, setShowAll14] = useState(false);

  return (
    <div className="space-y-8">
      {/* 섹션 2: 3자 대립 비교 (데스크톱 4열 표 / 모바일 2열 탭 카드) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
            왜 일반 앱이나 ChatGPT가 아닌가요?
          </span>
          <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
            ChatGPT는 지난주 목요일 서울시보 권리산정기준일을 모릅니다
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            매물을 알선하지 않기에, 가계약 전 확인해야 할 위험 신호만 가장 냉정하게 대조합니다.
          </p>
        </div>

        {/* 데스크톱 4열 표 */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left">
                <th className="py-3 px-3.5 font-bold text-slate-600 w-36">비교 기준</th>
                <th className="py-3 px-3.5 font-semibold text-slate-500">현장 중개사 브리핑</th>
                <th className="py-3 px-3.5 font-semibold text-slate-500">무료 ChatGPT / 범용 AI</th>
                <th className="py-3 px-3.5 font-extrabold text-slate-900 bg-blue-50/80 border-x border-t border-blue-200 rounded-t-lg">
                  《물딱지검사기》
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CONTRAST_ROWS.map((row) => (
                <tr key={row.criteria}>
                  <td className="py-3 px-3.5 font-bold text-slate-800">{row.criteria}</td>
                  <td className="py-3 px-3.5 text-slate-600">{row.agent}</td>
                  <td className="py-3 px-3.5 text-slate-600">{row.chatgpt}</td>
                  <td className="py-3 px-3.5 font-bold text-slate-900 bg-blue-50/40 border-x border-blue-100">
                    {row.ours}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 모바일(390px) 2열 탭 전환 카드 */}
        <div className="md:hidden space-y-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMobileCompare('agent')}
              className={`rounded-lg py-2 text-xs font-bold transition-colors cursor-pointer ${
                mobileCompare === 'agent'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              중개사 vs 물딱지
            </button>
            <button
              type="button"
              onClick={() => setMobileCompare('chatgpt')}
              className={`rounded-lg py-2 text-xs font-bold transition-colors cursor-pointer ${
                mobileCompare === 'chatgpt'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              ChatGPT vs 물딱지
            </button>
          </div>

          <div className="space-y-2">
            {CONTRAST_ROWS.map((row) => (
              <div
                key={row.criteria}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2"
              >
                <p className="text-xs font-extrabold text-slate-900">{row.criteria}</p>
                <div className="grid grid-cols-2 gap-2 text-[11px] leading-snug">
                  <div className="rounded-lg bg-white border border-slate-200 p-2.5 text-slate-600">
                    <span className="block text-[10px] font-bold text-slate-400 mb-1">
                      {mobileCompare === 'agent' ? '현장 중개사' : '무료 ChatGPT'}
                    </span>
                    {mobileCompare === 'agent' ? row.agent : row.chatgpt}
                  </div>
                  <div className="rounded-lg bg-blue-50/70 border border-blue-200 p-2.5 text-slate-900 font-semibold">
                    <span className="block text-[10px] font-extrabold text-[#1D4ED8] mb-1">
                      물딱지검사기
                    </span>
                    {row.ours}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 대표 4대 치명 함정 + 14대 전체 보기 아코디언 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              결정론적 법령 룰셋 엔진
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              서울 재개발 대표 4대 치명 함정 + 17대 정밀 대조 범위 (v2.1)
            </h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 font-mono-num">
            23대 경계값 테스트 검증
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TOP_4_TRAPS.map((trap) => (
            <div
              key={trap.code}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5"
            >
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold font-mono-num ${
                  trap.code.includes('RED')
                    ? 'bg-red-50 text-[#DC2626] border border-red-200'
                    : 'bg-orange-50 text-[#EA580C] border border-orange-200'
                }`}
              >
                <AlertTriangle className="h-3 w-3" />
                {trap.code}
              </span>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                {trap.title}
              </h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">{trap.desc}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setShowAll14((v) => !v)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <span>{showAll14 ? '17대 항목 접기' : '17대 전체 점검 항목 보기 (R01~R17)'}</span>
            <ChevronDown
              className={`h-4 w-4 text-slate-500 transition-transform ${
                showAll14 ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showAll14 && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700 pt-2">
              {ALL_17_RULES.map((item) => (
                <div key={item} className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#059669] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function WeaponPreviewSection() {
  const [tab, setTab] = useState<WeaponTab>('rules');

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
          결제 즉시 확보하는 실전 산출물
        </span>
        <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
          결제 시 바로 받아보는 4가지 계약 방어 무기
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">
          단순 위험 표시로 끝나지 않고, 가계약 현장에서 바로 복사해 쓰는 실전 도구를 제공합니다.
        </p>
      </div>

      {/* 4개 무기 탭 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 'rules' as const, label: '17대 법령 판정표', icon: Scale },
          { id: 'timeline' as const, label: '타임라인 X-ray', icon: CalendarClock },
          { id: 'clause' as const, label: '계약서 복붙 특약', icon: FileCheck2 },
          { id: 'script' as const, label: '구청 30초 전화 대본', icon: PhoneCall },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 무기별 실제 산출물 샘플 UI */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        {tab === 'rules' && (
          <div className="space-y-2 text-xs">
            {[
              {
                id: 'R01',
                grade: 'RED',
                style: 'bg-red-100 text-[#DC2626]',
                title: '권리산정기준일 이후 착공·지분쪼개기 경계 대조',
                law: '도시 및 주거환경정비법 제77조',
              },
              {
                id: 'R13',
                grade: 'ORANGE',
                style: 'bg-orange-100 text-[#EA580C]',
                title: '과거 말소 임차권등기명령 이력 감지 (잔금 동시말소 점검)',
                law: '주택임대차보호법 제3조의3',
              },
              {
                id: 'R02',
                grade: '미검출',
                style: 'bg-blue-100 text-[#1D4ED8]',
                title: '2003.12.30 부칙 다가구→다세대 전환 해당 신호 미검출',
                law: '서울시 도시정비조례 부칙',
              },
            ].map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-3"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`rounded px-2 py-0.5 text-[10px] font-extrabold font-mono-num ${r.style}`}>
                    {r.id} · {r.grade}
                  </span>
                  <span className="font-bold text-slate-900">{r.title}</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">{r.law}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'timeline' && (
          <XrayTimelinePreview
            cutoffDate="2026-04-24"
            cutoffLabel="신길동 구역 권리산정기준일"
            eventDate="2026-04-25"
            eventLabel="착공 / 전환 기준일"
            deltaBadge="+1일 초과 · RED"
            lawChip="도정법 제77조 · 서울시보 고시"
            theme="dark"
          />
        )}

        {tab === 'clause' && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs leading-relaxed">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-900">
                제1특약 · 입주권(분양자격) 결격 사유 발생 시 계약 해제 및 반환
              </span>
              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                원클릭 복사 지원
              </span>
            </div>
            <p className="text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-100">
              &ldquo;본 계약 체결 후 잔금일 전까지 관할 구청 주거정비과 확인 결과, 매도인의 동일 구역 내 다물권 보유·권리산정기준일 위반·다가구→다세대 전환 등 공부상 확인되지 않은 사유로 조합원 분양대상에서 제외될 위험이 판명될 경우, 매수인은 위약금 없이 본 계약을 해제할 수 있으며 매도인은 기 수령 금원 전액을 즉시 반환한다.&rdquo;
            </p>
          </div>
        )}

        {tab === 'script' && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs leading-relaxed">
            <div className="flex items-center gap-2 font-extrabold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              관할 구청 주거정비과 30초 확인 전화 대본 (자동 맞춤 생성)
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-100">
              <li>&ldquo;안녕하세요, 영등포구 신길동 ○○번지 매수 검토 중입니다. 해당 필지가 구역 경계 내부에 정확히 포함되는지 확인 부탁드립니다.&rdquo;</li>
              <li>&ldquo;해당 구역의 권리산정기준일이 자치구 추천일로 소급 적용되었는지, 2003년 이전 다가구 전환 이력 확인이 필요한지 여쭙고 싶습니다.&rdquo;</li>
              <li>&ldquo;사도(도로) 지분 포함 여부 및 토지거래허가 실거주 요건 적용 대상인지 최종 확인 부탁드립니다.&rdquo;</li>
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
