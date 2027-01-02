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
  Sparkles,
} from 'lucide-react';
import type { PlanType } from '@/lib/payment/adapter';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';

export interface PaywallHighlightRequest {
  nonce: number;
  label: string;
}

interface PaywallGateCardProps {
  reportId: string;
  flaggedCount: number;
  redCount?: number;
  propertyLabel?: string;
  registryLockedCount?: number;
  highlightRequest?: PaywallHighlightRequest | null;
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
    planType: 'SINGLE_29K',
    badge: '가장 많이 선택 · 이 집 1채 완벽 검증',
    badgePrimary: true,
    title: '단건 정밀 X-ray 리포트',
    anchorPrice: '49,000원',
    priceText: '29,000원',
    subText: '이 집 17대 상세 판독 증거 + 집주인 방어 키트 4종 + 방어 특약 (VAT 포함)',
  },
  {
    planType: 'PACK3_59K',
    badge: '2채 이상 비교 시 유리 · 건당 19,667원',
    badgePrimary: false,
    title: '임장 후보 3건 패스 (60일)',
    anchorPrice: '99,000원',
    priceText: '59,000원',
    subText: '60일 내 3개 매물 정밀 X-ray + 3건 나란히 비교표 (VAT 포함)',
  },
];

export default function PaywallGateCard({
  reportId,
  flaggedCount,
  redCount = 0,
  propertyLabel,
  registryLockedCount = 8,
  highlightRequest = null,
}: PaywallGateCardProps) {
  // 기본 선택을 부담 없는 단건(29,000원) 1순위로 고정
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('SINGLE_29K');
  const [agreed, setAgreed] = useState(false);
  const [agreementWarning, setAgreementWarning] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [highlightActive, setHighlightActive] = useState(false);
  const [highlightLabel, setHighlightLabel] = useState<string | null>(null);

  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);

  const cardContainerRef = useRef<HTMLDivElement | null>(null);
  const checkboxRef = useRef<HTMLInputElement | null>(null);
  const agreementBoxRef = useRef<HTMLDivElement | null>(null);

  // URL(?plan=single|pack3)에 명시된 경우에만 초기 플랜 반영 (기본값은 단건 29,000원)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get('plan') ?? '').toLowerCase();
      if (q === 'pack3') {
        setSelectedPlan('PACK3_59K');
      } else if (q === 'single') {
        setSelectedPlan('SINGLE_29K');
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

  async function executeCheckout(planToPay: PlanType) {
    trackFunnelEvent('checkout_click', {
      planType: planToPay,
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
          planType: planToPay,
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

  async function handleCheckoutClick() {
    if (!agreed) {
      triggerAgreementShake();
      return;
    }
    await executeCheckout(selectedPlan);
  }

  // 모자이크 클릭 시: 면책 동의 이미 체크돼 있으면 즉시 결제 이동, 미체크면 결제 카드로 스크롤 + 강조 + 동의 안내
  const latestStateRef = useRef({ agreed, selectedPlan, loading });
  latestStateRef.current = { agreed, selectedPlan, loading };

  useEffect(() => {
    if (!highlightRequest) return;
    setHighlightLabel(highlightRequest.label);
    setHighlightActive(true);

    const timer = setTimeout(() => {
      setHighlightActive(false);
    }, 2600);

    if (latestStateRef.current.agreed && !latestStateRef.current.loading) {
      void executeCheckout(latestStateRef.current.selectedPlan);
    } else {
      cardContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setAgreementWarning(true);
      setShakeTick((n) => n + 1);
      setTimeout(() => {
        checkboxRef.current?.focus();
      }, 350);
    }

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightRequest]);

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
      <div
        ref={cardContainerRef}
        data-testid="paywall-gate-card"
        className={`rounded-[14px] border bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 transition-all duration-300 ${
          highlightActive
            ? 'border-[#0F172A] ring-2 ring-[#0F172A] ring-offset-2 shadow-lg'
            : 'border-[#E2E8F0]'
        }`}
      >
        {/* 모자이크 클릭으로 넘어왔을 때 맥락 유지 배너 */}
        {highlightLabel && (
          <div
            data-testid="paywall-highlight-banner"
            className="rounded-[10px] border border-[#0F172A] bg-[#0F172A] px-3.5 py-2.5 text-xs text-white flex items-start gap-2"
          >
            <Sparkles className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="font-extrabold">[{highlightLabel}]</strong> 포함 전체 열람 — 아래 면책 동의 체크 후 바로 결제해 확인하세요.
            </p>
          </div>
        )}

        {/* 탈락 사유 감지 시 부드러운 3건 패스 안내 (단, 기본 선택은 단건 유지) */}
        {redCount >= 1 && (
          <div className="rounded-[12px] border border-red-200 bg-[#FEF2F2] px-3.5 py-3 flex items-start gap-2.5 text-xs text-red-950">
            <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              이 매물에서 <strong className="text-[#DC2626]">입주권 탈락 위험</strong>이 감지되었습니다. 다른 매물도 함께 보실 예정이라면 7일 내 차액 업그레이드나 아래 3건 패스(59,000원)도 선택하실 수 있습니다.
            </p>
          </div>
        )}

        {/* 상단 헤더 (시안 A: 등기부 정밀 판정 결과 + 집주인 방어 키트 중심) */}
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#1D4ED8]">
            <Lock className="h-3.5 w-3.5 text-[#1D4ED8]" />
            등기부 {registryLockedCount}건 최종 판정 + 집주인 방어 키트 즉시 열기
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#111827] leading-snug">
            {propertyLabel
              ? `${propertyLabel} 물딱지 최종 판정 결과 확인하기`
              : '이 집 물딱지 최종 판정 결과 확인하기'}
          </h2>
          <p className="text-xs text-[#475569] leading-relaxed">
            이미 등기부 17대 정밀 분석이 완료되었습니다. 5억 이상 계약 전 29,000원으로 등기부 핵심 지뢰 {registryLockedCount}건의 통과/탈락 판정과 계약금 보호 특약까지 한 번에 열어보세요.
          </p>

          {/* 결제 시 즉시 열리는 핵심 2가지 */}
          <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2 text-[11px] leading-snug">
            <div className="flex items-start gap-2">
              <span className="inline-flex rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                판정
              </span>
              <p className="text-[#334155]">
                <strong className="text-[#111827]">등기부 {registryLockedCount}개 핵심 지뢰 최종 판정:</strong> 취소선·다가구 전환·대지지분·압류/신탁·공유지분 통과/탈락 결과 + 근거 전체
              </p>
            </div>
            <div className="flex items-start gap-2">
              <span className="inline-flex rounded-full border border-[#CBD5E1] bg-white px-2 py-0.5 text-[10px] font-bold text-[#111827] shrink-0">
                방어
              </span>
              <p className="text-[#334155]">
                <strong className="text-[#111827]">집주인 다물권 차단 도구 4종:</strong> 중개사 카톡 3톤 · 구청 30초 대본 · 계약금 전액 환불 방어 특약 · A4 사실확인서
              </p>
            </div>
          </div>
        </div>

        {/* 라디오 선택형 2단 가격 카드 (단건 29,000원 1순위 기본 선택) */}
        <div className="space-y-2.5" role="radiogroup" aria-label="리포트 이용권 선택">
          {SELECTABLE_PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.planType;
            return (
              <button
                key={plan.planType}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-testid={`plan-option-${plan.planType}`}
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
              위 면책 항목에 체크한 뒤 결제 버튼을 눌러 바로 열어보세요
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

        {/* 단일 고대비 CTA 버튼 */}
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
              <span>{activePlan.priceText}으로 등기부 판정 결과 + 방어 특약 열기</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-[#64748B] leading-snug">
          결제 완료 후 즉시(또는 10분 내) 리포트 열람이 활성화됩니다 (리딤 코드 입력 시 즉시 열람)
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
