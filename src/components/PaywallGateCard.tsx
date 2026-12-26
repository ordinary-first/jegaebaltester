'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Gift,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { PlanType } from '@/lib/payment/adapter';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

interface PaywallGateCardProps {
  reportId: string;
  flaggedCount: number;
  redCount?: number;
}

const SELECTABLE_PLANS: Array<{
  planType: PlanType;
  badge: string;
  badgePrimary: boolean;
  title: string;
  anchorPrice: string;
  priceText: string;
  subText: string;
}> = [
  {
    planType: 'PACK3_59K',
    badge: '2채 이상 비교 시 1,000원 차이 · 건당 19,667원',
    badgePrimary: true,
    title: '임장 후보 3건 패스 (60일)',
    anchorPrice: '99,000원',
    priceText: '59,000원',
    subText: '60일 내 3개 매물 정밀 X-ray + 3건 나란히 비교표 (VAT 포함)',
  },
  {
    planType: 'SINGLE_29K',
    badge: '41% 오픈 특가',
    badgePrimary: false,
    title: '단건 정밀 X-ray 리포트',
    anchorPrice: '49,000원',
    priceText: '29,000원',
    subText: '1개 물건 17대 정밀 판정 + 방어 특약 + 구청 대본 (VAT 포함)',
  },
];

