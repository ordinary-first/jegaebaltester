'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Columns3,
  Loader2,
  Lock,
  Plus,
} from 'lucide-react';
import type { ReportResponseDTO, UnlockedReportDTO } from '@/lib/reports/paywallDto';
import type { OverallGrade } from '@/lib/rules/types';

interface CompareCandidate {
  id: string;
  isDemo: boolean;
  isUnlocked: boolean;
  address: string;
  unitName: string | null;
  zoneName: string;
  overallGrade: OverallGrade;
  counts: { red: number; orange: number; yellow: number; clear: number };
  rightsCutoffDate: string | null;
  isToheoje: boolean;
  toheojeScope: string;
  hasViolationFlag: boolean;
  flaggedRuleSummary: string | null;
  contribution84Text: string | null;
  defenseSummary: string | null;
  reportId: string | null;
}

const GRADE_BADGE: Record<OverallGrade, string> = {
  RED: 'bg-red-50 text-[#DC2626] border border-red-200',
  ORANGE: 'bg-amber-50 text-[#D97706] border border-amber-200',
  YELLOW: 'bg-amber-50 text-[#D97706] border border-amber-200',
  PROPERTY_CLEAR: 'bg-slate-100 text-[#0F172A] border border-slate-300',
};

const GRADE_LABEL: Record<OverallGrade, string> = {
  RED: 'RED · 현금청산 고위험',
  ORANGE: 'ORANGE · 구청 확인 필수',
  YELLOW: 'YELLOW · 대출·하자 주의',
  PROPERTY_CLEAR: '1단계 미검출 · 집주인 확인 필수',
};

const DEMO_CANDIDATES: CompareCandidate[] = [
  {
    id: 'demo-singil-a',
    isDemo: true,
    isUnlocked: false,
    address: '영등포구 신길동 ○○',
    unitName: '후보 A (샘플)',
    zoneName: '신길동 113-5 일대 (북신길 신통기획)',
    overallGrade: 'RED',
    counts: { red: 1, orange: 1, yellow: 0, clear: 15 },
    rightsCutoffDate: '2026-04-24',
    isToheoje: true,
    toheojeScope: 'ALL',
    hasViolationFlag: false,
    flaggedRuleSummary: null,
    contribution84Text: null,
    defenseSummary: null,
    reportId: null,
  },
  {
    id: 'demo-sadang-b',
    isDemo: true,
    isUnlocked: false,
    address: '동작구 사당동 ○○',
    unitName: '후보 B (샘플)',
    zoneName: '사당17구역 (사당동 63-1 일대)',
    overallGrade: 'ORANGE',
    counts: { red: 0, orange: 1, yellow: 0, clear: 16 },
    rightsCutoffDate: '2022-01-28',
    isToheoje: true,
    toheojeScope: 'ALL',
    hasViolationFlag: false,
    flaggedRuleSummary: null,
    contribution84Text: null,
    defenseSummary: null,
    reportId: null,
  },
  {
    id: 'demo-cheongnyangni-c',
    isDemo: true,
    isUnlocked: false,
    address: '동대문구 청량리동 ○○',
    unitName: '후보 C (샘플)',
    zoneName: '청량리동 19 일대 (신통기획)',
    overallGrade: 'PROPERTY_CLEAR',
    counts: { red: 0, orange: 0, yellow: 0, clear: 17 },
    rightsCutoffDate: '2022-01-28',
    isToheoje: true,
    toheojeScope: 'ALL',
    hasViolationFlag: false,
    flaggedRuleSummary: null,
    contribution84Text: null,
    defenseSummary: null,
    reportId: null,
  },
];

function estimateContribution84Man(report: UnlockedReportDTO): number {
  const landShare = report.normalizedInput.landShareM2 || 20;
  const appraisal = Math.min(
    80000,
    Math.max(10000, Math.round((landShare * 1050) / 1000) * 1000)
  );
  const memberSale = Math.round(850 * 34 * 1.35 + 28000);
  return Math.max(0, memberSale - appraisal);
}

function formatManWon(man: number): string {
  const eok = Math.floor(man / 10000);
  const rest = Math.round(man % 10000);
  if (eok > 0 && rest > 0) return `${eok}억 ${rest.toLocaleString('ko-KR')}만`;
  if (eok > 0) return `${eok}억 원`;
  return `${rest.toLocaleString('ko-KR')}만 원`;
}

