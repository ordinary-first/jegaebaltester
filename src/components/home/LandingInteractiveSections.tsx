'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  PhoneCall,
  Radar,
  Scale,
} from 'lucide-react';
import XrayTimelinePreview from '@/components/xray/XrayTimelinePreview';

const CONTRAST_ROWS = [
  {
    criteria: '이해충돌 여부',
    agent: '거래 성사 수수료 이해관계 존재',
    chatgpt: '없음 (단, 법령 환각 위험)',
    ours: '이해충돌 0% · 매물 알선 금지',
  },
  {
    criteria: '최신 서울시보 기준일',
    agent: '수동 확인 (누락 가능)',
    chatgpt: '최신 고시문 DB 부재',
    ours: '서울시보·국가법령 자동 감시 (2,246개 구역 DB)',
  },
  {
    criteria: '등기부 취소선 확인',
    agent: '육안 확인 (과거 이력 누락 위험)',
    chatgpt: '말소 취소선 오인식 잦음',
    ours: '취소선 전용 시각 분리 파싱',
  },
  {
    criteria: '서울 조례 예외 규정',
    agent: '경험 의존',
    chatgpt: '조문·부칙 환각 발생',
    ours: '환각 0% 결정론적 17대 법령 대조',
  },
  {
    criteria: '계약 직전 실행 무기',
    agent: '구두 설명 위주',
    chatgpt: '일반적 조언 텍스트',
    ours: '복붙 특약 · 카톡 3톤 · 구청 전화 대본',
  },
];

const ALL_17_RULES: Array<{ item: string; law: string; doc: string }> = [
  {
    item: '권리산정기준일 4시점(허가·착공·사용승인·보존등기) 대조',
    law: '도시정비법 제77조 제1항 제4호 · 빈집특례법 제24조 · 도심복합개발법 제28조',
    doc: '건축물대장 · 등기부 · 서울시보',
  },
  {
    item: '다가구→다세대 전환 (지분 쪼개기) 기준일 및 구 조례 60㎡ 예외',
    law: '서울시 도시정비조례 제36조 제2항 제1호 · 빈집조례 제37조 제2항 제1호 (구 조례 부칙 포함)',
    doc: '건축물대장 · 등기부 표제부',
  },
  {
    item: '도심공공주택복합사업 우선공급기준일 및 1회 승계',
    law: '공공주택특별법 제40조의10 제7항 (2025.01.31 신설)',
    doc: '등기부 갑구 · 국토부 고시',
  },
  {
    item: '필지 분할 및 서울 전역 사도(골목길·지목: 도로) 토허제',
    law: '도시정비법 제77조 제1항 제1호 · 도심복합개발법 제28조 · 서울시 사도 공고',
    doc: '토지대장 · 등기부 표제부',
  },
  {
    item: '투기과열지구 조합원 지위 양도 제한 및 지연 예외',
    law: '도시정비법 제39조 제2항 · 빈집특례법 제24조 제2항 · 도심복합개발법 제15조 제2항',
    doc: '등기부 갑구 · 구역 추진단계',
  },
  {
    item: '동일인 다물권자 · 세대 중첩(분리 배우자) · 결합개발 합산',
    law: '도시정비법 제39조 제1항 제3호 · 제76조 (대법원 2020두36724)',
    doc: '등기부 갑구 · 과세증명서 확인',
  },
  {
    item: '투기과열지구 5년 재당첨 제한 여부 (모아타운 미적용)',
    law: '도시정비법 제72조 제6항 · 주택공급규칙 제54조',
    doc: '매수자 이력 체크리스트',
  },
  {
    item: '근생빌라(근린생활시설 불법 주거) · 오피스텔',
    law: '서울시 도시정비조례 제36조 제1항 · 빈집조례 제37조 제1항',
    doc: '건축물대장 전유부 용도',
  },
  {
    item: '토지 단독 30~90㎡ 과소필지(기준 면적 미만 땅) 대조',
    law: '서울시 도시정비조례 제36조 제1항 제3호 · 빈집조례 제37조 제1항 제2호',
    doc: '토지대장 · 등기부 표제부',
  },
  {
    item: '공유지분 지분별 양도제한(일부 청산) 및 대표 1인 기준',
    law: '도시정비법 제39조 제1항 제1호 · 빈집특례법 제24조 (대법원 2022다228230)',
    doc: '등기부 갑구 소유권 지분',
  },
  {
    item: '무허가건축물 관리대장 부칙 기준',
    law: '서울시 도시정비조례 제2조·제36조 · 빈집조례 제37조 제1항 제1호',
    doc: '건축물대장 · 무허가확인원',
  },
  {
    item: '위반건축물 등재 및 대출·이행강제금 리스크',
    law: '건축법 제79조 · 시중은행 여신규정',
    doc: '건축물대장 표제부',
  },
  {
    item: '취소선 구분 가처분·경매·신탁·과거 임차권등기',
    law: '민사집행법 · 신탁법 · 주택임대차보호법',
    doc: '등기부 갑구·을구(말소 포함)',
  },
  {
    item: '토허제 2년 실거주 · 구역 경계 · 최상층 점검',
    law: '부동산거래신고법 제10조·제11조 · 시행령 제9조 제1항',
    doc: '서울시 고시 · 건축물대장',
  },
  {
    item: '토지·건축물 소유자 분리 취득 합산 기준',
    law: '도시정비법 제77조 제1항 제3호 · 빈집특례법 제24조 · 도심복합개발법 제28조',
    doc: '토지등기부 · 건물등기부',
  },
  {
    item: '재정비촉진지구 존치구역 신축 합산 기준',
    law: '도시재정비촉진법 제33조 · 서울시 조례 2008.07.30 개정(제4657호)',
    doc: '서울시 재정비촉진계획 고시',
  },
  {
    item: '전 소유자 분양신청 미신청 · 민간도심복합 · 비정비·구역 좌초',
    law: '도시정비법 제72조 · 도심복합개발법 · 국토계획법',
    doc: '서울시보 고시 · 조합 확인',
  },
];

