'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';

interface ContributionSimulatorProps {
  landShareM2: number;
  estTotalUnits?: number | null;
  estOwnersCount?: number | null;
}

function formatWon(amountManWon: number): string {
  const eok = Math.floor(amountManWon / 10000);
  const man = Math.round(amountManWon % 10000);
  if (eok > 0 && man > 0) return `${eok}억 ${man.toLocaleString('ko-KR')}만 원`;
  if (eok > 0) return `${eok}억 원`;
  return `${man.toLocaleString('ko-KR')}만 원`;
}

export default function ContributionSimulator({
  landShareM2,
  estTotalUnits,
  estOwnersCount,
}: ContributionSimulatorProps) {
  // 대지지분 기반 보수적 초기 추정 감정평가액 (만원 단위, 최소 1억 ~ 최대 8억)
  const initialAppraisalMan = Math.min(
    80000,
    Math.max(10000, Math.round((landShareM2 * 1050) / 1000) * 1000)
  );

  const [constructionCostPerPyeong, setConstructionCostPerPyeong] = useState(850); // 만원
  const [estimatedAppraisalMan, setEstimatedAppraisalMan] = useState(initialAppraisalMan);
  const [proportionalRatePct, setProportionalRatePct] = useState(100);
  const [targetType, setTargetType] = useState<'59' | '84'>('84');

  const supplyPyeong = targetType === '59' ? 25 : 34;
  const baseLandCostMan = targetType === '59' ? 21000 : 28000;

  // 사업성 비율 (일반분양 기여분 할인율 반영: 최대 12% 할인)
  const ratio =
    estTotalUnits && estOwnersCount && estOwnersCount > 0
      ? estTotalUnits / estOwnersCount
      : 1.5;
  const generalSaleDiscountRate = Math.min(0.12, Math.max(0, (ratio - 1.2) * 0.08));

  const rightsValueMan = Math.round(estimatedAppraisalMan * (proportionalRatePct / 100));
  const rawMemberSalePriceMan =
    constructionCostPerPyeong * supplyPyeong * 1.35 + baseLandCostMan;
  const memberSalePriceMan = Math.round(
    rawMemberSalePriceMan * (1 - generalSaleDiscountRate)
  );
  const additionalContributionMan = Math.max(0, memberSalePriceMan - rightsValueMan);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 print-break-inside-avoid">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-slate-900" />
          <h2 className="text-base font-bold text-slate-900">
            공사비별 예상 추가분담금 간이 시뮬레이터
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          본 계산기는 공사비 변동에 따른 분담금 민감도를 가늠하는 참고 시뮬레이션이며, 실제 금액은 향후 관리처분인가 시 확정됩니다.
        </p>
      </div>

      {/* 희망 평형 선택 */}
      <div className="flex gap-2 no-print">
        {(
          [
            { key: '59', label: '전용 59㎡ (공급 25평)' },
            { key: '84', label: '전용 84㎡ (공급 34평)' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setTargetType(opt.key)}
            className={`flex-1 rounded-lg border py-2.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              targetType === opt.key
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* 슬라이더 3종 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-slate-700">평당 공사비</span>
            <span className="font-bold text-slate-900 tabular-nums">
              {constructionCostPerPyeong.toLocaleString('ko-KR')}만 원
            </span>
          </div>
          <input
            type="range"
            min={750}
            max={1100}
            step={10}
            value={constructionCostPerPyeong}
            onChange={(e) => setConstructionCostPerPyeong(Number(e.target.value))}
            className="w-full accent-slate-900"
          />
          <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
            <span>750만</span>
            <span>기본 850만</span>
            <span>1,100만</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-slate-700">예상 감정평가액</span>
            <span className="font-bold text-slate-900 tabular-nums">
              {formatWon(estimatedAppraisalMan)}
            </span>
          </div>
          <input
            type="range"
            min={10000}
            max={80000}
            step={1000}
            value={estimatedAppraisalMan}
            onChange={(e) => setEstimatedAppraisalMan(Number(e.target.value))}
            className="w-full accent-slate-900"
          />
          <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
            <span>1억</span>
            <span>4억</span>
            <span>8억</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-slate-700">예상 비례율</span>
            <span className="font-bold text-slate-900 tabular-nums">
              {proportionalRatePct}%
            </span>
          </div>
          <input
            type="range"
            min={90}
            max={115}
            step={1}
            value={proportionalRatePct}
            onChange={(e) => setProportionalRatePct(Number(e.target.value))}
            className="w-full accent-slate-900"
          />
          <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
            <span>90%</span>
            <span>100%</span>
            <span>115%</span>
          </div>
        </div>
      </div>

      {/* 산출 결과 3칸 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium text-slate-500">예상 권리가액</p>
          <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
            {formatWon(rightsValueMan)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium text-slate-500">
            추정 조합원 분양가 ({targetType}㎡)
          </p>
          <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
            {formatWon(memberSalePriceMan)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-900 bg-slate-900 p-4 text-white">
          <p className="text-xs font-medium text-slate-300">예상 추가분담금</p>
          <p className="mt-1 text-xl font-extrabold tabular-nums">
            {formatWon(additionalContributionMan)}
          </p>
        </div>
      </div>
    </section>
  );
}
