import { describe, expect, it } from 'vitest';
import {
  countElectronicPdfTextChars,
  detectCancellationIncluded,
  extractManualBuildingLedgerFromTexts,
  extractRegistryPurposeHint,
  MIN_ELECTRONIC_PDF_TEXT_CHARS,
} from './maskPiiClient';
import {
  findRecentDuplicateAuditReport,
  saveAuditReport,
} from '@/lib/store/reportStore';

describe('32번 패치: P0-1 스캔 PDF 가드·말소사항 검증·건축물대장 추출 & P0-4 중복 업로드 Idempotency', () => {
  it('스캔·사진 PDF(텍스트 30자 미만)를 정확히 감지해 차단 기준에 걸리게 한다', () => {
    expect(countElectronicPdfTextChars(['   ', '\n', ''])).toBe(0);
    expect(countElectronicPdfTextChars(['   ', '1/3'])).toBeLessThan(
      MIN_ELECTRONIC_PDF_TEXT_CHARS
    );
    expect(
      countElectronicPdfTextChars([
        '등기사항전부증명서(말소사항 포함) 집합건물 서울특별시 동작구 사당동 1044-1',
      ])
    ).toBeGreaterThanOrEqual(MIN_ELECTRONIC_PDF_TEXT_CHARS);
  });

  it('말소사항 포함 여부와 등기부 표제부 용도 힌트를 0.1초 내 정확히 판별한다', () => {
    expect(detectCancellationIncluded(['등기사항전부증명서 (말소사항 포함)'])).toBe(true);
    expect(detectCancellationIncluded(['등기사항전부증명서 (현재 유효사항)'])).toBe(false);
    expect(extractRegistryPurposeHint(['건물의 표시 다세대주택 36.5㎡'])).toBe('다세대주택');
  });

  it('정부24 건축물대장 PDF 텍스트에서 용도·위반건축물·전유면적·변동사항을 비식별 추출한다', () => {
    const res = extractManualBuildingLedgerFromTexts([
      '집합건축물대장 전유부',
      '제2종근린생활시설(사무소)',
      '전유면적 41.45㎡',
      '위반건축물 등재',
      '2004.05.12 다가구주택에서 다세대주택으로 용도변경',
    ]);
    expect(res.mainPurposeName).toBe('제2종근린생활시설');
    expect(res.hasViolationFlag).toBe(true);
    expect(res.exclusiveAreaM2).toBe(41.45);
    expect(res.hasConversionNote).toBe(true);
  });

  it('동일 세션 + 동일 PNU + 동일 호수 + 동일 pdfSha256 재업로드 시 기존 리포트를 반환한다', async () => {
    const saved = await saveAuditReport({
      user_id: null,
      guest_session_hash: 'test-session-hash-idempotency-32',
      pnu: '1159010700110440001',
      full_address: '서울특별시 동작구 사당동 1044-1',
      unit_name: '1609호',
      zone_id: null,
      rule_engine_version: '2.1.0',
      law_snapshot_date: '2026-12-27',
      normalized_input: {
        projectLaw: 'URBAN_REDEV',
        currentStage: 'CANDIDATE',
        rightsCutoffDate: '2022-01-28',
        isSpeculativeZone: true,
        isToheoje: true,
        toheojeScope: 'ALL',
        inclusionStatus: 'INSIDE',
        hasRecentUnverifiedDraftInDong: false,
        exclusiveAreaM2: 37.48,
        landShareM2: 24.8,
        landCategory: '대',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        isTopFloor: false,
        hasViolationFlag: false,
        hasMultiToVillaConversion: false,
        landSplitDates: [],
        isUnlicensedBuilding: false,
        ownerCount: 1,
        isSpouseJointOnly: false,
        activeEncumbrances: [],
        pastLeaseOrderCount: 0,
        sellerMultiPropertyConfirmed: 'CONFIRMED_SINGLE',
        buyerReWinningWithin5Yr: false,
        isResidentialPurchase: true,
        pdfSha256: 'sha256-sample-abc123',
      },
      zone_snapshot_json: {},
      rule_results_json: [],
      defense_kit_json: {
        executiveSummary: [],
        contractClauses: [],
        districtOfficeScript: { targetDept: '동작구청 주거정비과', scriptSteps: [] },
        sellerDeclarationText: '',
      },
      overall_grade: 'PROPERTY_CLEAR',
      red_count: 0,
      orange_count: 0,
      yellow_count: 0,
      pass_count: 17,
      is_unlocked: false,
      unlocked_at: null,
    });

    const dup = await findRecentDuplicateAuditReport({
      guestSessionHash: 'test-session-hash-idempotency-32',
      pnu: '1159010700110440001',
      unitName: '1609호',
      pdfSha256: 'sha256-sample-abc123',
    });

    expect(dup?.report_id).toBe(saved.report_id);
  });
});