const KAKAO_DEMO_TONES = {
  mild: {
    label: '순한맛',
    badge: '가계약 전 탐색용',
    message:
      '소장님, 영등포구 신길동 000-00 매물 너무 마음에 드는데요! 가족들이 다물권자 이슈를 걱정해서, 매도인분 재산세 과세증명서만 한 장 확인하고 바로 가계약금 입금드려도 될까요?',
  },
  standard: {
    label: '표준',
    badge: '본계약 24시간 전',
    message:
      '소장님, 영등포구 신길동 000-00 가계약 전 확인 절차로 매도인분 동일 구역 내 타 물건 보유 여부 확인을 위해 재산세 과세증명서 확인 및 계약서 특약 기재 가능하실까요?',
  },
  firm: {
    label: '단호한맛',
    badge: '얼버무릴 때 선 긋기',
    message:
      '소장님, 영등포구 신길동 000-00은 도시정비법상 다물권자 현금청산 리스크가 있어 매도인 재산세 과세증명서 확인 및 미고지 시 계약 해제·전액 반환 특약이 들어가야 진행 가능합니다.',
  },
} as const;

const LANDING_FAQS = [
  {
    q: '무료로 어디까지 볼 수 있고, 29,000원을 결제하면 무엇이 열리나요?',
    a: '주소만 입력하면 공공 공부 기준 15개 항목이 무료로 자동 판정되며, 등기부등본 PDF를 올리면 17대 항목 전체의 위험 요약(위험·주의·결격 없음)까지 무료로 확인하실 수 있습니다. 29,000원 결제 시 항목별 상세 법령 근거와 추출 날짜, 계약서 복붙 방어 특약, 중개사 카톡 3톤, 구청 전화 대본, 매도인 사실확인서(A4 PDF)가 모두 열립니다.',
  },
  {
    q: '등기부등본 PDF를 올리면 집주인이나 내 개인정보가 유출되지 않나요?',
    a: '걱정하지 않으셔도 됩니다. PDF를 올리는 즉시 사용자 브라우저 안에서 주민등록번호·성명 등 개인정보가 자동으로 마스킹되며, 원본 파일은 서버에 저장되지 않습니다.',
  },
  {
    q: '지금 당장 등기부등본 PDF 파일이 없는데 어떻게 구하나요?',
    a: '우선 PDF 없이 주소만 입력해도 15개 항목을 바로 무료로 확인하실 수 있습니다. 이후 등기부가 필요할 때는 중개사에게 카톡으로 요청하시거나 대한민국 법원 인터넷등기소(iros.go.kr)에서 열람용(1,100원·말소사항 포함)으로 1분 만에 PDF 저장해 올리시면 됩니다. 첨부 창에 1분 따라하기 가이드가 모두 들어 있습니다.',
  },
  {
    q: '중개사에게 매도인 재산세 서류를 달라고 하면 기분 나빠하지 않을까요?',
    a: "그래서 상황별 '중개사 카톡 3톤 생성기(순한맛/표준/단호한맛)'와 중개사가 거절할 때 쓰는 '거부 멘트 4대 대응 대본'을 함께 제공합니다.",
  },
  {
    q: '이 리포트만으로 법적 효력이나 입주권이 최종 확정되나요?',
    a: '《물딱지검사기》는 변호사법을 준수하는 공개 법령·공부 대조 소프트웨어이며 법률 감정이 아닙니다. 최종 확정 전 리스크를 1분 만에 걸러내고, 구청 확인 대본과 계약서 특약으로 매수자를 보호하는 도구입니다.',
  },
  {
    q: '결제했는데 내 등기부 PDF가 잘못 읽히면 어쩌죠?',
    a: '등기부 날짜·취소선·면적·기준일 등 인식·대조 오류가 확인된 경우 24시간 이내 무료 재검사 또는 100% 전액 환불해 드립니다.',
  },
];

