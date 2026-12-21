'use client';

import { useState } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';

interface KakaoRequestGeneratorProps {
  fullAddress: string;
  unitName: string | null;
  guName: string;
  zoneName: string;
}

type ToneKey = 'mild' | 'standard' | 'firm';

export function buildKakaoRequestMessages(params: {
  fullAddress: string;
  unitName: string | null;
  guName: string;
  zoneName: string;
}) {
  const addrWithUnit = `${params.fullAddress}${params.unitName ? ` ${params.unitName}` : ''}`;
  const gu = params.guName || '해당 자치구';
  const zone = params.zoneName || '이 구역';

  return {
    mild: `소장님, 방금 본 [${addrWithUnit}] 물건 너무 마음에 들어서 진행하고 싶습니다! 다만 제가 재개발은 처음이라 체크리스트대로 확인 중인데, 혹시 집주인분(배우자분 포함)이 ${zone}에 다른 집 없이 1채만 갖고 계신 게 맞을까요? 계약서 쓸 때 ${gu} 재산세 과세증명서 한 장만 같이 확인하고 안전 특약 한 줄 넣으면 바로 진행 가능할 것 같습니다!`,
    standard: `소장님, 내일 계약 준비 감사합니다. 최근 조합설립 이후 집주인이나 배우자분이 같은 구역(${zone})에 집이 더 있으면 새 아파트가 안 나오는 사고가 많다고 해서요. 서로 깔끔하게 진행하려고 내일 계약 시 집주인분과 배우자분 ① ${gu} 지방세 세목별 과세증명서(재산세) ② 주민등록등본 ③ 가족관계증명서 확인을 부탁드려도 될까요? 집이 1채뿐이시면 정부24에서 1분 만에 떼는 서류라 잘 말씀 부탁드립니다.`,
    firm: `소장님, 집주인분 믿지만 나중에 구청 전산에 다물권자로 뜨면 소장님도 중개사고로 난처해지시잖아요. ${gu} 재산세 과세증명서 확인과 다물권 귀책 시 계약해제 특약이 들어가야 계약금 입금이 가능합니다. 어렵다고 하시면 [${addrWithUnit}] 물건은 아쉽지만 보류하겠습니다.`,
  };
}

const TONE_TABS: Array<{
  key: ToneKey;
  badge: string;
  label: string;
  situation: string;
  activeClass: string;
}> = [
  {
    key: 'mild',
    badge: '🟢 순한맛',
    label: '가계약 전 탐색용',
    situation: '까다로워 보이지 않게 부드럽게 집주인 1채 보유 여부와 서류 의사를 먼저 떠볼 때',
    activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-900',
  },
  {
    key: 'standard',
    badge: '🟡 표준',
    label: '본계약 24시간 전',
    situation: '계약 하루 전 중개사에게 재산세 과세증명서·등본·가족관계증명서 3종을 정중히 요청할 때',
    activeClass: 'border-amber-600 bg-amber-50 text-amber-950',
  },
  {
    key: 'firm',
    badge: '🔴 단호한맛',
    label: '중개사가 얼버무릴 때',
    situation: '"괜찮다, 믿어라"며 서류 확인이나 특약을 피할 때 단호하게 선을 그을 때',
    activeClass: 'border-red-600 bg-red-50 text-red-900',
  },
];

export default function KakaoRequestGenerator({
  fullAddress,
  unitName,
  guName,
  zoneName,
}: KakaoRequestGeneratorProps) {
  const [tone, setTone] = useState<ToneKey>('mild');
  const [copied, setCopied] = useState(false);

  const messages = buildKakaoRequestMessages({
    fullAddress,
    unitName,
    guName,
    zoneName,
  });
  const activeTab = TONE_TABS.find((t) => t.key === tone) ?? TONE_TABS[0]!;
  const currentMessage = messages[tone];

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(currentMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 클립보드 미지원 환경 무시
    }
  }

  return (
    <section
      id="kakao-request-kit"
      className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs print-break-inside-avoid"
    >
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-0.5 text-[10px] font-extrabold text-yellow-900">
            <MessageCircle className="h-3 w-3" />
            2단계 집주인 방어 · 무기 1
          </span>
          <h2 className="text-base font-extrabold text-slate-900">
            중개사 발송용 &lsquo;부드러운 재산세 서류 요청 카톡&rsquo; 생성기
          </h2>
          <p className="text-xs text-slate-600">
            진상 손님처럼 보일까 봐 말 못 꺼내실 때, 아래에서 상황별 톤만 골라 그대로 복사해 보내세요. (주소·자치구 자동 입력됨)
          </p>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* 3톤 선택 탭 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {TONE_TABS.map((tab) => {
            const selected = tone === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setTone(tab.key);
                  setCopied(false);
                }}
                className={`rounded-xl border-2 px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                  selected
                    ? tab.activeClass
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-extrabold">{tab.badge}</p>
                <p className="text-[11px] font-semibold opacity-80">{tab.label}</p>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-600">
          <strong>추천 상황:</strong> {activeTab.situation}
        </p>

        {/* 카톡 말풍선 미리보기 + 복사 버튼 */}
        <div className="rounded-2xl border border-yellow-300 bg-[#FEFCE8] p-4 sm:p-5 space-y-3">
          <p className="text-xs sm:text-sm text-slate-900 leading-relaxed whitespace-pre-line font-medium">
            {currentMessage}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-yellow-200">
            <span className="text-[11px] text-slate-600">
              확인 서류: <strong>이 구청에 집주인이 세금 내는 집이 몇 채인지 찍히는 서류</strong> (지방세 세목별 과세증명서)
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer no-print"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  카톡 문구 복사됨
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  카톡 복사하기
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