export default function PaywallGateCard({
  reportId,
  flaggedCount,
  redCount = 0,
}: PaywallGateCardProps) {
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('PACK3_59K');
  const [agreed, setAgreed] = useState(false);
  const [agreementWarning, setAgreementWarning] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);

  const checkboxRef = useRef<HTMLInputElement | null>(null);
  const agreementBoxRef = useRef<HTMLDivElement | null>(null);

  // 메인/검사 페이지에서 선택한 플랜(?plan=single|pack3)을 티저 페이월까지 영속 유지
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get('plan') ?? '').toLowerCase();
      const stored = (window.sessionStorage.getItem('mtj_preferred_plan') ?? '').toLowerCase();
      const pref = q || stored;
      if (pref === 'single') {
        setSelectedPlan('SINGLE_29K');
      } else if (pref === 'pack3') {
        setSelectedPlan('PACK3_59K');
      }
    } catch {
      // 무시
    }
  }, []);

  const activePlan =
    SELECTABLE_PLANS.find((p) => p.planType === selectedPlan) ?? SELECTABLE_PLANS[0]!;

  function triggerAgreementShake() {
    setAgreementWarning(true);
    setShakeTick((n) => n + 1);
    agreementBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    checkboxRef.current?.focus();
  }

  async function handleCheckoutClick() {
    if (!agreed) {
      triggerAgreementShake();
      return;
    }

    trackFunnelEvent('checkout_click', {
      planType: selectedPlan,
      flaggedCount,
      redCount,
    });

    setErrorMsg(null);
    setNotice(null);
    setAgreementWarning(false);
    setLoading(true);

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          planType: selectedPlan,
          agreedToDisclaimer: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message ?? '결제 세션을 생성할 수 없습니다.');
        return;
      }

      if (data.alreadyUnlocked) {
        window.location.reload();
        return;
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      if (data.isSandboxFallback) {
        setNotice(
          data.sandboxNotice ??
            '결제 페이지 연결 준비 중입니다. 이미 발급받으신 리딤 코드가 있다면 아래 [리딤 코드 입력]에 입력해 주세요.'
        );
        setRedeemOpen(true);
      }
    } catch {
      setErrorMsg('결제 요청 중 네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    if (!redeemCode.trim()) return;
    setErrorMsg(null);
    setRedeemLoading(true);
    try {
      const res = await fetch('/api/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, redeemCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message ?? '리딤 코드 확인에 실패했습니다.');
        return;
      }
      window.location.reload();
    } catch {
      setErrorMsg('리딤 코드 확인 중 오류가 발생했습니다.');
    } finally {
      setRedeemLoading(false);
    }
  }

  return (
    <>
      <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
        {/* Section 4.4 위험 적발 시 동적 3건 패스 업셀 배너 */}
        {redCount >= 1 && (
          <div className="rounded-[12px] border border-red-200 bg-[#FEF2F2] px-3.5 py-3 flex items-start gap-2.5 text-xs text-red-950">
            <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              이 매물에서 <strong className="text-[#DC2626]">입주권 탈락 사유</strong>가 확인되었습니다. 계약 보류 후 다른 후보를 보실 가능성이 높다면{' '}
              <strong className="text-[#111827] underline underline-offset-2">3건 패스(59,000원)</strong>가 훨씬 유리합니다.
            </p>
          </div>
        )}

        {/* 상단 헤더 + v2.1 2단계 가치 스태킹 */}
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#475569]">
            <Lock className="h-3.5 w-3.5 text-[#111827]" />
            2단계 듀얼 실드 리포트 전체 잠금 해제
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#111827] leading-snug">
            집의 17대 함정부터, 등기부에 안 나오는 집주인의 숨은 집까지 한 번에 막으세요
          </h2>
          {flaggedCount > 0 && (
            <p className="text-xs font-semibold text-[#B45309]">
              이미 확인된 점검 필요 항목 {flaggedCount}건의 상세 근거와 계약 현장 방어 무기가 준비되었습니다.
            </p>
          )}

          {/* 2단 가치 스태킹 요약 박스 */}
          <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2 text-[11px] leading-snug">
            <div className="flex items-start gap-2">
              <span className="inline-flex rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                1단계
              </span>
              <p className="text-[#334155]">
                <strong className="text-[#111827]">집(물건) 자동 X-ray 완료분 즉시 열람:</strong> 17대 상세 점검표 · 공부 근거 대조 · 타임라인 분석
              </p>
            </div>
            <div className="flex items-start gap-2">
              <span className="inline-flex rounded-full border border-[#CBD5E1] bg-white px-2 py-0.5 text-[10px] font-bold text-[#111827] shrink-0">
                2단계
              </span>
              <p className="text-[#334155]">
                <strong className="text-[#111827]">집주인 숨은 집 차단 현장 무기 4종 포함:</strong> 중개사 카톡 3톤 · 거짓말 탐지기 · 안전 특약·A4 확인서 · 구청 30초 대본
              </p>
            </div>
          </div>
        </div>

        {/* 라디오 선택형 2단 가격 카드 (항상 100% 선명한 활성 상태) */}
        <div className="space-y-2.5" role="radiogroup" aria-label="리포트 이용권 선택">
          {SELECTABLE_PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.planType;
            return (
              <button
                key={plan.planType}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelectedPlan(plan.planType)}
                className={`w-full text-left rounded-[12px] p-3.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[1.5px] border-[#0F172A] bg-[#F8FAFC]'
                    : 'border border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        isSelected ? 'border-[#0F172A] bg-[#0F172A]' : 'border-[#CBD5E1] bg-white'
                      }`}
                    >
                      {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                    <div className="space-y-1">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          plan.badgePrimary
                            ? 'bg-[#0F172A] text-white'
                            : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {plan.badge}
                      </span>
                      <p className="text-sm font-extrabold text-[#111827]">{plan.title}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono-num">
                    <p className="text-[11px] text-[#94A3B8] line-through">{plan.anchorPrice}</p>
                    <p className="text-base font-extrabold text-[#111827]">
                      {plan.priceText}
                    </p>
                  </div>
                </div>
                <p className="mt-1.5 pl-6 text-[11px] text-[#475569] leading-snug">
                  {plan.subText}
                </p>
              </button>
            );
          })}
        </div>

        {/* 필수 면책 동의 체크박스 (미체크 클릭 시 shake + 빨간 테두리 + 인라인 안내) */}
        <div
          key={shakeTick}
          ref={agreementBoxRef}
          className={`rounded-[12px] border p-3 transition-colors ${
            agreementWarning
              ? 'animate-shake border-[#DC2626] bg-[#FEF2F2]'
              : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]'
          }`}
        >
          <label className="flex items-start gap-2.5 text-[11px] text-[#334155] leading-relaxed cursor-pointer">
            <input
              ref={checkboxRef}
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked);
                if (e.target.checked) setAgreementWarning(false);
              }}
              className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#0F172A] shrink-0"
            />
            <span>
              <strong>[필수]</strong> 본 리포트는 공개 법령·서울시 고시·공부 자료를 자동 대조하는 참고용 분석 소프트웨어이며, 변호사법상 법률 감정이나 입주권 배정 보증이 아님에 동의합니다. (리포트 열람 전 7일 내 환불 가능 · 열람 후 단순 변심 제한 · 인식·대조 오류 시 100% 환불)
            </span>
          </label>
          {agreementWarning && (
            <p
              role="alert"
              className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-[#DC2626] pl-6"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              결제 전 위 면책 항목에 동의해 주세요
            </p>
          )}
        </div>

        {notice && (
          <div className="rounded-[12px] border border-amber-300 bg-[#FFFBEB] p-3 text-xs text-amber-900">
            {notice}
          </div>
        )}

        {errorMsg && (
          <p className="text-xs font-semibold text-[#DC2626] text-center" role="alert">
            {errorMsg}
          </p>
        )}

        {/* 단일 고대비 CTA 버튼 (절대 회색 disabled 처리하지 않음) */}
        <button
          type="button"
          onClick={() => void handleCheckoutClick()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-5 py-4 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer font-mono-num"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              안전 결제 페이지로 이동 중...
            </>
          ) : (
            <>
              <span>{activePlan.priceText}으로 지금 리포트 + 방어 특약 열기</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-[#64748B] leading-snug">
          결제 완료 후 운영자 확인을 거쳐 10분 내 리포트 열람이 활성화됩니다 (리딤 코드 입력 시 즉시 열람)
        </p>

        {/* 리스크 리버설 3종 */}
        <ul className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 space-y-2 text-[11px] text-[#334155]">
          <li className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
            <span>
              <strong className="text-[#111827]">인식·대조 오류 24시간 내 100% 환불:</strong> 날짜·취소선·면적·기준일 오류 시 무료 재검사 또는 전액 환불
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Gift className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
            <span>
              <strong className="text-[#111827]">탈락 사유 적발 시 다음 매물 50% 할인:</strong> 계약 보류 시 재검사 쿠폰 지원
            </span>
          </li>
          <li className="flex items-center gap-2">
            <RefreshCw className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
            <span>
              <strong className="text-[#111827]">7일 내 3만 원 차액 업그레이드:</strong> 단건 이용 후 2건 추가 전환 가능
            </span>
          </li>
        </ul>

        {/* 리딤 코드 입력 백업 해제 경로 */}
        <div className="pt-2 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => setRedeemOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            이미 결제하셨나요? 리딤 코드 입력하기
          </button>

          {redeemOpen && (
            <form onSubmit={handleRedeem} className="mt-3 flex gap-2">
              <input
                type="text"
                value={redeemCode}
                onChange={(e) => setRedeemCode(e.target.value)}
                placeholder="발급받은 전용 리딤 코드 입력 (예: MTJ-A1B2C3D4)"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs uppercase"
              />
              <button
                type="submit"
                disabled={redeemLoading}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {redeemLoading ? '확인 중...' : '해제'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 모바일(390px) 하단 고정 Sticky 결제 바 */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E5E7EB] bg-white/95 backdrop-blur px-4 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.1)] no-print">
        <button
          type="button"
          onClick={() => void handleCheckoutClick()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-3.5 text-sm font-extrabold text-white hover:bg-slate-800 transition-colors cursor-pointer font-mono-num"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              결제 페이지 이동 중...
            </>
          ) : (
            <>
              <span>{activePlan.priceText} 리포트 + 방어 특약 열기</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </>
          )}
        </button>
      </div>
    </>
  );
}
