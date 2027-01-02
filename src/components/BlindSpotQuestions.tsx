'use client';

import { resolveTransferRestrictionPolicy } from '@/lib/rules/policies';
import type {
  PriorOwnerApplicationStatus,
  ProjectLaw,
  SellerMultiPropertyStatus,
} from '@/lib/rules/types';
import MultiOwnerStoryCard from '@/components/MultiOwnerStoryCard';

export interface BlindSpotAnswers {
  sellerMultiPropertyConfirmed: SellerMultiPropertyStatus;
  buyerReWinningWithin5Yr: boolean;
  isResidentialPurchase: boolean;
  sellerHoldYears: number | null;
  sellerResideYears: number | null;
  priorOwnerAppliedForUnit: PriorOwnerApplicationStatus;
}

interface BlindSpotQuestionsProps {
  value: BlindSpotAnswers;
  onChange: (next: BlindSpotAnswers) => void;
  showTransferExceptionQ4?: boolean;
  showPriorOwnerApplicationQ5?: boolean;
  projectLaw?: ProjectLaw | null;
}

export default function BlindSpotQuestions({
  value,
  onChange,
  showTransferExceptionQ4,
  showPriorOwnerApplicationQ5,
  projectLaw,
}: BlindSpotQuestionsProps) {
  const transferPolicy = resolveTransferRestrictionPolicy({
    projectLaw: projectLaw ?? 'URBAN_REDEV',
    currentStage: 'MGMT_DISPOSAL',
    isSpeculativeZone: true,
  });
  const isMoaTown = projectLaw === 'MOA_TOWN';
  return (
    <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
      <div className="space-y-1">
        <p className="text-xs font-bold tracking-[0.02em] text-[#64748B]">
          2단계 · 3대 사각지대 확인
        </p>
        <h2 className="text-base font-bold text-[#111827]">
          등기부에 안 나오는 &lsquo;집주인의 숨은 집&rsquo; 등 3대 사각지대 확인
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          등기부 PDF만으로 절대 알 수 없는 3가지(집주인 숨은 집·재당첨·실거주)를 체크하면 중개사 요청 카톡과 맞춤형 계약서 안전 특약이 자동 생성됩니다.
        </p>
      </div>

      {/* Q1: 매도인 다물권자 여부 */}
      <div className="space-y-2.5">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">
            Q1. 집주인(주소가 다른 배우자·미혼 19세 미만 자녀 포함)이 같은 구역에 다른 집·토지를 여러 채 갖고 있는지(다물권자) 확인하셨나요?
          </p>
          <p className="text-xs text-[#475569] leading-relaxed">
            ※ <strong className="text-[#111827]">왜 꼭 물어보나요?</strong> 재개발 구역에서 집주인이 집을 2채 이상 갖고 있으면{' '}
            <strong className="text-[#DC2626]">새 아파트 입주권은 딱 1장만 나오기 때문</strong>입니다. 조합설립 뒤 그중 1채를 사면 내 집이 물딱지가 되며, 등기부 PDF에는 집주인의 다른 집이 나오지 않아 따로 확인해야 합니다.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { key: 'CONFIRMED_SINGLE', label: '이 구역에 집 1채뿐 확인', desc: '단독 보유 (1물권자 확인)' },
              { key: 'MULTI', label: '같은 구역에 집 여러 채임', desc: '입주권 1장 합산 · 물딱지 위험' },
              { key: 'UNKNOWN', label: '아직 모름 / 미확인', desc: '계약 전 재산세 서류로 확인 필요' },
            ] as const
          ).map((opt) => {
            const selected = value.sellerMultiPropertyConfirmed === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  onChange({ ...value, sellerMultiPropertyConfirmed: opt.key })
                }
                className={`rounded-lg border p-3 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                }`}
              >
                <p className="text-xs font-bold">{opt.label}</p>
                <p className={`mt-0.5 text-[11px] ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
        <MultiOwnerStoryCard compact showTaxCheckGuide />
      </div>

      {/* Q2: 5년 내 재당첨 이력 */}
      <div className="space-y-2">
        <p className="text-sm font-semibold text-slate-900">
          Q2. 매수인 본인 또는 세대원이 최근 5년 내 투기과열지구 정비사업 분양에 당첨된 이력이 있나요?
        </p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { val: false, label: '없음', desc: '5년 내 재당첨 이력 없음' },
            { val: true, label: '있음', desc: '본인 또는 세대원 당첨 이력 존재' },
          ].map((opt) => {
            const selected = value.buyerReWinningWithin5Yr === opt.val;
            return (
              <button
                key={String(opt.val)}
                type="button"
                onClick={() => onChange({ ...value, buyerReWinningWithin5Yr: opt.val })}
                className={`rounded-lg border p-3 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                }`}
              >
                <p className="text-xs font-bold">{opt.label}</p>
                <p className={`mt-0.5 text-[11px] ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Q3: 실거주 vs 갭투자 */}
      <div className="space-y-2">
        <p className="text-sm font-semibold text-slate-900">
          Q3. 매수 목적은 무엇인가요? (토지거래허가구역 2년 실거주 판정용)
        </p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { val: true, label: '2년 이상 직접 실거주', desc: '전입 및 2년 실거주 가능' },
            { val: false, label: '전세 갭투자 (임대)', desc: '세입자 승계 또는 임대 예정' },
          ].map((opt) => {
            const selected = value.isResidentialPurchase === opt.val;
            return (
              <button
                key={String(opt.val)}
                type="button"
                onClick={() => onChange({ ...value, isResidentialPurchase: opt.val })}
                className={`rounded-lg border p-3 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                }`}
              >
                <p className="text-xs font-bold">{opt.label}</p>
                <p className={`mt-0.5 text-[11px] ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Q4: 조건부 투기과열지구 양도제한 예외 (policies.ts SSOT) */}
      {showTransferExceptionQ4 && (
        <div className="rounded-lg border border-orange-200 bg-orange-50/70 p-4 space-y-3">
          <p className="text-xs font-bold text-orange-900">
            {isMoaTown
              ? `Q4. [추가 확인] 투기과열지구 모아타운 양도제한 단계입니다. 매도인의 1세대 1주택 보유·실거주 기간을 입력해 주세요 (법정 예외: ${transferPolicy.minHoldYears}년 소유 · ${transferPolicy.minResideYears}년 거주).`
              : `Q4. [추가 확인] 투기과열지구 양도제한 단계 구역입니다. 매도인의 1세대 1주택 보유·실거주 기간을 입력해 주세요 (법정 예외: ${transferPolicy.minHoldYears}년 소유 · ${transferPolicy.minResideYears}년 거주).`}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                매도인 보유 기간 (년)
              </label>
              <input
                type="number"
                min={0}
                max={80}
                value={value.sellerHoldYears ?? ''}
                onChange={(e) =>
                  onChange({
                    ...value,
                    sellerHoldYears: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder={`예: ${transferPolicy.minHoldYears}`}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                매도인 실거주 기간 (년)
              </label>
              <input
                type="number"
                min={0}
                max={80}
                value={value.sellerResideYears ?? ''}
                onChange={(e) =>
                  onChange({
                    ...value,
                    sellerResideYears: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder={`예: ${transferPolicy.minResideYears}`}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
        </div>
      )}

      {/* Q5: 조건부 전 소유자 조합원 분양신청 완료 확인 (사업시행인가 이상 단계) */}
      {showPriorOwnerApplicationQ5 && (
        <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 space-y-2.5">
          <p className="text-xs font-bold text-red-900">
            Q5. [필수 단계 확인] 조합 사무실을 통해 전 소유자가 조합원 분양신청을 정상 완료했는지 확인하셨나요?
          </p>
          <p className="text-[11px] text-red-800">
            사업시행계획인가·관리처분계획인가 단계에서 분양신청 기간 내 미신청 물건은 조합원 지위를 상실해 현금청산 대상이 됩니다.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { key: 'CONFIRMED', label: '분양신청 완료 확인', desc: '조합 접수 확인서 확인됨' },
                { key: 'NOT_APPLIED', label: '미신청 (청산 위험)', desc: '기간 내 분양신청 안 함' },
                { key: 'UNKNOWN', label: '아직 모름 / 미확인', desc: '조합 사무실 확인 전' },
              ] as const
            ).map((opt) => {
              const selected = value.priorOwnerAppliedForUnit === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() =>
                    onChange({ ...value, priorOwnerAppliedForUnit: opt.key })
                  }
                  className={`rounded-lg border p-3 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className={`mt-0.5 text-[11px] ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
