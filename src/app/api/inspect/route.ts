import { NextResponse } from 'next/server';
import { z } from 'zod';
import { executeFreeLookup } from '@/lib/external/lookupService';
import { mapPurposeToExclusiveUsage } from '@/lib/external/buildingHub';
import {
  buildDemoRegistryExtract,
  parseMaskedRegistryImages,
  type RegistryVisionExtract,
} from '@/lib/parsers/registryVision';
import { runVisionSanityCheck } from '@/lib/parsers/sanityCheck';
import { evaluateAllRules } from '@/lib/rules/engine';
import {
  classifyPurposeUsage,
  isRoadLandCategory,
  normalizeIsoDateSSOT,
} from '@/lib/rules/policies';
import type { RuleInput } from '@/lib/rules/types';
import { generateDefenseKit } from '@/lib/ai/defenseKit';
import { sanitizeDeep } from '@/lib/ai/disclaimerFilter';
import {
  findRecentDuplicateAuditReport,
  saveAuditReport,
} from '@/lib/store/reportStore';
import { getOrCreateGuestSession, GUEST_SESSION_COOKIE } from '@/lib/security/session';

const ManualLedgerExtractSchema = z.object({
  mainPurposeName: z.string().max(100).nullable().optional(),
  hasViolationFlag: z.boolean().optional().default(false),
  exclusiveAreaM2: z.number().nullable().optional(),
  hasConversionNote: z.boolean().optional().default(false),
  conversionNoteSnippet: z.string().max(200).nullable().optional(),
});