function dtoToCandidate(dto: ReportResponseDTO): CompareCandidate {
  const flagged = dto.counts.red + dto.counts.orange + dto.counts.yellow;
  const clear = Math.max(0, 17 - flagged);

  if (dto.isUnlocked) {
    const flaggedRules = dto.ruleResults.filter((r) => r.severity !== 'PASS');
    const ruleSummary =
      flaggedRules.length > 0
        ? flaggedRules
            .slice(0, 2)
            .map((r) => `${r.ruleId} (${r.lawRef})`)
            .join(' · ')
        : '공부상 17대 결격 조문 미검출 (2단계 집주인 확인 필수)';
    const clauseCount = dto.defenseKit?.contractClauses.length ?? 0;

    return {
      id: dto.reportId,
      isDemo: false,
      isUnlocked: true,
      address: dto.meta.address,
      unitName: dto.meta.unitName,
      zoneName: dto.meta.zoneName,
      overallGrade: dto.overallGrade,
      counts: {
        red: dto.counts.red,
        orange: dto.counts.orange,
        yellow: dto.counts.yellow,
        clear,
      },
      rightsCutoffDate: dto.meta.rightsCutoffDate,
      isToheoje: dto.meta.isToheoje,
      toheojeScope: dto.meta.toheojeScope,
      hasViolationFlag: dto.meta.hasViolationFlag,
      flaggedRuleSummary: ruleSummary,
      contribution84Text: formatManWon(estimateContribution84Man(dto)),
      defenseSummary: `맞춤 특약 ${clauseCount}종 · 카톡 3톤 · 구청 대본 포함`,
      reportId: dto.reportId,
    };
  }

  return {
    id: dto.reportId,
    isDemo: false,
    isUnlocked: false,
    address: dto.meta.address,
    unitName: dto.meta.unitName,
    zoneName: dto.meta.zoneName,
    overallGrade: dto.overallGrade,
    counts: {
      red: dto.counts.red,
      orange: dto.counts.orange,
      yellow: dto.counts.yellow,
      clear,
    },
    rightsCutoffDate: dto.meta.rightsCutoffDate,
    isToheoje: dto.meta.isToheoje,
    toheojeScope: dto.meta.toheojeScope,
    hasViolationFlag: dto.meta.hasViolationFlag,
    flaggedRuleSummary: null,
    contribution84Text: null,
    defenseSummary: null,
    reportId: dto.reportId,
  };
}

function deduplicateReports(list: ReportResponseDTO[]): ReportResponseDTO[] {
  const seenKeys = new Set<string>();
  const deduped: ReportResponseDTO[] = [];
  for (const r of list) {
    const addrKey = `${r.meta.address.trim()}|${(r.meta.unitName ?? '').trim()}`;
    if (seenKeys.has(addrKey)) continue;
    seenKeys.add(addrKey);
    deduped.push(r);
  }
  return deduped;
}

/**
 * 실제 유저 리포트가 3건 미만일 때, 동일 동과 겹치지 않는 비식별 비교 샘플로 3열을 채워
 * 데스크톱 우측 공백 없이 3열 풀-그리드 비교 효용을 즉시 체감하게 한다.
 */
function buildInitialThreeColumns(realCandidates: CompareCandidate[]): {
  all: CompareCandidate[];
  initialSelected: string[];
  hasDemoSupplement: boolean;
} {
  if (realCandidates.length === 0) {
    return {
      all: DEMO_CANDIDATES,
      initialSelected: DEMO_CANDIDATES.map((c) => c.id),
      hasDemoSupplement: true,
    };
  }

  if (realCandidates.length >= 3) {
    return {
      all: realCandidates,
      initialSelected: realCandidates.slice(0, 3).map((c) => c.id),
      hasDemoSupplement: false,
    };
  }

  const usedRegions = new Set(realCandidates.map((c) => c.address));
  const supplements = DEMO_CANDIDATES.filter((demo) => {
    const regionToken = demo.address.split(' ')[1] ?? '';
    return !Array.from(usedRegions).some((addr) => regionToken && addr.includes(regionToken));
  }).slice(0, 3 - realCandidates.length);

  const combined = [...realCandidates, ...supplements];
  return {
    all: combined,
    initialSelected: combined.slice(0, 3).map((c) => c.id),
    hasDemoSupplement: supplements.length > 0,
  };
}

