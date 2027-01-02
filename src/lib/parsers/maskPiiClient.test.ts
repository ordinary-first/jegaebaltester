import { describe, expect, it } from 'vitest';
import {
  countElectronicPdfTextChars,
  detectCancellationIncluded,
  detectCoreRegistryPageLimit,
  extractManualBuildingLedgerFromTexts,
  extractRegistryPurposeHint,
  isPiiTextItem,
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

  it('실전 등기부 PII 누락 3패턴(공유자 지분 직후·등기명의인표시변경·채무자)을 마스킹하고 비개인정보는 오탐하지 않는다', () => {
    // 1) 갑구 1번 공유자 지분 직후 성명
    expect(isPiiTextItem('홍길동', '지분 2분의 1')).toBe(true);
    expect(isPiiTextItem('지분 2분의 1 홍길동')).toBe(true);
    // 2) 갑구 등기명의인표시변경 행의 "홍길동의 주소 ..."
    expect(isPiiTextItem('홍길동의 주소 서울특별시 금천구 독산동')).toBe(true);
    // 3) 을구 채무자 성명
    expect(isPiiTextItem('채무자 김철수')).toBe(true);
    expect(isPiiTextItem('김철수', '채무자')).toBe(true);
    // 비개인정보 일반 법률·주소 키워드는 마스킹 오탐 금지
    expect(isPiiTextItem('소유자의 주소 변경')).toBe(false);
    expect(isPiiTextItem('대지권의 표시')).toBe(false);
    expect(isPiiTextItem('다세대주택', '철근콘크리트조')).toBe(false);
  });

  it('-- 이 하 여 백 -- 감지 시 뒤의 신탁원부 스캔본 페이지를 자동 절삭한다', () => {
    const pages = [
      ['표제부 1동의 건물의 표시'],
      ['갑구 소유권에 관한 사항'],
      ['을구 소유권 이외의 권리'],
      ['4 3번근저당권설정등기말소', '-- 이 하 여 백 --'],
      ['신탁원부 제2016-3804호 변경내역표'],
      ['간지'],
      ['7/22'],
    ];
    const trimmed = detectCoreRegistryPageLimit(pages, 15);
    expect(trimmed).toEqual({ targetPages: 4, trimmedAfterEndMarker: true });

    const noMarker = detectCoreRegistryPageLimit(
      [['p1'], ['p2'], ['p3'], ['p4'], ['p5']],
      15
    );
    expect(noMarker).toEqual({ targetPages: 5, trimmedAfterEndMarker: false });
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
