'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Columns3,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type { ReportResponseDTO, UnlockedReportDTO } from '@/lib/reports/paywallDto';
import type { OverallGrade } from '@/lib/rules/types';

const GRADE_BADGE: Record<OverallGrade, string> = {
  RED: 'bg-red-600 text-white',
  ORANGE: 'bg-orange-600 text-white',
  YELLOW: 'bg-yellow-600 text-white',
  PROPERTY_CLEAR: 'bg-[#1D4ED8] text-white',
};

const GRADE_LABEL: Record<OverallGrade, string> = {
  RED: 'RED (가계약 보류)',
  ORANGE: 'ORANGE (구청 확인)',
  YELLOW: 'YELLOW (주의)',
  PROPERTY_CLEAR: '1단계 통과 (집주인 확인 필수)',
};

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

export default function ComparePage() {
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<ReportResponseDTO[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [manualIdInput, setManualIdInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/compare')
      .then((r) => (r.ok ? r.json() : { reports: [] }))
      .then((data) => {
        const list = (data.reports ?? []) as ReportResponseDTO[];
        setReports(list);
        setSelectedIds(list.slice(0, 3).map((r) => r.reportId));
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
    setReports((prev) =>
      prev.some((r) => r.reportId === found.reportId) ? prev : [found, ...prev]
    );
    setSelectedIds((prev) => {
      if (prev.includes(found.reportId)) return prev;
      return [found.reportId, ...prev].slice(0, 3);
    });
    setManualIdInput('');
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }

  const compared = selectedIds
    .map((id) => reports.find((r) => r.reportId === id))
    .filter((r): r is ReportResponseDTO => Boolean(r));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Columns3 className="h-3.5 w-3.5" />
            임장 후보 3건 60일 패스
          </div>
          <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
            임장 후보 최대 3건 나란히 리스크·분담금 비교
          </h1>
        </div>
        <Link
          href="/inspect/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          새 매물 정밀 검사하기
        </Link>
      </section>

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
        <p className="text-xs font-semibold text-red-600">{errorMsg}</p>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          내 검사 리포트를 불러오는 중...
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <ShieldCheck className="mx-auto h-9 w-9 text-slate-400" />
          <p className="text-sm font-bold text-slate-900">
            아직 이 브라우저에서 검사한 리포트가 없습니다.
          </p>
          <p className="text-xs text-slate-500">
            서울 후보 빌라 2~3곳을 먼저 검사하시면 여기에서 권리산정기준일·위험 신호·추정 분담금을 나란히 비교할 수 있습니다.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            무료 1차 조회 시작하기
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <>
          {/* 내 리포트 선택 칩 */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <p className="text-xs font-bold text-slate-700">
              비교할 후보 선택 (최대 3건, 현재 {selectedIds.length}건 선택됨)
            </p>
            <div className="flex flex-wrap gap-2">
              {reports.map((r) => {
                const selected = selectedIds.includes(r.reportId);
                return (
                  <button
                    key={r.reportId}
                    type="button"
                    onClick={() => toggleSelect(r.reportId)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    [{r.overallGrade === 'PROPERTY_CLEAR' ? '1단계 통과' : r.overallGrade}] {r.meta.address} {r.meta.unitName ?? ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3건 나란히 비교 테이블 */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="w-36 px-4 py-3 font-bold text-slate-600">비교 항목</th>
                  {compared.map((r) => (
                    <th key={r.reportId} className="px-4 py-3 align-top">
                      <p className="font-bold text-slate-900">
                        {r.meta.address} {r.meta.unitName ?? ''}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                        {r.meta.zoneName}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">1단계 집 검사 등급</td>
                  {compared.map((r) => (
                    <td key={r.reportId} className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md px-2.5 py-1 text-xs font-bold ${GRADE_BADGE[r.overallGrade]}`}
                      >
                        {GRADE_LABEL[r.overallGrade]}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">신호등 건수</td>
                  {compared.map((r) => (
                    <td key={r.reportId} className="px-4 py-3 tabular-nums text-xs">
                      <span className="font-bold text-red-600">RED {r.counts.red}</span> ·{' '}
                      <span className="font-bold text-orange-600">ORANGE {r.counts.orange}</span> ·{' '}
                      <span className="font-bold text-yellow-700">YELLOW {r.counts.yellow}</span> ·{' '}
                      <span className="text-[#1D4ED8]">미검출 {r.counts.pass}</span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">권리산정기준일</td>
                  {compared.map((r) => (
                    <td key={r.reportId} className="px-4 py-3 tabular-nums">
                      {r.isUnlocked ? (
                        r.normalizedInput.rightsCutoffDate ?? '미고시'
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Lock className="h-3 w-3" /> 잠금 해제 후 확인
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">대지지분 / 전용면적</td>
                  {compared.map((r) => (
                    <td key={r.reportId} className="px-4 py-3 tabular-nums">
                      {r.isUnlocked ? (
                        `대지 ${r.normalizedInput.landShareM2}㎡ · 전용 ${r.normalizedInput.exclusiveAreaM2}㎡`
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Lock className="h-3 w-3" /> 잠금 해제 후 확인
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">토허제 · 위반건축물</td>
                  {compared.map((r) => (
                    <td key={r.reportId} className="px-4 py-3 text-xs">
                      {r.isUnlocked ? (
                        <span>
                          {r.normalizedInput.isToheoje ? '토허제 지정' : '토허제 미지정'} /{' '}
                          {r.normalizedInput.hasViolationFlag ? '위반건축물 등재' : '위반 없음'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Lock className="h-3 w-3" /> 잠금 해제 후 확인
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">
                    84㎡ 추정 추가분담금
                    <span className="block text-[10px] font-normal text-slate-400">
                      (공사비 850만·비례율 100% 기준)
                    </span>
                  </td>
                  {compared.map((r) => (
                    <td key={r.reportId} className="px-4 py-3 font-bold text-slate-900 tabular-nums">
                      {r.isUnlocked ? (
                        formatManWon(estimateContribution84Man(r))
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-normal text-slate-400">
                          <Lock className="h-3 w-3" /> 잠금 해제 후 확인
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">상세 리포트</td>
                  {compared.map((r) => (
                    <td key={r.reportId} className="px-4 py-3">
                      <Link
                        href={`/report/${r.reportId}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        {r.isUnlocked ? '리포트 열기' : '잠금 해제하기'}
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
  );
}