export default function ComparePage() {
  const [loading, setLoading] = useState(true);
  const [candidates, setCandidates] = useState<CompareCandidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hasDemoSupplement, setHasDemoSupplement] = useState(false);
  const [manualIdInput, setManualIdInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/compare')
      .then((r) => (r.ok ? r.json() : { reports: [] }))
      .then((data) => {
        const rawList = (data.reports ?? []) as ReportResponseDTO[];
        const deduped = deduplicateReports(rawList).map(dtoToCandidate);
        const built = buildInitialThreeColumns(deduped);
        setCandidates(built.all);
        setSelectedIds(built.initialSelected);
        setHasDemoSupplement(built.hasDemoSupplement);
      })
      .catch(() => {
        setCandidates(DEMO_CANDIDATES);
        setSelectedIds(DEMO_CANDIDATES.map((c) => c.id));
        setHasDemoSupplement(true);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleAddReportById(e: React.FormEvent) {
    e.preventDefault();
    const id = manualIdInput.trim();
    if (!id) return;
    setErrorMsg(null);
    const res = await fetch(`/api/compare?ids=${encodeURIComponent(id)}`);
    if (!res.ok) {
      setErrorMsg('리포트를 불러올 수 없습니다.');
      return;
    }
    const data = await res.json();
    const found = (data.reports ?? [])[0] as ReportResponseDTO | undefined;
    if (!found) {
      setErrorMsg('해당 리포트 ID를 찾을 수 없습니다.');
      return;
    }
    const added = dtoToCandidate(found);
    setCandidates((prev) => {
      const realOnly = prev.filter((c) => !c.isDemo);
      const nextReal = realOnly.some((c) => c.id === added.id)
        ? realOnly
        : [added, ...realOnly];
      const rebuilt = buildInitialThreeColumns(nextReal);
      setSelectedIds(rebuilt.initialSelected);
      setHasDemoSupplement(rebuilt.hasDemoSupplement);
      return rebuilt.all;
    });
    setManualIdInput('');
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }

  const compared = selectedIds
    .map((id) => candidates.find((c) => c.id === id))
    .filter((c): c is CompareCandidate => Boolean(c));

  const comparedCount = compared.length;

  return (
    <div className="bg-white min-h-screen">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:pt-7 pb-36 space-y-4">
        <section className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5E7EB] pb-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.02em] text-[#64748B]">
              <Columns3 className="h-3.5 w-3.5 text-[#0F172A]" />
              후보 비교표 · 17대 법령 기준
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A]">
              임장 후보 최대 3건 나란히 리스크·분담금 비교
            </h1>
          </div>
          <Link
            href="/inspect/new?plan=pack3"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            새 매물 정밀 검사하기
          </Link>
        </section>

        {/* 비교표 샘플 안내 라인 (파스텔 제거 · 모노크롬 보더) */}
        {hasDemoSupplement && (
          <div className="rounded-lg border border-[#E5E7EB] border-l-4 border-l-[#0F172A] bg-[#F6F7F9] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#334155]">
            <p>
              <strong className="text-[#0F172A]">3열 비교표 미리보기:</strong> 아직 검사한 후보가 3건 미만이어서 서로 다른 비식별 샘플을 함께 배치했습니다. 내 후보를 추가하면 실제 데이터로 즉시 대체됩니다.
            </p>
            <Link
              href="/inspect/new?plan=pack3"
              className="font-bold text-[#0F172A] underline underline-offset-4 hover:text-slate-600 shrink-0"
            >
              내 매물 검사 추가 →
            </Link>
          </div>
        )}

        {/* 리포트 ID 직접 추가 */}
        <form
          onSubmit={handleAddReportById}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={manualIdInput}
            onChange={(e) => setManualIdInput(e.target.value)}
            placeholder="다른 기기에서 검사한 리포트 ID를 입력해 비교표에 추가하세요"
            className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs sm:text-sm text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg border border-[#0F172A] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#F6F7F9] cursor-pointer"
          >
            비교표에 추가
          </button>
        </form>

        {errorMsg && (
          <p className="text-xs font-semibold text-[#DC2626]">{errorMsg}</p>
        )}

        {loading ? (
          <div className="border-y border-[#E5E7EB] py-16 text-center text-sm text-[#64748B] flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            비교 데이터를 불러오는 중...
          </div>
        ) : (
          <>
            {/* 비교 후보 선택 칩 */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#64748B] tabular-nums">
                비교 대상 선택 (최대 3건 · 현재 {comparedCount}채 비교 중)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {candidates.map((c) => {
                  const selected = selectedIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleSelect(c.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0F172A] bg-[#0F172A] text-white'
                          : 'border-[#E5E7EB] bg-white text-[#475569] hover:border-[#0F172A]'
                      }`}
                    >
                      [{c.overallGrade === 'PROPERTY_CLEAR' ? '1단계 미검출' : c.overallGrade}]{' '}
                      {c.address} {c.unitName ?? ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 금융 상품 비교표 스타일 1px 헤어라인 3열 매트릭스 */}
            <div className="overflow-x-auto border-y border-[#E5E7EB]">
              <table className="w-full min-w-[720px] table-fixed border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F6F7F9]">
                    <th className="w-44 px-4 py-3 font-bold text-[#475569]">비교 항목</th>
                    {compared.map((c) => (
                      <th key={c.id} className="px-4 py-3 align-top">
                        <p className="font-extrabold text-[#0F172A] leading-snug">
                          {c.unitName ? `${c.unitName} · ` : ''}
                          {c.address}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                          {c.zoneName}
                        </p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {/* 공개 행 1 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#475569]">
                      1단계 집 검사 등급
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${GRADE_BADGE[c.overallGrade]}`}
                        >
                          {GRADE_LABEL[c.overallGrade]}
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* 공개 행 2 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#475569]">
                      신호등 건수 (17대 기준)
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 font-mono-num text-xs">
                        <span className="font-bold text-[#DC2626]">RED {c.counts.red}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-bold text-[#D97706]">ORANGE {c.counts.orange}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-semibold text-[#0F172A]">
                          1단계 미검출 {c.counts.clear}
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* 공개 행 3 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#475569]">
                      권리산정기준일
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 font-bold text-[#0F172A] font-mono-num">
                        {c.rightsCutoffDate ?? '미지정(소급 주의)'}
                      </td>
                    ))}
                  </tr>

                  {/* 공개 행 4 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#475569]">토허제 여부</td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 text-xs font-semibold">
                        {c.isToheoje ? (
                          <span className="text-[#DC2626]">
                            {c.toheojeScope === 'ROAD_ONLY'
                              ? '사도(도로) 한정 토허제'
                              : '실거주 2년 필수 (전면)'}
                          </span>
                        ) : (
                          <span className="text-[#475569]">전면 토허제 미지정</span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 공개 행 5 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#475569]">
                      건축HUB 위반 표기
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 text-xs font-semibold">
                        {c.hasViolationFlag ? (
                          <span className="text-[#DC2626]">위반건축물 등재</span>
                        ) : (
                          <span className="text-[#475569]">위반표기 없음</span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 잠금 행 1 */}
                  <tr className="bg-[#F6F7F9]/60">
                    <td className="px-4 py-3 font-semibold text-[#475569]">
                      적발된 구체적 법령 조문
                      <span className="block text-[11px] font-normal text-[#64748B]">
                        R01~R17 상세 근거
                      </span>
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 text-xs">
                        {c.isUnlocked && c.flaggedRuleSummary ? (
                          <span className="font-semibold text-[#0F172A]">
                            {c.flaggedRuleSummary}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                            <Lock className="h-3.5 w-3.5 text-[#0F172A]" />
                            잠금 해제 후 확인
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 잠금 행 2 */}
                  <tr className="bg-[#F6F7F9]/60">
                    <td className="px-4 py-3 font-semibold text-[#475569]">
                      84㎡ 추정 추가분담금
                      <span className="block text-[11px] font-normal text-[#64748B]">
                        공사비 850만·비례율 100%
                      </span>
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 font-bold text-[#0F172A] font-mono-num">
                        {c.isUnlocked && c.contribution84Text ? (
                          c.contribution84Text
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] font-sans">
                            <Lock className="h-3.5 w-3.5 text-[#0F172A]" />
                            잠금 해제 후 확인
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 잠금 행 3 */}
                  <tr className="bg-[#F6F7F9]/60">
                    <td className="px-4 py-3 font-semibold text-[#475569]">
                      물건별 맞춤 방어 특약 · 카톡
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 text-xs">
                        {c.isUnlocked && c.defenseSummary ? (
                          <span className="font-semibold text-[#0F172A]">{c.defenseSummary}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                            <Lock className="h-3.5 w-3.5 text-[#0F172A]" />
                            잠금 해제 후 확인
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 상세 리포트 이동 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#475569]">상세 리포트</td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3">
                        <Link
                          href={c.reportId ? `/report/${c.reportId}` : '/inspect/new?plan=pack3'}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0F172A] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-[#0F172A] hover:text-white transition-colors"
                        >
                          {c.isUnlocked
                            ? '리포트 열기'
                            : c.reportId
                              ? '잠금 해제하기'
                              : '내 매물로 검사'}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* 하단 고정 3건 패스 전환 바 — 초기 0채 플래시 방지 + 로드 후 선택 건수({comparedCount}채) 동적 바인딩 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-[#0B1120] px-4 py-3.5 text-white">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-3">
          {loading ? (
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />
              비교 후보 불러오는 중...
            </p>
          ) : (
            <p className="text-xs sm:text-sm font-bold text-slate-100 text-center sm:text-left font-mono-num">
              지금 비교 중인{' '}
              <span className="text-white underline underline-offset-4">{comparedCount}채</span>{' '}
              전체 잠금 해제 — <span>3건 60일 패스 59,000원</span>{' '}
              <span className="text-slate-400 font-normal font-sans">
                (단건 3회 대비 28,000원 절약)
              </span>
            </p>
          )}
          <Link
            href="/inspect/new?plan=pack3"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#0F172A] hover:bg-slate-100 transition-colors shrink-0"
          >
            <span>3건 패스로 전체 리포트 열기</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