const InspectRequestSchema = z.object({
  address: z.string().min(2).max(200),
  unitName: z.string().max(50).optional().default(''),
  // Zero-PII: 브라우저 Canvas에서 로컬 마스킹 완료된 WebP 이미지 DataURL 배열 (서버 메모리에서만 처리)
  maskedImages: z.array(z.string()).max(15).optional().default([]),
  nonPiiAuditTokens: z.array(z.string()).max(500).optional().default([]),
  pdfSha256: z.string().max(128).optional(),
  ownerNameHashMatch: z.boolean().nullable().optional(),
  registryPurposeHint: z.string().max(80).nullable().optional(),
  buildingLedgerSource: z.enum(['MANUAL_PDF', 'API_ONLY']).optional().default('API_ONLY'),
  manualLedgerExtract: ManualLedgerExtractSchema.nullable().optional(),
  useSampleDemoRegistry: z.boolean().optional().default(false),

  // 사각지대 3~5문항 입력
  sellerMultiPropertyConfirmed: z.enum(['CONFIRMED_SINGLE', 'MULTI', 'UNKNOWN']),
  buyerReWinningWithin5Yr: z.boolean(),
  isResidentialPurchase: z.boolean(),
  sellerHoldYears: z.number().min(0).max(100).nullable().optional(),
  sellerResideYears: z.number().min(0).max(100).nullable().optional(),
  priorOwnerAppliedForUnit: z
    .enum(['CONFIRMED', 'NOT_APPLIED', 'UNKNOWN'])
    .optional()
    .default('UNKNOWN'),

  // Sanity Check 확인 모달을 거쳐 사용자가 확정 보정한 값
  confirmedOverrides: z
    .object({
      currentOwnerAcquiredDate: z.string().nullable().optional(),
      landShareM2: z.number().nullable().optional(),
      conversionDate: z.string().nullable().optional(),
      skipSanityModal: z.boolean().optional(),
    })
    .optional(),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = InspectRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? '검사 요청 값이 올바르지 않습니다.',
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // 1. 지번·구역·건축HUB 기준 스냅샷 조회 (서울 25개구 게이트키퍼 포함)
    const lookupRes = await executeFreeLookup({
      address: input.address,
      unitName: input.unitName,
    });

    if (lookupRes.status !== 200 || !('parcel' in lookupRes.body)) {
      return NextResponse.json(lookupRes.body, { status: lookupRes.status });
    }

    const { parcel, zone, building, hasRecentUnverifiedDraftInDong, lawSnapshotDate } =
      lookupRes.body;

    // 비회원 세션 해시 확인
    const guestSession = await getOrCreateGuestSession();
    const resolvedUnitName = input.unitName.trim() || building?.hoName || null;

    // P0-4 #1: 동일 세션 + 동일 PNU + 동일 동·호수 + 동일 PDF SHA-256 24시간 내 중복 업로드 Idempotency 보호
    if (input.pdfSha256 && !input.confirmedOverrides?.skipSanityModal) {
      const duplicate = await findRecentDuplicateAuditReport({
        guestSessionHash: guestSession.sessionHash,
        pnu: parcel.pnu,
        unitName: resolvedUnitName,
        pdfSha256: input.pdfSha256,
      });

      if (duplicate) {
        const dedupResponse = NextResponse.json({
          requiresUserConfirmation: false,
          deduplicated: true,
          reportId: duplicate.report_id,
          overallGrade: duplicate.overall_grade,
          counts: {
            red: duplicate.red_count,
            orange: duplicate.orange_count,
            yellow: duplicate.yellow_count,
            pass: duplicate.pass_count,
          },
        });
        if (guestSession.isNew) {
          const isHttps =
            req.url.startsWith('https://') ||
            req.headers.get('x-forwarded-proto') === 'https';
          dedupResponse.cookies.set(GUEST_SESSION_COOKIE, guestSession.rawToken, {
            httpOnly: true,
            secure: isHttps,
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 30,
          });
        }
        return dedupResponse;
      }
    }

    // 2. Stage 1: 마스킹된 등기부등본 Vision 취소선 파싱 (메모리 내 처리 후 즉시 파기)
    let registry: RegistryVisionExtract;
    if (input.maskedImages.length > 0) {
      registry = await parseMaskedRegistryImages(input.maskedImages);

      // Regex/산식 Sanity Check
      let sanity = runVisionSanityCheck(registry, input.nonPiiAuditTokens);
      if (sanity.confidence === 'LOW' && !input.confirmedOverrides?.skipSanityModal) {
        // 1회 자동 재추출 시도
        try {
          const hint = sanity.flags.map((f) => `${f.field}: ${f.reason}`).join('; ');
          const retried = await parseMaskedRegistryImages(input.maskedImages, hint);
          const retriedSanity = runVisionSanityCheck(retried, input.nonPiiAuditTokens);
          registry = retried;
          sanity = retriedSanity;
        } catch {
          // 재추출 실패 시 기존 결과로 사용자 확인 요청
        }
      }

      if (sanity.confidence === 'LOW' && !input.confirmedOverrides?.skipSanityModal) {
        return NextResponse.json(
          {
            requiresUserConfirmation: true,
            sanityCheck: sanity,
            extractedPreview: {
              currentOwnerAcquiredDate: registry.currentOwnerAcquiredDate,
              landShareM2: sanity.correctedLandShareM2 ?? registry.landShareM2,
              conversionDate: registry.conversionDate,
            },
          },
          { status: 200 }
        );
      }
    } else if (input.useSampleDemoRegistry) {
      registry = buildDemoRegistryExtract(parcel.pnu);
    } else {
      return NextResponse.json(
        {
          error: 'MISSING_REGISTRY_IMAGES',
          message:
            '브라우저에서 마스킹된 등기부등본 PDF 이미지를 업로드하거나 샘플 체험 모드를 선택해 주세요.',
        },
        { status: 400 }
      );
    }

    // 사용자 확인 보정값 반영
    if (input.confirmedOverrides) {
      if (input.confirmedOverrides.currentOwnerAcquiredDate !== undefined) {
        registry.currentOwnerAcquiredDate = input.confirmedOverrides.currentOwnerAcquiredDate;
      }
      if (
        input.confirmedOverrides.landShareM2 !== undefined &&
        input.confirmedOverrides.landShareM2 !== null
      ) {
        registry.landShareM2 = input.confirmedOverrides.landShareM2;
      }
      if (input.confirmedOverrides.conversionDate !== undefined) {
        registry.conversionDate = input.confirmedOverrides.conversionDate;
      }
    }

    // 건축물대장 PDF 보조 추출값이 있으면 API 결과보다 우선 반영 (구청 원본 우선)
    const manualLedger = input.manualLedgerExtract ?? null;
    const resolvedLedgerPurpose =
      manualLedger?.mainPurposeName?.trim() ||
      building?.mainPurposeName?.trim() ||
      building?.buildingMainPurposeName?.trim() ||
      null;
    const hasBuildingLedger = Boolean(
      (building && building.source !== 'UNAVAILABLE') || manualLedger
    );
    const resolvedLedgerAreaM2 =
      manualLedger?.exclusiveAreaM2 ?? building?.exclusiveAreaM2 ?? null;
    const resolvedExclusiveAreaM2 =
      registry.exclusiveAreaM2 ?? resolvedLedgerAreaM2 ?? 0;
    const resolvedExclusiveUsage = (() => {
      if (manualLedger?.mainPurposeName) {
        return mapPurposeToExclusiveUsage(manualLedger.mainPurposeName);
      }
      if (building && building.source !== 'UNAVAILABLE') {
        // 집합건물 호수 미선택으로 전유부 용도가 'OTHER'인 경우, 등기부 표제부 용도 힌트로 보완해 정상 빌라 RED 오탐 차단
        if (building.requiresUnitSelection && building.exclusiveUsage === 'OTHER') {
          if (input.registryPurposeHint) {
            return classifyPurposeUsage(input.registryPurposeHint);
          }
          if (building.buildingMainPurposeName) {
            return classifyPurposeUsage(building.buildingMainPurposeName);
          }
        }
        return building.exclusiveUsage;
      }
      if (input.registryPurposeHint) {
        return classifyPurposeUsage(input.registryPurposeHint);
      }
      return resolvedExclusiveAreaM2 === 0 ? 'LAND_ONLY' : 'RESIDENTIAL_VILLA';
    })();
    const sortedSplitDates = registry.landSplitDates
      .map((d) => normalizeIsoDateSSOT(d))
      .filter((d): d is string => Boolean(d))
      .sort();
    const resolvedLandShareM2 =
      registry.landShareM2 ??
      (building?.isCollectiveBuilding === false || resolvedExclusiveUsage === 'LAND_ONLY'
        ? (parcel.totalLandAreaM2 ?? 0)
        : 0);
    const resolvedViolationFlag = Boolean(
      building?.hasViolationFlag || manualLedger?.hasViolationFlag
    );
    const resolvedOwnerMismatch = Boolean(
      registry.landBuildingOwnerMismatch || input.ownerNameHashMatch === false
    );

    // 3. Stage 2: 17대 결정론적 순수 Rule Engine + 법원×구청 교차 검증(X01~X04) 실행
    const normalizedInput: RuleInput = {
      projectLaw: zone?.projectLaw ?? 'URBAN_REDEV',
      currentStage: zone?.currentStage ?? 'PRE_CANDIDATE',
      rightsCutoffDate: zone?.rightsCutoffDate ?? null,
      isSpeculativeZone: zone?.isSpeculativeZone ?? false,
      isToheoje: zone?.isToheoje ?? false,
      toheojeScope: zone?.toheojeScope ?? 'NONE',
      toheojeUntil: zone?.toheojeUntil ?? null,
      inclusionStatus: zone?.inclusionStatus ?? 'OUTSIDE',
      hasRecentUnverifiedDraftInDong,

      isRetentionZone: zone?.isRetentionZone ?? false,
      isPre20100716OrdinanceZone: zone?.isPre20100716OrdinanceZone ?? false,
      projectAppBefore20180124: zone?.projectAppBefore20180124 ?? false,
      isDelayedOver3YrAfterStart: zone?.isDelayedOver3YrAfterStart ?? false,
      hasCutoffLitigation: zone?.hasCutoffLitigation ?? false,
      cutoffTriggerType: zone?.cutoffTriggerType ?? null,
      baseDateCompareTarget: zone?.baseDateCompareTarget ?? null,
      hasConstructionStartException: zone?.hasConstructionStartException ?? false,
      exceptionClauseText: zone?.exceptionClauseText ?? null,
      toheojeAreaThresholdM2: zone?.toheojeAreaThresholdM2 ?? null,
      zoneVerifiedStatus: zone?.verifiedStatus ?? null,
      zoneSubType: zone?.subType ?? null,
      isOfficiallyListedZone: zone !== null,

      permitDate: building?.permitDate ?? null,
      constructionStartDate: building?.constructionStartDate ?? null,
      approvalDate: building?.approvalDate ?? null,
      preservationRegDate: registry.preservationRegDate,
      exclusiveAreaM2: resolvedExclusiveAreaM2,
      landShareM2: resolvedLandShareM2,
      landCategory: isRoadLandCategory(parcel.landCategory)
        ? parcel.landCategory
        : registry.landCategory || parcel.landCategory || '대',
      exclusiveUsage: resolvedExclusiveUsage,
      isTopFloor: building?.isTopFloor ?? false,
      hasViolationFlag: resolvedViolationFlag,

      hasMultiToVillaConversion:
        registry.hasMultiToVillaConversion || Boolean(manualLedger?.hasConversionNote),
      conversionDate: registry.conversionDate,
      landSplitDates: sortedSplitDates,
      lotOriginalSplitDate: sortedSplitDates[0] ?? null,
      isUnlicensedBuilding: false,
      isRegisteredIn1989Ledger: false,
      buildingLedgerUnavailable: !hasBuildingLedger && !input.useSampleDemoRegistry,
      landBuildingOwnerMismatch: resolvedOwnerMismatch,

      ownerCount: registry.ownerCount,
      isSpouseJointOnly: registry.isSpouseJointOnly,
      currentOwnerAcquiredDate: registry.currentOwnerAcquiredDate,
      activeEncumbrances: registry.activeEncumbrances,
      pastLeaseOrderCount: registry.pastLeaseOrderCount,
      shareTransferEvents: registry.shareTransferEvents,

      sellerMultiPropertyConfirmed: input.sellerMultiPropertyConfirmed,
      buyerReWinningWithin5Yr: input.buyerReWinningWithin5Yr,
      isResidentialPurchase: input.isResidentialPurchase,
      sellerHoldYears: input.sellerHoldYears ?? null,
      sellerResideYears: input.sellerResideYears ?? null,
      priorOwnerAppliedForUnit: input.priorOwnerAppliedForUnit,

      // P0-3 법원×구청 교차 검증 및 P0-4 Idempotency 메타
      registryBuildingPurpose: input.registryPurposeHint ?? null,
      ledgerBuildingPurpose: resolvedLedgerPurpose,
      registryExclusiveAreaM2: registry.exclusiveAreaM2 ?? null,
      ledgerExclusiveAreaM2: resolvedLedgerAreaM2,
      ledgerSource: input.buildingLedgerSource,
      pdfSha256: input.pdfSha256 ?? null,
    };

    const ruleOutput = evaluateAllRules(normalizedInput);
    const sanitizedRuleResults = sanitizeDeep(ruleOutput.results);

    // 4. Stage 3: 방어 키트 생성 + Hard Legal Disclaimer Filter
    const defenseKit = await generateDefenseKit({
      fullAddress: parcel.fullAddress,
      unitName: resolvedUnitName ?? '',
      guName: parcel.guName,
      dongName: parcel.dongName,
      zoneName: zone?.zoneName ?? null,
      rightsCutoffDate: zone?.rightsCutoffDate ?? null,
      ruleOutput,
    });

    // 5. audit_reports 영구 저장 (기본 잠금 is_unlocked = false)
    const saved = await saveAuditReport({
      user_id: null,
      guest_session_hash: guestSession.sessionHash,
      pnu: parcel.pnu,
      full_address: parcel.fullAddress,
      unit_name: resolvedUnitName,
      zone_id: zone?.zoneId ?? null,
      rule_engine_version: ruleOutput.engineVersion,
      law_snapshot_date: lawSnapshotDate,
      normalized_input: normalizedInput,
      zone_snapshot_json: {
        zoneName: zone?.zoneName ?? '공식 정비구역 미지정 (서울 일반 지역)',
        guName: parcel.guName,
        dongName: parcel.dongName,
        projectLaw: zone?.projectLaw ?? null,
        currentStage: zone?.currentStage ?? null,
        rightsCutoffDate: zone?.rightsCutoffDate ?? null,
        isToheoje: zone?.isToheoje ?? false,
        toheojeScope: zone?.toheojeScope ?? 'NONE',
        toheojeUntil: zone?.toheojeUntil ?? null,
        estTotalUnits: zone?.estTotalUnits ?? null,
        estOwnersCount: zone?.estOwnersCount ?? null,
        sourceNoticeNo: zone?.sourceNoticeNo ?? null,
      },
      rule_results_json: sanitizedRuleResults,
      defense_kit_json: defenseKit,
      overall_grade: ruleOutput.overallGrade,
      red_count: ruleOutput.counts.red,
      orange_count: ruleOutput.counts.orange,
      yellow_count: ruleOutput.counts.yellow,
      pass_count: ruleOutput.counts.pass,
      is_unlocked: false,
      unlocked_at: null,
    });

    const response = NextResponse.json({
      requiresUserConfirmation: false,
      reportId: saved.report_id,
      overallGrade: saved.overall_grade,
      counts: ruleOutput.counts,
    });

    if (guestSession.isNew) {
      const isHttps =
        req.url.startsWith('https://') ||
        req.headers.get('x-forwarded-proto') === 'https';
      response.cookies.set(GUEST_SESSION_COOKIE, guestSession.rawToken, {
        httpOnly: true,
        secure: isHttps,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (err) {
    // Zero-PII 준수: 요청 본문 이미지나 토큰을 절대 로그로 남기지 않음
    const safeMessage =
      err instanceof Error ? err.message : '정밀 검사 처리 중 오류가 발생했습니다.';
    return NextResponse.json(
      {
        error: 'INSPECT_INTERNAL_ERROR',
        message: safeMessage,
      },
      { status: 500 }
    );
  }
}
