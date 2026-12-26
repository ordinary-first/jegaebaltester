import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  HelpCircle,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import AddressSearchForm from '@/components/AddressSearchForm';
import {
  buildZoneFaqs,
  buildZoneJsonLd,
  buildZoneTopRisks,
  formatCutoffBasisLabel,
  formatCutoffDate,
  formatProjectLawLabel,
  formatStageLabel,
  formatToheojeLabel,
  getNearbyZones,
  getVerifiedZoneBySlug,
  getVerifiedZones,
  SITE_BASE_URL,
} from '@/lib/seo/zones';

export const revalidate = 3600;

export async function generateStaticParams() {
  const zones = await getVerifiedZones();
  return zones.map((zone) => ({ slug: zone.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const zone = await getVerifiedZoneBySlug(slug);

  if (!zone) {
    return {
      title: '구역을 찾을 수 없습니다',
      robots: { index: false, follow: false },
    };
  }

  const cutoffText = formatCutoffDate(zone.rights_cutoff_date);
  const title = `${zone.zone_name} 권리산정기준일 · 토허제 · 현금청산 확인`;
  const description = `서울 ${zone.gu_name} ${zone.dong_name} ${zone.zone_name} 권리산정기준일(${cutoffText}), 토지거래허가구역, 현금청산 위험 패턴 TOP 3와 무료 지번 조회를 1분 만에 확인하세요.`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_BASE_URL}/zones/${zone.slug}`,
    },
    openGraph: {
      title: `${title} | 물딱지검사기`,
      description,
      url: `${SITE_BASE_URL}/zones/${zone.slug}`,
      type: 'article',
      locale: 'ko_KR',
    },
  };
}

export default async function ZoneDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const zones = await getVerifiedZones();
  const zone = zones.find((z) => z.slug === slug);

  if (!zone) {
    notFound();
  }

  const cutoffText = formatCutoffDate(zone.rights_cutoff_date);
  const topRisks = buildZoneTopRisks(zone);
  const faqs = buildZoneFaqs(zone);
  const nearbyZones = getNearbyZones(zones, zone, 5);
  const { webPage, faqPage } = buildZoneJsonLd(zone, SITE_BASE_URL);
  const modifiedDateLabel = zone.updated_at.slice(0, 10);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12 space-y-8">
      {/* JSON-LD 구조화 데이터 (WebPage + FAQPage) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPage) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPage) }}
      />

      {/* 상단 브레드크럼 & ⑤ 최신 검수 일시 배지 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link
          href="/zones"
          className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          서울 정비구역 전체 목록
        </Link>

        <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#F6F7F9] px-3 py-1 font-semibold text-[#334155] font-mono-num">
          <CalendarClock className="h-3.5 w-3.5 text-[#0F172A]" />
          고시문 검수완료 · 최종 업데이트: {modifiedDateLabel}
        </div>
      </div>

      {/* 헤더 */}
      <header className="space-y-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <MapPin className="h-3.5 w-3.5 text-red-600" />
          서울특별시 {zone.gu_name} {zone.dong_name} · {formatProjectLawLabel(zone.project_law)}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight">
          {zone.zone_name} 권리산정기준일 · 토허제 · 현금청산 확인
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          가계약금 송금 전 반드시 대조해야 할 {zone.zone_name}의 검수된 권리산정기준일, 토지거래허가구역 적용 범위, 현금청산 위험 패턴 TOP 3를 정리했습니다.
        </p>
      </header>

      {/* ① 구역 팩트 요약 카드 */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-slate-700" />
            구역 핵심 팩트 요약표
          </h2>
          {zone.source_notice_no && (
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              근거: {zone.source_notice_no}
            </span>
          )}
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <dt className="font-semibold text-slate-500">권리산정기준일</dt>
            <dd className="text-sm font-extrabold text-red-700 tabular-nums">{cutoffText}</dd>
            <p className="text-[11px] text-slate-600">
              {formatCutoffBasisLabel(zone.cutoff_basis_type)}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <dt className="font-semibold text-slate-500">토지거래허가구역 (토허제)</dt>
            <dd className="text-sm font-bold text-slate-900">
              {zone.is_toheoje ? '지정 중' : '미지정'}
            </dd>
            <p className="text-[11px] text-slate-600">
              {formatToheojeLabel(zone.is_toheoje, zone.toheoje_scope, zone.toheoje_until)}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <dt className="font-semibold text-slate-500">적용 법령 및 진행 단계</dt>
            <dd className="font-bold text-slate-900">{formatProjectLawLabel(zone.project_law)}</dd>
            <p className="text-[11px] text-slate-600">
              현재 단계: {formatStageLabel(zone.current_stage, zone.zone_name)}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <dt className="font-semibold text-slate-500">투기과열지구 / 계획 세대수</dt>
            <dd className="font-bold text-slate-900 tabular-nums">
              {zone.is_speculative_zone ? '투기과열지구 해당' : '비투기과열지구'}
              {zone.est_total_units ? ` · 약 ${zone.est_total_units.toLocaleString()}세대` : ''}
            </dd>
            <p className="text-[11px] text-slate-600">
              {zone.est_owners_count
                ? `추정 토지등소유자 약 ${zone.est_owners_count.toLocaleString()}명`
                : '세부 소유자 수·조합원 자격은 관할 구청 주거정비과 최종 확인 권장'}
            </p>
          </div>
        </dl>
      </section>

      {/* ② 이 구역에서 가장 치명적인 물딱지 패턴 TOP 3 */}
      <section className="space-y-3.5">
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-1.5">
          <ShieldAlert className="h-5 w-5 text-red-600" />
          {zone.zone_name} 가계약 전 반드시 체크할 물딱지 패턴 TOP 3
        </h2>

        <div className="space-y-3">
          {topRisks.map((risk, idx) => (
            <article
              key={`${risk.ruleCode}-${idx}`}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    risk.severity === 'RED'
                      ? 'border-red-200 bg-[#FEF2F2] text-[#DC2626]'
                      : 'border-amber-200 bg-[#FFFBEB] text-[#B45309]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      risk.severity === 'RED' ? 'bg-[#DC2626]' : 'bg-[#D97706]'
                    }`}
                  />
                  {risk.severity === 'RED' ? '입주권 탈락 사유' : '현장 확인 필수'}
                </span>
                <span className="text-[11px] font-medium text-slate-500">{risk.lawRef}</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                {idx + 1}. {risk.title}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">{risk.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ③ 해당 구역 지번 프리필 무료 1차 조회 위젯 */}
      <section className="space-y-3">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            무료 1차 공부 조회
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            {zone.gu_name} {zone.dong_name} 매수 검토 지번을 지금 바로 조회하세요
          </h2>
          <p className="text-xs text-slate-600">
            아래 입력창의 번지와 동·호수만 실제 매물 주소로 수정하면 건축물대장 위반 여부와 권리산정기준일을 즉시 무료 조회할 수 있습니다.
          </p>
        </div>
        <AddressSearchForm initialAddress={zone.prefill_address} hideSamples />
      </section>

      {/* ④ 동적 FAQ 4문항 */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
          <HelpCircle className="h-4 w-4 text-slate-700" />
          {zone.zone_name} 자주 묻는 질문 (FAQ)
        </h2>

        <div className="divide-y divide-slate-100">
          {faqs.map((faq) => (
            <div key={faq.question} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Q. {faq.question}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ⑥ 동일 자치구 인근 정비구역 내부 링크 메시 (InternalLinkMesh) */}
      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900">
            인근 및 서울 주요 정비구역 권리산정기준일 함께 보기
          </h2>
          <Link href="/zones" className="text-xs font-semibold text-slate-600 hover:underline">
            전체 보기 →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {nearbyZones.map((other) => (
            <Link
              key={other.slug}
              href={`/zones/${other.slug}`}
              className="group rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 hover:border-slate-900 transition-colors flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-500">
                  {other.gu_name} {other.dong_name}
                </p>
                <p className="text-xs font-bold text-slate-900 truncate group-hover:underline">
                  {other.zone_name}
                </p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-900 shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* 법적 고지 */}
      <p className="text-[11px] text-slate-500 leading-relaxed flex items-start gap-1.5">
        <CheckCircle2 className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
        <span>
          본 페이지 정보는 서울시보 고시 및 공개 법령을 바탕으로 <strong>물딱지검사기 서울정비사업 리서치팀</strong>이 정리한 참고 자료이며 법률 감정이나 중개 행위가 아닙니다. 실제 매수 계약 전 등기부등본 17대 정밀 검사와 {zone.gu_name}청 주거정비과 최종 확인을 권장합니다.
        </span>
      </p>
    </div>
  );
}
