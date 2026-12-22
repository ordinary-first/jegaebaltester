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

const GRADE_STYLE: Record<OverallGrade, { pill: string; dot: string; label: string; short: string }> = {
  RED: {
    pill: 'bg-[#FEF2F2] text-[#DC2626]',
    dot: 'bg-[#DC2626]',
    label: '계약 보류 권고 · 탈락 사유',
    short: '탈락 사유',
  },
  ORANGE: {
    pill: 'bg-[#FFFBEB] text-[#B45309]',
    dot: 'bg-[#D97706]',
    label: '확인 후 진행 가능 · 현장 확인',
    short: '현장 확인',
  },
  YELLOW: {
    pill: 'bg-[#F1F5F9] text-[#334155]',
    dot: 'bg-[#64748B]',
    label: '조건 충족 시 진행 · 조건 유의',
    short: '조건 유의',
  },
  PROPERTY_CLEAR: {
    pill: 'bg-[#F8FAFC] text-[#475569]',
    dot: 'bg-[#94A3B8]',
    label: '공부 결격 없음',
    short: '공부 결격 없음',
  },
};

const DEMO_CANDIDATES: CompareCandidate[] = [
  {
    id: 'demo-singil-a',
    isDemo: true,
    isUnlocked: false,
    address: '영등포구 신길동 ○○',
    unitName: '후보 A (샘플)',
    zoneName: '북신길 신통기획 (신길동 113-5 일대)',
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
            .map((r) => r.lawRef)
            .join(' · ')
        : '공부상 17대 결격 조문 미검출';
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
      defenseSummary: `맞춤 특약 ${clauseCount}종 · 카톡 3톤`,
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

  // 위험 건수가 가장 적은 우위 후보 식별 (동점 시 clear 높은 후보)
  const safestId =
    compared.length > 0
      ? [...compared].sort((a, b) => {
          const scoreA = a.counts.red * 10 + a.counts.orange * 2 + a.counts.yellow;
          const scoreB = b.counts.red * 10 + b.counts.orange * 2 + b.counts.yellow;
          return scoreA - scoreB || b.counts.clear - a.counts.clear;
        })[0]?.id ?? null
      : null;

  return (
    <div className="bg-white min-h-screen">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:pt-7 pb-36 space-y-4">
        <section className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.02em] text-[#64748B]">
              <Columns3 className="h-3.5 w-3.5 text-[#0F172A]" />
              후보 비교표 · 17대 법령 기준
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111827]">
              임장 후보 최대 3건 나란히 리스크·분담금 비교
            </h1>
          </div>
          <Link
            href="/inspect/new?plan=pack3"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            새 매물 정밀 검사하기
          </Link>
        </section>

        {/* 비교표 샘플 안내 (좌측 4px 바 제거 · 경량 라운드 박스) */}
        {hasDemoSupplement && (
          <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#334155]">
            <p>
              <strong className="text-[#111827]">3열 비교표 미리보기:</strong> 검사한 후보가 3건 미만이어서 비식별 샘플을 함께 배치했습니다. 내 후보를 추가하면 즉시 대체됩니다.
            </p>
            <Link
              href="/inspect/new?plan=pack3"
              className="font-bold text-[#111827] underline underline-offset-4 hover:text-slate-600 shrink-0"
            >
              내 매물 검사 추가 →
            </Link>
          </div>
        )}

        {/* 리포트 ID 직접 추가 */}
        <form onSubmit={handleAddReportById} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={manualIdInput}
            onChange={(e) => setManualIdInput(e.target.value)}
            placeholder="다른 기기에서 검사한 리포트 ID를 입력해 비교표에 추가하세요"
            className="flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs sm:text-sm text-[#111827] focus:border-[#0F172A] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
          >
            비교표에 추가
          </button>
        </form>

        {errorMsg && (
          <p className="text-xs font-semibold text-[#DC2626]">{errorMsg}</p>
        )}

        {loading ? (
          <div className="rounded-[14px] border border-[#E2E8F0] py-16 text-center text-sm text-[#64748B] flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            비교 데이터를 불러오는 중...
          </div>
        ) : (
          <>
            {/* 비교 후보 알약형(Pill) 선택 칩 */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#64748B] font-mono-num">
                비교 대상 선택 (최대 3건 · 현재 {comparedCount}채 비교 중)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {candidates.map((c) => {
                  const selected = selectedIds.includes(c.id);
                  const gradeInfo = GRADE_STYLE[c.overallGrade];
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleSelect(c.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0F172A] bg-[#0F172A] text-white'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          selected ? 'bg-white' : gradeInfo.dot
                        }`}
                      />
                      <span>
                        [{gradeInfo.short}] {c.address} {c.unitName ?? ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2초 스캔 비교 매트릭스 (영문 RED/ORANGE/R01~R17 0건 · 우위 후보 연한 하이라이트) */}
            <div className="overflow-x-auto rounded-[14px] border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              <table className="w-full min-w-[720px] table-fixed border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <th className="w-40 px-4 py-3 font-bold text-[#64748B]">비교 항목</th>
                    {compared.map((c) => {
                      const isSafest = c.id === safestId;
                      return (
                        <th
                          key={c.id}
                          className={`px-4 py-3 align-top border-l border-[#F1F5F9] ${
                            isSafest ? 'bg-[#F8FAFC]' : 'bg-white'
                          }`}
                        >
                          {isSafest && (
                            <div className="mb-1">
                              <span className="inline-flex rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold text-white">
                                비교 우위
                              </span>
                            </div>
                          )}
                          <p className="font-bold text-[#111827] leading-snug break-keep">
                            {c.unitName ? `${c.unitName} · ` : ''}
                            {c.address}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                            {c.zoneName === '신길동 113-5 일대 (북신길 신통기획)'
                              ? '북신길 신통기획 (신길동 113-5 일대)'
                              : c.zoneName}
                          </p>
                          {/* 열 헤더 1줄 행동 판정 요약 바 (6px 상태 점) */}
                          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-mono-num font-bold">
                            <span className="inline-flex items-center gap-1 text-[#DC2626]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                              탈락 사유 {c.counts.red}
                            </span>
                            <span className="text-[#CBD5E1]">·</span>
                            <span className="inline-flex items-center gap-1 text-[#B45309]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                              현장 확인 {c.counts.orange}
                            </span>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {/* 공개 행 1 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#64748B]">1단계 집 검사</td>
                    {compared.map((c) => {
                      const isSafest = c.id === safestId;
                      const g = GRADE_STYLE[c.overallGrade];
                      return (
                        <td
                          key={c.id}
                          className={`px-4 py-3 border-l border-[#F1F5F9] ${
                            isSafest ? 'bg-[#F8FAFC]/70' : ''
                          }`}
                        >
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${g.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${g.dot}`} />
                            {g.label}
                          </span>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 공개 행 2 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#64748B]">권리산정기준일</td>
                    {compared.map((c) => {
                      const isSafest = c.id === safestId;
                      return (
                        <td
                          key={c.id}
                          className={`px-4 py-3 font-bold font-mono-num border-l border-[#F1F5F9] ${
                            isSafest ? 'bg-[#F8FAFC]/70' : ''
                          } ${c.rightsCutoffDate ? 'text-[#111827]' : 'text-[#DC2626]'}`}
                        >
                          {c.rightsCutoffDate ?? '미지정 (소급 주의)'}
                        </td>
                      );
                    })}
                  </tr>

                  {/* 공개 행 3 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#64748B]">토허제 여부</td>
                    {compared.map((c) => {
                      const isSafest = c.id === safestId;
                      return (
                        <td
                          key={c.id}
                          className={`px-4 py-3 text-xs font-semibold border-l border-[#F1F5F9] ${
                            isSafest ? 'bg-[#F8FAFC]/70' : ''
                          }`}
                        >
                          {c.isToheoje ? (
                            <span className="text-[#DC2626]">
                              {c.toheojeScope === 'ROAD_ONLY'
                                ? '사도 한정 토허제'
                                : '실거주 2년 필수'}
                            </span>
                          ) : (
                            <span className="text-[#475569]">미지정</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* 공개 행 4 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#64748B]">위반건축물 표기</td>
                    {compared.map((c) => {
                      const isSafest = c.id === safestId;
                      return (
                        <td
                          key={c.id}
                          className={`px-4 py-3 text-xs font-semibold border-l border-[#F1F5F9] ${
                            isSafest ? 'bg-[#F8FAFC]/70' : ''
                          }`}
                        >
                          {c.hasViolationFlag ? (
                            <span className="text-[#DC2626]">위반건축물 등재</span>
                          ) : (
                            <span className="text-[#475569]">위반 표기 없음</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* 잠금 행 1 */}
                  <tr className="bg-[#F8FAFC]/40">
                    <td className="px-4 py-3 font-semibold text-[#64748B]">
                      적발 법령 근거
                      <span className="block text-[11px] font-normal text-[#94A3B8]">
                        17대 항목 상세
                      </span>
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 text-xs border-l border-[#F1F5F9]">
                        {c.isUnlocked && c.flaggedRuleSummary ? (
                          <span className="font-semibold text-[#111827]">
                            {c.flaggedRuleSummary}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                            <Lock className="h-3.5 w-3.5 text-[#475569]" />
                            잠금 해제 후 확인
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 잠금 행 2 */}
                  <tr className="bg-[#F8FAFC]/40">
                    <td className="px-4 py-3 font-semibold text-[#64748B]">
                      84㎡ 추정 분담금
                      <span className="block text-[11px] font-normal text-[#94A3B8]">
                        공사비 850만 기준
                      </span>
                    </td>
                    {compared.map((c) => (
                      <td
                        key={c.id}
                        className="px-4 py-3 font-bold text-[#111827] font-mono-num border-l border-[#F1F5F9]"
                      >
                        {c.isUnlocked && c.contribution84Text ? (
                          c.contribution84Text
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] font-sans">
                            <Lock className="h-3.5 w-3.5 text-[#475569]" />
                            잠금 해제 후 확인
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 잠금 행 3 */}
                  <tr className="bg-[#F8FAFC]/40">
                    <td className="px-4 py-3 font-semibold text-[#64748B]">맞춤 방어 특약</td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 text-xs border-l border-[#F1F5F9]">
                        {c.isUnlocked && c.defenseSummary ? (
                          <span className="font-semibold text-[#111827]">{c.defenseSummary}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                            <Lock className="h-3.5 w-3.5 text-[#475569]" />
                            잠금 해제 후 확인
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 상세 리포트 이동 */}
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#64748B]">상세 리포트</td>
                    {compared.map((c) => (
                      <td key={c.id} className="px-4 py-3 border-l border-[#F1F5F9]">
                        <Link
                          href={c.reportId ? `/report/${c.reportId}` : '/inspect/new?plan=pack3'}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#111827] hover:border-[#0F172A] hover:bg-[#0F172A] hover:text-white transition-colors"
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

      {/* 경량 화이트 플로팅 하단 바 (초기 0채 플래시 방지 · 엠대시 제거) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#CBD5E1] bg-white/95 backdrop-blur px-4 py-3 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2.5">
          {loading ? (
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#64748B]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#64748B]" />
              비교 후보 불러오는 중...
            </p>
          ) : (
            <p className="text-xs sm:text-sm font-bold text-[#111827] text-center sm:text-left font-mono-num">
              지금 비교 중인{' '}
              <span className="underline underline-offset-4">{comparedCount}채</span> 전체 잠금 해제 ·{' '}
              <span>3건 60일 패스 59,000원</span>{' '}
              <span className="text-[#64748B] font-normal font-sans">
                (단건 3회 대비 28,000원 절약)
              </span>
            </p>
          )}
          <Link
            href="/inspect/new?plan=pack3"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <span>3건 패스로 전체 리포트 열기</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
