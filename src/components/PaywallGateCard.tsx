'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, KeyRound, Loader2, Lock } from 'lucide-react';
import type { PlanType } from '@/lib/payment/adapter';

interface PaywallGateCardProps {
  reportId: string;
  flaggedCount: number;
}

export default function PaywallGateCard({
  reportId,
  flaggedCount,
}: PaywallGateCardProps) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<PlanType | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);

  async function startCheckout(planType: PlanType) {
    if (!agreed) return;
    setErrorMsg(null);
    setNotice(null);
    setLoadingPlan(planType);

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          planType,
          agreedToDisclaimer: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message ?? '결제 세션을 생성할 수 없습니다.');
        return;
      }

      if (data.alreadyUnlocked) {
        router.refresh();
        return;
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      if (data.isSandboxFallback) {
        setNotice(
          data.sandboxNotice ??
            '결제 링크가 아직 연결되지 않았습니다. 아래 [리딤 코드 입력]에서 DEMO-UNLOCK 을 입력해 해제 화면을 확인하실 수 있습니다.'
        );
        setRedeemOpen(true);
      }
    } catch {
      setErrorMsg('결제 요청 중 네트워크 오류가 발생했습니다.');
    } finally {
      setLoadingPlan(null);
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
      router.refresh();
    } catch {
      setErrorMsg('리딤 코드 확인 중 오류가 발생했습니다.');
    } finally {
      setRedeemLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-lg space-y-5">
      <div className="space-y-2 text-center">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
          {flaggedCount > 0
            ? `이미 발견된 위험·확인 신호 ${flaggedCount}건을 확인하지 않고 가계약금을 보내시겠습니까?`
            : '14대 정밀 X-ray 리포트와 실전 계약 방어 키트를 잠금 해제하세요'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">
          결제 즉시 서버에서 상세 14대 판정 근거와 방어 패키지가 영구 열람 상태로 전환됩니다.
        </p>
      </div>

      {/* 포함 항목 체크리스트 */}
      <ul className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs sm:text-sm text-slate-700">
        {[
          '14대 항목별 상세 판정 사유 및 국가법령정보센터 조항 원문 링크',
          '1989·2003 부칙 vs 착공일·권리산정기준일 타임라인 충돌 X-ray',
          '가계약서에 바로 복사해 넣는 맞춤형 계약 방어 특약 전문',
          '관할 구청 주거정비과 30초 확인 전화 대본 & 매도인 확인서 양식',
          '평당 공사비·비례율별 예상 추가분담금 인터랙티브 시뮬레이터',
        ].map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      {/* 필수 면책·청약철회 동의 체크박스 (스펙 01번 4.3절) */}
      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700 leading-relaxed cursor-pointer hover:border-slate-400">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-slate-900 shrink-0"
        />
        <span>
          <strong>[필수]</strong> 본 리포트는 사용자가 입력한 정보와 공개된 법령·서울시 고시·공부 자료를 자동 대조하는 참고용 분석 소프트웨어이며, 변호사법상 법률 감정이나 조합원 입주권 배정에 대한 법적 보증이 아님을 이해하고 동의합니다. (전자상거래법 제17조 제2항 제5호에 따라 디지털 리포트 열람 즉시 청약철회가 제한됩니다.)
        </span>
      </label>

      {notice && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {errorMsg && (
        <p className="text-xs font-semibold text-red-600 text-center" role="alert">
          {errorMsg}
        </p>
      )}

      {/* 결제 CTA 2종 */}
      <div className="space-y-2.5">
        <button
          type="button"
          disabled={!agreed || loadingPlan !== null}
          onClick={() => void startCheckout('SINGLE_49K')}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3.5 text-sm sm:text-base font-bold text-white hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
        >
          {loadingPlan === 'SINGLE_49K' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : null}
          단건 리포트 즉시 잠금 해제 · 49,000원
        </button>

        <button
          type="button"
          disabled={!agreed || loadingPlan !== null}
          onClick={() => void startCheckout('PACK3_99K')}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-900 bg-white px-5 py-3 text-sm font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
        >
          {loadingPlan === 'PACK3_99K' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : null}
          임장 후보 3건 비교 패스 · 99,000원 (33% 할인)
        </button>
      </div>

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
              placeholder="리딤 코드 입력 (예: MTJ-XXXX 또는 DEMO-UNLOCK)"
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
  );
}