type WeaponTab = 'xray' | 'kakao' | 'lie_clause' | 'script';
type KakaoTone = keyof typeof KAKAO_DEMO_TONES;

function scrollToHeroLookupInput() {
  const hero = document.getElementById('hero-lookup-section');
  if (hero) {
    hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // #seoul-address는 readOnly 선택 전용이므로 포커스 대신 공식 주소 검색 모달을 즉시 오픈
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent('open-seoul-address-modal'));
  }, 260);
}

/* 섹션 01 하단 슬림 라이트 전환 바 */
export function Section01LookupValve() {
  return (
    <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F1F5F9] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <p className="text-sm font-bold text-[#111827] leading-snug">
        지금 보고 계신 빌라, 3년 뒤에도 안전할까요?
      </p>
      <button
        type="button"
        onClick={scrollToHeroLookupInput}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
      >
        <span>내 집 물딱지 여부 무료 검증</span>
        <ArrowUp className="h-4 w-4 shrink-0" />
      </button>
    </div>
  );
}

export function ContrastTableSection() {
  const [mobileCompare, setMobileCompare] = useState<'agent' | 'chatgpt'>('agent');

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
          기존 대안과의 비교
        </p>
        <h3 className="text-xl sm:text-[24px] font-bold tracking-[-0.025em] text-[#111827] leading-snug">
          왜 중개사 말이나 무료 검색만으로는 내 돈을 못 지킬까요?
        </h3>
      </div>

      {/* 데스크톱 4열 경량 비교표 */}
      <div className="hidden md:block overflow-x-auto rounded-[14px] border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-left">
              <th className="py-3 px-4 font-semibold text-[#64748B] w-44">비교 항목</th>
              <th className="py-3 px-4 font-semibold text-[#64748B]">현장 중개사 브리핑</th>
              <th className="py-3 px-4 font-semibold text-[#64748B]">무료 ChatGPT · 범용 AI</th>
              <th className="py-3 px-4 font-bold text-[#111827] bg-white border-l border-[#E2E8F0]">
                《물딱지검사기》
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {CONTRAST_ROWS.map((row) => (
              <tr key={row.criteria}>
                <td className="py-3 px-4 font-semibold text-[#111827]">{row.criteria}</td>
                <td className="py-3 px-4 text-[#475569]">{row.agent}</td>
                <td className="py-3 px-4 text-[#475569]">{row.chatgpt}</td>
                <td className="py-3 px-4 font-bold text-[#111827] bg-[#F8FAFC]/60 border-l border-[#F1F5F9]">
                  {row.ours}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 모바일 2열 탭 전환 비교 */}
      <div className="md:hidden space-y-3">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-[#F1F5F9] p-1">
          <button
            type="button"
            onClick={() => setMobileCompare('agent')}
            className={`rounded-full py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              mobileCompare === 'agent'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#64748B]'
            }`}
          >
            중개사 vs 물딱지
          </button>
          <button
            type="button"
            onClick={() => setMobileCompare('chatgpt')}
            className={`rounded-full py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              mobileCompare === 'chatgpt'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#64748B]'
            }`}
          >
            ChatGPT vs 물딱지
          </button>
        </div>

        <div className="divide-y divide-[#F1F5F9] rounded-[14px] border border-[#E2E8F0] bg-white px-4">
          {CONTRAST_ROWS.map((row) => (
            <div key={row.criteria} className="py-3 space-y-1.5">
              <p className="text-xs font-bold text-[#111827]">{row.criteria}</p>
              <div className="grid grid-cols-2 gap-3 text-xs leading-snug">
                <div className="text-[#64748B]">
                  <span className="block text-[10px] font-semibold text-[#94A3B8] mb-0.5">
                    {mobileCompare === 'agent' ? '현장 중개사' : '무료 ChatGPT'}
                  </span>
                  {mobileCompare === 'agent' ? row.agent : row.chatgpt}
                </div>
                <div className="font-bold text-[#111827]">
                  <span className="block text-[10px] font-bold text-[#111827] mb-0.5">
                    물딱지검사기
                  </span>
                  {row.ours}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WeaponDemoAndRulesSection() {
  const [tab, setTab] = useState<WeaponTab>('kakao');
  const [kakaoTone, setKakaoTone] = useState<KakaoTone>('mild');
  const [showAll17, setShowAll17] = useState(false);

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
          04 · 계약 현장 방어 무기
        </p>
        <h2 className="text-[24px] sm:text-[29px] font-bold tracking-[-0.025em] text-[#111827] leading-[1.3]">
          중개사 앞에서 할 말 못 하고 도장 찍으실 건가요? 그대로 복사해 쓰는 4가지 방어 무기
        </h2>
        <p className="text-[14px] sm:text-[15px] text-[#334155] leading-[1.6] max-w-2xl">
          &ldquo;원래 이런 특약 안 넣는다&rdquo;는 거절 멘트까지 미리 대비해 드립니다. 내 집 지번과 기준일이 자동으로 채워집니다.
        </p>
      </div>

      {/* 4개 무기 알약형(Pill) 탭 */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'xray' as const, label: '17대 법령 X-ray', icon: Scale },
          { id: 'kakao' as const, label: '중개사 카톡 3톤', icon: MessageCircle },
          { id: 'lie_clause' as const, label: '거짓말 탐지기·특약', icon: Radar },
          { id: 'script' as const, label: '구청 30초 대본', icon: PhoneCall },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#111827]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 탭별 인터랙티브 프리뷰 컨테이너 */}
      <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {tab === 'xray' && (
          <div className="space-y-4">
            <XrayTimelinePreview
              cutoffDate="2022-01-28"
              cutoffLabel="입주권 마지노선 (기준일)"
              eventDate="2022-08-04"
              eventLabel="이 집 소유권보존등기일"
              deltaBadge="+188일 초과 · 기준선 돌파"
              lawChip="도시정비법 제77조 · 서울시보 고시"
              theme="light"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#F1F5F9] border-t border-[#F1F5F9] pt-3 text-xs">
              <div className="py-1.5 sm:pr-4 flex items-center justify-between">
                <span className="font-semibold text-[#111827]">기준일 4시점 대조</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#DC2626]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                  입주권 탈락 사유
                </span>
              </div>
              <div className="py-1.5 sm:px-4 flex items-center justify-between">
                <span className="font-semibold text-[#111827]">말소 임차권등기</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                  매수 조건 유의
                </span>
              </div>
              <div className="py-1.5 sm:pl-4 flex items-center justify-between">
                <span className="font-semibold text-[#111827]">나머지 15개 항목</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-0.5 text-[11px] font-bold text-[#475569]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />
                  공부 결격 없음
                </span>
              </div>
            </div>
          </div>
        )}

        {tab === 'kakao' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
              <p className="text-xs sm:text-sm font-bold text-[#111827]">
                톤을 눌러보세요. 내 매물 주소와 자치구가 자동 입력된 카톡 문구가 생성됩니다.
              </p>
              <div className="inline-flex rounded-full bg-[#F1F5F9] p-1 gap-1">
                {(['mild', 'standard', 'firm'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setKakaoTone(t)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                      kakaoTone === t
                        ? 'bg-[#0F172A] text-white'
                        : 'text-[#64748B] hover:text-[#111827]'
                    }`}
                  >
                    {KAKAO_DEMO_TONES[t].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-7 flex justify-center">
                <div className="w-full max-w-[380px] rounded-[14px] border border-[#E2E8F0] bg-[#EEF2F6] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                  <div className="bg-white border-b border-[#F1F5F9] px-4 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-bold text-white">
                        중
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#111827] leading-tight">
                          담당 공인중개사
                        </p>
                        <p className="text-[10px] text-[#64748B]">
                          {KAKAO_DEMO_TONES[kakaoTone].label} · {KAKAO_DEMO_TONES[kakaoTone].badge}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-[#94A3B8]">
                      1:1 대화
                    </span>
                  </div>

                  <div className="px-4 py-4 space-y-2.5 min-h-[144px] flex flex-col justify-between">
                    <div className="flex justify-center">
                      <span className="rounded-full bg-slate-900/10 px-2.5 py-0.5 text-[10px] font-medium text-[#475569]">
                        오늘
                      </span>
                    </div>

                    <div className="flex items-end justify-end gap-1.5">
                      <span className="text-[10px] text-[#64748B] shrink-0 pb-0.5 font-mono-num">
                        오후 2:14
                      </span>
                      <div className="relative max-w-[265px] rounded-2xl rounded-tr-sm bg-[#FEE500] px-3.5 py-2.5 text-xs font-semibold text-[#111827] leading-[1.55]">
                        <span
                          aria-hidden="true"
                          className="absolute -right-1.5 top-2.5 h-0 w-0 border-y-[5px] border-y-transparent border-l-[7px] border-l-[#FEE500]"
                        />
                        {KAKAO_DEMO_TONES[kakaoTone].message}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#64748B]">
                    선택된 톤 · {KAKAO_DEMO_TONES[kakaoTone].label}
                  </p>
                  <h3 className="text-[16px] font-bold text-[#111827] leading-snug">
                    {KAKAO_DEMO_TONES[kakaoTone].badge}에 그대로 복사해 보내세요
                  </h3>
                  <p className="text-[13px] text-[#475569] leading-[1.6]">
                    조회한 지번과 구역명이 자동 반영된 카톡 문구와, 서류 거부 시 쓰는 4대 대응 대본을 함께 제공합니다.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                  <button
                    type="button"
                    onClick={scrollToHeroLookupInput}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <span>내 매물 주소 무료 조회하고 카톡 만들기</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <Link
                    href="/sample-report"
                    className="text-xs font-semibold text-[#475569] underline underline-offset-4 hover:text-[#111827]"
                  >
                    완성 샘플 보기 →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'lie_clause' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 divide-y md:divide-y-0 md:divide-x divide-[#F1F5F9]">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#DC2626]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                거부 멘트 대응 · 4대 거짓말 탐지기
              </span>
              <p className="text-sm font-bold text-[#111827]">
                &ldquo;뭘 그렇게 까다롭게 굴어? 싫으면 딴 사람한테 팔게&rdquo;
              </p>
              <p className="text-[13px] text-[#475569] leading-[1.6]">
                <strong className="text-[#DC2626]">즉시 손절:</strong> 떳떳한 1물권자는 1분짜리 재산세 서류 때문에 수억 원 매도를 포기하지 않습니다.
              </p>
            </div>
            <div className="pt-4 md:pt-0 md:pl-5 space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                계약서 특약 · 도시정비법 제122조 확인서
              </span>
              <p className="text-[13px] text-[#334155] leading-[1.6]">
                &ldquo;매도인(배우자·동일 세대원 포함)의 구역 내 타 물권 보유로 단독 입주권이 제한될 경우, 매수인은 위약금 없이 계약을 해제하며 매도인은 기 수령 금원 전액을 즉시 반환한다.&rdquo;
              </p>
              <p className="text-xs text-[#64748B]">
                A4 PDF 인쇄용 매도인 날인 확인서 서식 포함
              </p>
            </div>
          </div>
        )}

        {tab === 'script' && (
          <div className="space-y-2.5 text-xs sm:text-sm leading-relaxed">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
              관할 구청 주거정비과 · 조합 30초 전화 대본
            </span>
            <ol className="divide-y divide-[#F1F5F9] border-t border-[#F1F5F9] text-[#334155]">
              <li className="py-2.5">
                1. &ldquo;안녕하세요, 영등포구 신길동 ○○번지 매수 검토 중입니다. 해당 필지가 구역 경계 내부에 포함되는지 확인 부탁드립니다.&rdquo;
              </li>
              <li className="py-2.5">
                2. &ldquo;해당 구역의 권리산정기준일이 자치구 추천일로 소급 적용되었는지 여쭙고 싶습니다.&rdquo;
              </li>
              <li className="py-2.5">
                3. &ldquo;전 소유자 조합원 분양신청 접수 여부 및 토지거래허가 실거주 요건 적용 대상인지 확인 부탁드립니다.&rdquo;
              </li>
            </ol>
          </div>
        )}
      </div>

      {/* [신뢰 장치 3] 블랙박스 → 화이트박스 17대 법령 근거 투명성 표 */}
      <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
        {/* 히어로에서 이동한 공공 1차 대조 기준 바 */}
        <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] leading-snug">
          <p className="text-[#475569]">
            <strong className="font-semibold text-[#111827]">대조 기준:</strong> 서울 2,246개 활성 정비구역 DB · 서울시보 고시 · 서울시 도시정비조례 · 국토부 건축HUB · 대법원 등기부 항목
          </p>
          <span className="text-[11px] font-semibold text-[#047857] font-mono-num shrink-0">
            서울시보·법령 자동 감시
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-[13px] text-[#334155] leading-[1.6] max-w-3xl">
            AI가 느낌으로 추측하지 않습니다. 1단계 검사는 도시정비법과 서울시 도시정비조례, 구역별 권리산정기준일 고시에 따른 17개 고정 규칙으로 공부를 기계적으로 대조합니다.
          </p>
          <button
            type="button"
            aria-expanded={showAll17}
            onClick={() => setShowAll17((v) => !v)}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#0F172A] hover:bg-white cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>
              {showAll17
                ? '17대 법령 근거 표 접기'
                : '17대 법령·공부 근거 표 보기'}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#64748B] transition-transform ${
                showAll17 ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {showAll17 && (
          <div className="overflow-x-auto rounded-[12px] border border-[#E2E8F0]">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                  <th className="px-3.5 py-2.5 font-semibold">점검 항목</th>
                  <th className="px-3.5 py-2.5 font-semibold">근거 법령·조문</th>
                  <th className="px-3.5 py-2.5 font-semibold">대조 공부</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] bg-white">
                {ALL_17_RULES.map((row) => (
                  <tr key={row.item}>
                    <td className="px-3.5 py-2.5 font-semibold text-[#111827]">
                      <span className="inline-flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#475569] shrink-0 mt-0.5" />
                        <span>{row.item}</span>
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-[#334155]">{row.law}</td>
                    <td className="px-3.5 py-2.5 text-[#64748B]">{row.doc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function LandingFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
          자주 묻는 질문
        </p>
        <h3 className="text-xl sm:text-[26px] font-bold tracking-[-0.025em] text-[#111827]">
          결제 전 가장 많이 물어보시는 5가지
        </h3>
      </div>

      <div className="divide-y divide-[#F1F5F9] rounded-[14px] border border-[#E2E8F0] bg-white px-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {LANDING_FAQS.map((faq, idx) => {
          const isOpen = openIdx === idx;
          const buttonId = `landing-faq-btn-${idx + 1}`;
          const panelId = `landing-faq-panel-${idx + 1}`;
          return (
            <div key={faq.q}>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left text-sm font-bold text-[#111827] hover:text-slate-700 cursor-pointer"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#64748B] shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className={isOpen ? 'pb-3.5' : 'hidden'}
              >
                <p className="text-[13px] sm:text-sm text-[#475569] leading-[1.6]">{faq.a}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FinalCtaAndStickyBar() {
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    const hero = document.getElementById('hero-lookup-section');
    const footer = document.querySelector('footer');
    if (!hero || typeof IntersectionObserver === 'undefined') return;

    let heroVisible = true;
    let footerVisible = false;

    const update = () => setShowSticky(!heroVisible && !footerVisible);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === hero) {
            heroVisible = entry.isIntersecting;
          } else if (footer && entry.target === footer) {
            footerVisible = entry.isIntersecting;
          }
        }
        update();
      },
      { threshold: 0.05 }
    );
    observer.observe(hero);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* 랜딩 내 유일한 다크 네이비 대형 블록 (시각적 무게 중심) */}
      <section className="bg-[#0B1120] px-4 py-12 sm:py-14 text-center text-white">
        <div className="mx-auto max-w-3xl space-y-4">
          <h2 className="text-[24px] sm:text-[32px] font-extrabold tracking-[-0.03em] leading-[1.3] break-keep">
            5년 뒤에 후회할지, 지금 10초 확인할지.
            <br />
            가계약금 보내기 전에만 고를 수 있습니다.
          </h2>
          <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed break-keep">
            이체 버튼을 누르면 어떤 소송으로도 기준일 위반을 되돌릴 수 없습니다.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={scrollToHeroLookupInput}
              className="w-full sm:w-auto sm:min-w-[320px] inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-4 text-sm sm:text-[15px] font-extrabold text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span>내 집 물딱지 여부 지금 바로 검증하기</span>
              <ArrowUp className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* 모바일 전용 하단 스티키 CTA 바 */}
      <div
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0] bg-white/95 backdrop-blur px-4 py-3 shadow-[0_-4px_20px_rgba(15,23,42,0.10)] transition-transform duration-200 ${
          showSticky ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={scrollToHeroLookupInput}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-3 text-sm font-extrabold text-white active:bg-slate-800 cursor-pointer"
        >
          <span>내 집 물딱지 여부 무료 검증</span>
          <ArrowUp className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </>
  );
}
