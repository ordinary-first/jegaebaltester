'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Columns3,
  Loader2,
  Lock,
  Plus,
  Sparkles,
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
  RED: 'bg-[#DC2626] text-white',
  ORANGE: 'bg-[#EA580C] text-white',
  YELLOW: 'bg-yellow-600 text-white',
  PROPERTY_CLEAR: 'bg-[#1D4ED8] text-white',
};

const GRADE_LABEL: Record<OverallGrade, string> = {
  RED: 'RED (현금청산 고위험)',
  ORANGE: 'ORANGE (구청 확인 필수)',
  YELLOW: 'YELLOW (대출·하자 주의)',
  PROPERTY_CLEAR: 'PROPERTY_CLEAR (1단계 미검출)',
};

const DEMO_CANDIDATES: CompareCandidate[] = [
  {
    id: 'demo-singil-a',
    isDemo: true,
    isUnlocked: false,
    address: '영등포구 신길동 ○○ (샘플)',
    unitName: '후보 A',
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
    address: '동작구 사당동 ○○ (샘플)',
    unitName: '후보 B',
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
    address: '동대문구 청량리동 ○○ (샘플)',
    unitName: '후보 C',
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
  // 평당 공사비 850만, 공급 34평, 간접비 1.35, 토지 기본가 2.8억 기준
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

/**
 * 동일 주소·호수 중복 리포트를 제거하고 최신 1건만 남긴다.
 */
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

export default function ComparePage() {
  const [loading, setLoading] = useState(true);
  const [candidates, setCandidates] = useState<CompareCandidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [manualIdInput, setManualIdInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/compare')
      .then((r) => (r.ok ? r.json() : { reports: [] }))
      .then((data) => {
        const rawList = (data.reports ?? []) as ReportResponseDTO[];
        const deduped = deduplicateReports(rawList);
        if (deduped.length === 0) {
          setCandidates(DEMO_CANDIDATES);
          setSelectedIds(DEMO_CANDIDATES.map((c) => c.id));
          setIsDemoMode(true);
        } else {
          const mapped = deduped.map(dtoToCandidate);
          setCandidates(mapped);
          setSelectedIds(mapped.slice(0, 3).map((c) => c.id));
          setIsDemoMode(false);
        }
      })
      .catch(() => {
        setCandidates(DEMO_CANDIDATES);
        setSelectedIds(DEMO_CANDIDATES.map((c) => c.id));
        setIsDemoMode(true);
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
    setIsDemoMode(false);
    setCandidates((prev) => {
      const realOnly = prev.filter((c) => !c.isDemo);
      if (realOnly.some((c) => c.id === added.id)) return realOnly;
      return [added, ...realOnly];
    });
    setSelectedIds((prev) => {
      const realIds = prev.filter((x) => !x.startsWith('demo-'));
      if (realIds.includes(added.id)) return realIds;
      return [added.id, ...realIds].slice(0, 3);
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

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-28 space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Columns3 className="h-3.5 w-3.5 text-[#1D4ED8]" />
            임장 후보 3건 60일 패스 · 17대 법령 기준
          </div>
          <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
            임장 후보 최대 3건 나란히 리스크·분담금 비교
          </h1>
        </div>
        <Link
          href="/inspect/new?plan=pack3"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#1E40AF] shadow-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          새 매물 정밀 검사하기
        </Link>
      </section>

      {/* 데모 비교표 안내 배너 */}
      {isDemoMode && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#1D4ED8] shrink-0" />
            <span>
              <strong>비교표 미리보기 (비식별 샘플 3건):</strong> 내 후보 매물을 검사하면 이 자리에서 실제 매물 3채의 권리산정기준일·17대 위험 신호·추가분담금을 나란히 비교할 수 있습니다.
            </span>
          </div>
          <Link
            href="/inspect/new?plan=pack3"
            className="font-extrabold text-[#1D4ED8] hover:underline shrink-0"
          >
            내 매물 1채 먼저 검사하기 →
          </Link>
        </div>
      )}

      {/* 리포트 ID 직접 추가 */}
      <form
        onSubmit={handleAddReportById}
        className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          value={manualIdInput}
          onChange={(e) => setManualIdInput(e.target.value)}
          placeholder="다른 기기에서 검사한 리포트 ID를 입력해 비교표에 추가하세요"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
        />
        <button
          type="submit"
          className="rounded-lg border border-slate-900 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          비교표에 추가
        </button>
      </form>

      {errorMsg && (
        <p className="text-xs font-semibold text-[#DC2626]">{errorMsg}</p>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          비교 데이터를 불러오는 중...
        </div>
      ) : (
        <>
          {/* 비교 후보 선택 칩 */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <p className="text-xs font-bold text-slate-700">
              비교할 후보 선택 (최대 3건, 현재 {compared.length}건 비교 중)
            </p>
            <div className="flex flex-wrap gap-2">
              {candidates.map((c) => {
                const selected = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleSelect(c.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    [{c.overallGrade === 'PROPERTY_CLEAR' ? '1단계 미검출' : c.overallGrade}]{' '}
                    {c.address} {c.unitName ?? ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3건 나란히 비교 테이블 (공개 공부 항목 즉시 노출 / 핵심 법령·분담금·방어키트 잠금) */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="w-40 px-4 py-3.5 font-bold text-slate-600">비교 항목</th>
                  {compared.map((c) => (
                    <th key={c.id} className="px-4 py-3.5 align-top">
                      <p className="font-extrabold text-slate-900">
                        {c.unitName ? `${c.unitName} · ` : ''}
                        {c.address}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                        {c.zoneName}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {/* 공개 행 1: 1단계 집 검사 등급 */}
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700 bg-slate-50/40">
                    1단계 집 검사 등급
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-extrabold ${GRADE_BADGE[c.overallGrade]}`}
                      >
                        {GRADE_LABEL[c.overallGrade]}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* 공개 행 2: 신호등 건수 (17대 기준) */}
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700 bg-slate-50/40">
                    신호등 건수 (17대 기준)
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3 font-mono-num text-xs">
                      <span className="font-bold text-[#DC2626]">RED {c.counts.red}</span> ·{' '}
                      <span className="font-bold text-[#EA580C]">ORANGE {c.counts.orange}</span> ·{' '}
                      <span className="font-bold text-[#1D4ED8]">
                        1단계 미검출 {c.counts.clear}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* 공개 행 3: 권리산정기준일 (무료 공개) */}
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700 bg-slate-50/40">
                    권리산정기준일
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3 font-bold text-slate-900 font-mono-num">
                      {c.rightsCutoffDate ?? '미지정(소급 주의)'}
                    </td>
                  ))}
                </tr>

                {/* 공개 행 4: 토허제 여부 (무료 공개) */}
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700 bg-slate-50/40">
                    토허제 여부
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3 text-xs font-semibold">
                      {c.isToheoje ? (
                        <span className="text-[#DC2626]">
                          {c.toheojeScope === 'ROAD_ONLY'
                            ? '사도(도로) 한정 토허제'
                            : '실거주 2년 필수 (전면)'}
                        </span>
                      ) : (
                        <span className="text-[#059669]">전면 토허제 미지정</span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* 공개 행 5: 건축HUB 위반 표기 (무료 공개) */}
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700 bg-slate-50/40">
                    건축HUB 위반 표기
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3 text-xs font-semibold">
                      {c.hasViolationFlag ? (
                        <span className="text-[#DC2626]">위반건축물 등재</span>
                      ) : (
                        <span className="text-slate-700">위반표기 없음</span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* 잠금 행 1: 적발된 구체적 법령 조문 (R01~R17) */}
                <tr className="bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-700">
                    적발된 구체적 법령 조문
                    <span className="block text-[10px] font-normal text-slate-400">
                      (R01~R17 상세 근거)
                    </span>
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3 text-xs">
                      {c.isUnlocked && c.flaggedRuleSummary ? (
                        <span className="font-semibold text-slate-900">{c.flaggedRuleSummary}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                          <Lock className="h-3 w-3 text-[#1D4ED8]" />
                          잠금 해제 후 확인
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* 잠금 행 2: 84㎡ 추정 추가분담금 */}
                <tr className="bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-700">
                    84㎡ 추정 추가분담금
                    <span className="block text-[10px] font-normal text-slate-400">
                      (공사비 850만·비례율 100% 기준)
                    </span>
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3 font-bold text-slate-900 font-mono-num">
                      {c.isUnlocked && c.contribution84Text ? (
                        c.contribution84Text
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500 font-sans">
                          <Lock className="h-3 w-3 text-[#1D4ED8]" />
                          잠금 해제 후 확인
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* 잠금 행 3: 물건별 맞춤 방어 특약 · 카톡 대본 */}
                <tr className="bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-700">
                    물건별 맞춤 방어 특약 · 카톡 대본
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3 text-xs">
                      {c.isUnlocked && c.defenseSummary ? (
                        <span className="font-semibold text-[#059669]">{c.defenseSummary}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                          <Lock className="h-3 w-3 text-[#1D4ED8]" />
                          잠금 해제 후 확인
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* 상세 리포트 이동 */}
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700 bg-slate-50/40">
                    상세 리포트
                  </td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-4 py-3">
                      <Link
                        href={c.reportId ? `/report/${c.reportId}` : '/inspect/new?plan=pack3'}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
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

      {/* 하단 고정 3건 패스 전환 바 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-[#0B1220] px-4 py-3.5 text-white shadow-[0_-6px_24px_rgba(15,23,42,0.25)]">
        <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-bold text-slate-100 text-center sm:text-left">
            지금 비교 중인 3채 전체 잠금 해제 —{' '}
            <strong className="text-sky-300">3건 60일 패스 59,000원</strong>{' '}
            <span className="text-slate-300 font-normal">(단건 3회 대비 28,000원 절약)</span>
          </p>
          <Link
            href="/inspect/new?plan=pack3"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-blue-600 transition-colors shrink-0"
          >
            <span>3건 패스로 전체 리포트 열기</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
