'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  HelpCircle,
  MessageCircle,
  PhoneCall,
  Radar,
  Scale,
  ShieldCheck,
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
    ours: '매주 목요일 서울시보 자동 동기화',
  },
  {
    criteria: '등기부 취소선 판독',
    agent: '육안 확인 (과거 이력 누락 위험)',
    chatgpt: '말소 취소선 오인식 잦음',
    ours: 'Vision 취소선 전용 파싱',
  },
  {
    criteria: '서울 조례 5대 부칙',
    agent: '경험 의존',
    chatgpt: '조문·부칙 환각 발생',
    ours: '환각 0% 결정론적 17대 룰셋',
  },
  {
    criteria: '계약 직전 실행 무기',
    agent: '구두 설명 위주',
    chatgpt: '일반적 조언 텍스트',
    ours: '복붙 특약 · 카톡 3톤 · 구청 전화 대본',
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

const KAKAO_DEMO_TONES = {
  mild: {
    label: '순한맛',
    badge: '가계약 전 탐색용',
    message:
      '"소장님, 매물 너무 마음에 드는데요! 요즘 가족들이 다물권자 이슈를 너무 걱정해서, 매도인분 재산세 과세증명서만 한 장 확인하고 바로 가계약금 입금드려도 될까요?"',
  },
  standard: {
    label: '표준',
    badge: '본계약 24시간 전',
    message:
      '"소장님, 가계약 전 확인 절차로 매도인분 동일 구역 내 타 물건 보유 여부 확인을 위해 재산세 과세증명서 확인 및 계약서 특약 기재 가능하실까요?"',
  },
  firm: {
    label: '단호한맛',
    badge: '얼버무릴 때 선 긋기',
    message:
      '"소장님, 도정법상 다물권자 현금청산 리스크가 있어서 매도인 재산세 과세증명서 확인 및 미고지 시 계약 해제·배액배상 특약이 들어가야 가계약 진행 가능합니다."',
  },
} as const;

const LANDING_FAQS = [
  {
    q: '등기부등본 PDF를 올리면 집주인이나 내 개인정보가 유출되지 않나요?',
    a: '걱정하지 않으셔도 됩니다. PDF를 올리는 즉시 사용자 브라우저 안에서 주민등록번호·성명 등 개인정보가 자동으로 마스킹(Zero-PII)되며, 원본 파일은 서버에 저장되지 않습니다.',
  },
  {
    q: '지금 당장 등기부등본 PDF 파일이 없는데 어떻게 구하나요?',
    a: '현장 중개사에게 카톡으로 등기부 PDF를 요청하시거나, 대한민국 법원 인터넷등기소에서 700원·1분 만에 발급받아 그대로 올리시면 됩니다. 정밀 검사 화면에 중개사 요청 카톡 1초 복사 버튼도 준비되어 있습니다.',
  },
  {
    q: '중개사에게 매도인 재산세 서류를 달라고 하면 기분 나빠하지 않을까요?',
    a: "그래서 상황별 '중개사 카톡 3톤 생성기(순한맛/표준/단호한맛)'와 중개사가 거절할 때 쓰는 '거부 멘트 4대 대응 대본(거짓말 탐지기)'을 함께 제공합니다.",
  },
  {
    q: '이 리포트만으로 법적 효력이나 입주권이 최종 확정되나요?',
    a: '《물딱지검사기》는 변호사법을 준수하는 공개 법령·공부 대조 소프트웨어이며 법률 감정이 아닙니다. 최종 확정 전 리스크를 1분 만에 걸러내고, 구청 확인 대본과 계약서 특약으로 매수자를 보호하는 도구입니다.',
  },
  {
    q: '결제했는데 내 등기부 PDF가 잘못 읽히면(오파싱) 어쩌죠?',
    a: '등기부 날짜·취소선·면적 오파싱 발생 시 24시간 이내 100% 전액 환불과 무료 재검사를 보장합니다.',
  },
];

type WeaponTab = 'xray' | 'kakao' | 'lie_clause' | 'script';
type KakaoTone = keyof typeof KAKAO_DEMO_TONES;

function scrollToHeroLookupInput() {
  const input = document.getElementById('seoul-address') as HTMLInputElement | null;
  const hero = document.getElementById('hero-lookup-section');
  if (hero) {
    hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (input) {
    setTimeout(() => {
      input.focus({ preventScroll: true });
    }, 450);
  }
}

export function ContrastTableSection() {
  const [mobileCompare, setMobileCompare] = useState<'agent' | 'chatgpt'>('agent');

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
          3자 비교 매트릭스
        </span>
        <h3 className="text-base sm:text-xl font-extrabold text-slate-900 leading-snug">
          ChatGPT는 지난주 목요일 서울시보를 모르고, 중개사는 계약이 돼야 수수료를 받습니다
        </h3>
      </div>

      {/* 데스크톱 4열 표 */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left">
              <th className="py-3 px-3.5 font-bold text-slate-600 w-36">비교 항목</th>
              <th className="py-3 px-3.5 font-semibold text-slate-500">현장 중개사 브리핑</th>
              <th className="py-3 px-3.5 font-semibold text-slate-500">무료 ChatGPT · 범용 AI</th>
              <th className="py-3 px-3.5 font-extrabold text-slate-900 bg-blue-50/90 border-x border-t border-blue-200 rounded-t-lg">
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
                <td className="py-3 px-3.5 font-extrabold text-slate-900 bg-blue-50/40 border-x border-blue-100">
                  {row.ours}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 모바일 2열 탭 전환 카드 */}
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
                <div className="rounded-lg bg-blue-50/70 border border-blue-200 p-2.5 text-slate-900 font-bold">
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
    </div>
  );
}

export function WeaponDemoAndRulesSection() {
  const [tab, setTab] = useState<WeaponTab>('kakao');
  const [kakaoTone, setKakaoTone] = useState<KakaoTone>('mild');
  const [showAll17, setShowAll17] = useState(false);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div className="space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
          결제 즉시 받는 4대 방어 무기 (인터랙티브 데모)
        </span>
        <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug">
          결제 후 1분, 계약 테이블 위에서 바로 꺼내 쓰는 4가지 방어 무기
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          어려운 법률 보고서가 아닙니다. 중개사에게 그대로 보내는 카톡, 계약서에 그대로 넣는 특약, 구청에 그대로 읽는 대본까지 완성본으로 드립니다.
        </p>
      </div>

      {/* 4개 무기 인터랙티브 탭 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 탭별 인터랙티브 프리뷰 */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        {tab === 'xray' && (
          <div className="space-y-3">
            <XrayTimelinePreview
              cutoffDate="2026-04-24"
              cutoffLabel="신길동 구역 권리산정기준일"
              eventDate="2026-04-25"
              eventLabel="착공 / 전환 기준일"
              deltaBadge="+1일 초과 · RED"
              lawChip="도정법 제77조 · 서울시보 고시"
              theme="dark"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg border border-red-200 bg-white px-3 py-2.5 flex items-center justify-between">
                <span className="font-bold text-slate-800">R01 · 기준일 4시점 대조</span>
                <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
                  RED
                </span>
              </div>
              <div className="rounded-lg border border-orange-200 bg-white px-3 py-2.5 flex items-center justify-between">
                <span className="font-bold text-slate-800">R13 · 말소 임차권등기</span>
                <span className="rounded bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-[#EA580C]">
                  ORANGE
                </span>
              </div>
              <div className="rounded-lg border border-blue-200 bg-white px-3 py-2.5 flex items-center justify-between">
                <span className="font-bold text-slate-800">나머지 15개 항목</span>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-extrabold text-[#1D4ED8]">
                  1단계 미검출
                </span>
              </div>
            </div>
          </div>
        )}

        {tab === 'kakao' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-slate-900">
                톤을 눌러보세요 — 내 매물 주소·자치구가 자동 입력된 카톡 문구가 생성됩니다
              </p>
              <div className="inline-flex rounded-xl bg-slate-200/80 p-1 gap-1">
                {(['mild', 'standard', 'firm'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setKakaoTone(t)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                      kakaoTone === t
                        ? t === 'mild'
                          ? 'bg-[#059669] text-white'
                          : t === 'standard'
                            ? 'bg-amber-600 text-white'
                            : 'bg-[#DC2626] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {KAKAO_DEMO_TONES[t].label}
                  </button>
                ))}
              </div>
            </div>

            {/* 카카오톡 말풍선 스타일 데모 */}
            <div className="rounded-2xl bg-[#BACEE0] p-4 sm:p-5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span>중개사님께 바로 보내는 카톡 미리보기</span>
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-800">
                  {KAKAO_DEMO_TONES[kakaoTone].label} · {KAKAO_DEMO_TONES[kakaoTone].badge}
                </span>
              </div>
              <div className="ml-auto max-w-xl rounded-2xl rounded-tr-sm bg-[#FEE500] px-4 py-3.5 text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed shadow-xs">
                {KAKAO_DEMO_TONES[kakaoTone].message}
              </div>
            </div>

            {/* Section 3.5 카톡 3톤 탭 하단 직결 링크 */}
            <div className="flex justify-end">
              <Link
                href="/inspect/new?plan=pack3"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 transition-colors"
              >
                <span>내 매물 주소로 맞춤 카톡·특약 패키지 만들기</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}

        {tab === 'lie_clause' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-red-200 bg-white p-4 space-y-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
                거짓말 탐지기 · 4대 거부 멘트 대응
              </span>
              <p className="font-extrabold text-slate-900">
                &ldquo;뭘 그렇게 까다롭게 굴어? 싫으면 딴 사람한테 팔게&rdquo;
              </p>
              <p className="text-slate-600 leading-relaxed">
                <strong className="text-[#DC2626]">🔴 즉시 손절:</strong> 떳떳한 1물권자는 1분짜리 재산세 서류 때문에 수억 원 매도를 포기하지 않습니다. 즉시 대처 멘트 4종을 함께 제공합니다.
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-white p-4 space-y-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-extrabold text-[#1D4ED8]">
                <FileCheck2 className="h-3 w-3" />
                계약서 복붙 특약 &amp; 도정법 제122조 확인서
              </span>
              <p className="text-slate-700 leading-relaxed">
                &ldquo;매도인(배우자·동일 세대원 포함)의 구역 내 타 물권 보유로 단독 입주권이 제한될 경우, 매수인은 위약금 없이 계약을 해제하며 매도인은 기 수령 금원 전액을 즉시 반환한다.&rdquo;
              </p>
              <p className="text-[11px] font-semibold text-slate-500">
                ※ A4 PDF 인쇄용 매도인 날인 확인서 서식 포함
              </p>
            </div>
          </div>
        )}

        {tab === 'script' && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs leading-relaxed">
            <div className="flex items-center gap-2 font-extrabold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              관할 구청 주거정비과 · 조합 30초 확인 전화 대본 (자동 맞춤 생성)
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-100">
              <li>
                &ldquo;안녕하세요, 영등포구 신길동 ○○번지 매수 검토 중입니다. 해당 필지가 구역 경계 내부에 정확히 포함되는지 확인 부탁드립니다.&rdquo;
              </li>
              <li>
                &ldquo;해당 구역의 권리산정기준일이 자치구 추천일로 소급 적용되었는지, 2003년 이전 다가구 전환 이력 확인이 필요한지 여쭙고 싶습니다.&rdquo;
              </li>
              <li>
                &ldquo;전 소유자 조합원 분양신청 접수 여부 및 토지거래허가 실거주 요건 적용 대상인지 최종 확인 부탁드립니다.&rdquo;
              </li>
            </ol>
          </div>
        )}
      </div>

      {/* 하단 17대 전체 점검 항목 접이식 드로어 */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          aria-expanded={showAll17}
          onClick={() => setShowAll17((v) => !v)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
        >
          <span>
            {showAll17
              ? '17대 점검 항목 접기'
              : '17대 전체 점검 항목 보기 (R01~R17 · 23대 경계값 테스트 검증)'}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform ${
              showAll17 ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showAll17 && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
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
  );
}

export function LandingFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <HelpCircle className="h-3.5 w-3.5 text-[#1D4ED8]" />
          자주 묻는 질문 (5대 핵심 의심 해소)
        </span>
        <h3 className="text-base sm:text-xl font-extrabold text-slate-900">
          결제 전 가장 많이 물어보시는 5가지
        </h3>
      </div>

      <div className="divide-y divide-slate-200 border-t border-slate-200">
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
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:text-[#1D4ED8] transition-colors"
              >
                <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                  Q. {faq.q}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className={isOpen ? 'pb-4' : 'hidden'}
              >
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.a}</p>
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
    if (!hero || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setShowSticky(!entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Section 7: 다크 네이비 풀-와이드 손실회피 마감 CTA 배너 */}
      <section className="rounded-2xl bg-[#0B1220] px-6 py-8 sm:px-10 sm:py-10 text-center text-white shadow-lg space-y-4">
        <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight leading-snug">
          오늘 밤 가계약금 넣기 전, 딱 1분만 의심하세요
        </h2>
        <p className="text-xs sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
          확신을 갖고 결정하거나, 3억의 손실을 피하거나 — 둘 중 하나입니다.
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={scrollToHeroLookupInput}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-3.5 text-sm sm:text-base font-extrabold text-white hover:bg-blue-600 transition-colors cursor-pointer shadow-md"
          >
            <span>로그인 없이 내 매물 무료 1차 조회하기</span>
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 모바일 전용 하단 스티키 CTA 바 (Hero 이탈 시 슬라이드 업) */}
      <div
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur px-4 py-3 shadow-[0_-4px_20px_rgba(15,23,42,0.12)] transition-transform duration-200 ${
          showSticky ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={scrollToHeroLookupInput}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-3 text-sm font-extrabold text-white active:bg-[#1E40AF] cursor-pointer shadow-sm"
        >
          <span>내 매물 10초 무료 조회하기</span>
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
    </>
  );
}
