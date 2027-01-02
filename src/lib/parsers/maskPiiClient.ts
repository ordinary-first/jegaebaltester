export interface MaskedPdfPage {
  pageNumber: number;
  dataUrl: string; // image/webp Data URL
  maskedCount: number;
}

export interface ManualBuildingLedgerExtract {
  mainPurposeName: string | null;
  hasViolationFlag: boolean;
  exclusiveAreaM2: number | null;
  hasConversionNote: boolean;
  conversionNoteSnippet: string | null;
}

export interface LocalPdfMaskResult {
  pages: MaskedPdfPage[];
  nonPiiAuditTokens: string[];
  totalPagesInPdf: number;
  processedPages: number;
  truncated: boolean;
  totalMaskedPiiCount: number;
  totalTextChars: number;
  isCancellationIncluded: boolean;
  pdfSha256: string;
  // 일반건축물(토지+건물) 소유자 일치 여부를 실명 전송 없이 로컬 해시로 비교하기 위한 단방향 해시
  ownerNamesSha256: string | null;
  // 등기부 표제부 텍스트에서 비식별 추출한 용도 힌트 (예: 다세대주택, 근린생활시설)
  registryPurposeHint: string | null;
  // 정부24 건축물대장 PDF 업로드 시 비식별 추출 메타
  manualLedgerExtract: ManualBuildingLedgerExtract | null;
}

export const MAX_PDF_PAGES = 15;
export const MIN_ELECTRONIC_PDF_TEXT_CHARS = 30;
export const SCAN_PDF_BLOCKED_CODE = 'SCAN_PDF_BLOCKED';

// 주민등록번호 패턴 3종 (스펙 04번 1절)
const RRN_PATTERNS: RegExp[] = [
  /\d{6}-[1-4]\d{6}/,
  /\d{6}-[1-4]\*{6}/,
  /\d{6}-\*{7}/,
];

const OWNER_KEYWORDS = new Set(['소유자', '공유자', '소유권자']);
const PII_PREFIX_KEYWORDS = new Set([
  '소유자',
  '공유자',
  '소유권자',
  '채무자',
  '위탁자',
  '수익자',
  '임차권자',
  '가압류권자',
  '압류권자',
]);
const KOREAN_NAME_RE = /^[가-힣]{2,4}$/;
const SHARE_FRACTION_RE = /^(?:지분\s*)?\d+(?:\.\d+)?\s*분의\s*\d+(?:\.\d+)?$/;
const INLINE_PREFIX_NAME_RE =
  /(?:소유자|공유자|소유권자|채무자|위탁자|수익자|임차권자|가압류권자|압류권자)\s+([가-힣]{2,4})/;
const INLINE_SHARE_NAME_RE =
  /(?:지분\s*)?\d+(?:\.\d+)?\s*분의\s*\d+(?:\.\d+)?\s+([가-힣]{2,4})/;
const POSSESSIVE_NAME_RE = /(?:^|\s)([가-힣]{2,4})의\s*(?:주소|성명|등기명의인)/;

const NON_NAME_STOPWORDS = new Set([
  '소유자',
  '공유자',
  '소유권자',
  '채무자',
  '위탁자',
  '수익자',
  '수탁자',
  '임차인',
  '임대인',
  '매도인',
  '매수인',
  '소유권',
  '이전',
  '매매',
  '상속',
  '증여',
  '신탁',
  '압류',
  '가압류',
  '가처분',
  '근저당',
  '지분',
  '단독',
  '주소',
  '토지',
  '건물',
  '대지권',
  '전유부분',
  '신탁재산',
  '서울',
  '광역시',
  '특별시',
  '대한민국',
  '주식회사',
]);

// 비식별 감사 토큰 추출 정규식 (날짜, 면적, 분수/비율, 권리 키워드만 추출)
const AUDIT_TOKEN_PATTERNS: RegExp[] = [
  /\d{4}년\s*\d{1,2}월\s*\d{1,2}일/g,
  /\d{4}[-./]\d{1,2}[-./]\d{1,2}/g,
  /\d+(?:\.\d+)?\s*(?:㎡|m2|제곱미터)/gi,
  /\d+(?:\.\d+)?\s*분의\s*\d+(?:\.\d+)?/g,
  /\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?/g,
  /(?:근저당권|가처분|가압류|압류|경매개시결정|임의경매|강제경매|신탁|임차권등기명령|대지권|분할|분필|구분건물|다가구|다세대|말소|근린생활시설|위반건축물)/g,
];

/**
 * 등기부등본 PDF 각 페이지 텍스트에서 '-- 이 하 여 백 --' 종료 표식을 감지해
 * 뒤에 붙은 신탁원부 스캔본·간지·변경내역표 페이지를 자동 제외한 본문 페이지 한도를 반환한다.
 */
export function detectCoreRegistryPageLimit(
  pageTexts: string[][],
  maxPages: number = MAX_PDF_PAGES
): { targetPages: number; trimmedAfterEndMarker: boolean } {
  const capped = Math.min(pageTexts.length, maxPages);
  for (let i = 0; i < capped; i += 1) {
    const compact = (pageTexts[i] ?? []).join('').replace(/\s+/g, '');
    if (compact.includes('이하여백')) {
      return {
        targetPages: i + 1,
        trimmedAfterEndMarker: i + 1 < pageTexts.length,
      };
    }
  }
  return { targetPages: capped, trimmedAfterEndMarker: false };
}

/**
 * 주어진 텍스트 토큰이 주민등록번호이거나 소유자/공유자/채무자 성명 토큰인지 판별한다.
 */
export function isPiiTextItem(text: string, prevText?: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;

  for (const re of RRN_PATTERNS) {
    if (re.test(trimmed)) return true;
  }

  // "소유자 홍길동", "채무자 이병일" 같이 접두 키워드와 성명이 한 토큰에 붙어있는 경우
  const inlinePrefix = trimmed.match(INLINE_PREFIX_NAME_RE);
  if (inlinePrefix?.[1] && !NON_NAME_STOPWORDS.has(inlinePrefix[1])) {
    return true;
  }

  // "지분 2분의 1 홍길동" 같이 지분 비율과 성명이 한 토큰에 붙어있는 경우
  const inlineShare = trimmed.match(INLINE_SHARE_NAME_RE);
  if (inlineShare?.[1] && !NON_NAME_STOPWORDS.has(inlineShare[1])) {
    return true;
  }

  // "홍길동의 주소 서울특별시..." 등 등기명의인표시변경 행의 성명 포함 토큰
  const possessive = trimmed.match(POSSESSIVE_NAME_RE);
  if (possessive?.[1] && !NON_NAME_STOPWORDS.has(possessive[1])) {
    return true;
  }

  // 직전 토큰이 소유자/공유자/채무자 또는 '지분 2분의 1'이고 현재 토큰이 2~4자 한글 이름인 경우
  const prevTrimmed = (prevText ?? '').trim();
  if (
    (PII_PREFIX_KEYWORDS.has(prevTrimmed) || SHARE_FRACTION_RE.test(prevTrimmed)) &&
    KOREAN_NAME_RE.test(trimmed) &&
    !NON_NAME_STOPWORDS.has(trimmed)
  ) {
    return true;
  }

  return false;
}

/**
 * PDF 텍스트 스트림에서 개인정보(성명·주민번호)를 완전히 배제하고
 * Sanity Check용 숫자·날짜·면적·권리 키워드만 추출한다.
 */
export function extractNonPiiAuditTokens(rawTexts: string[]): string[] {
  const tokens = new Set<string>();

  for (const raw of rawTexts) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    // 주민번호가 섞인 문자열은 사전에 제거
    const stripped = trimmed
      .replace(/\d{6}-[1-4]\d{6}/g, '')
      .replace(/\d{6}-[1-4]\*{6}/g, '')
      .replace(/\d{6}-\*{7}/g, '');

    for (const pattern of AUDIT_TOKEN_PATTERNS) {
      const matches = stripped.match(pattern);
      if (matches) {
        for (const m of matches) {
          tokens.add(m.replace(/\s+/g, ' ').trim());
        }
      }
    }
  }

  return Array.from(tokens);
}

/**
 * PDF 원문 텍스트 배열의 공백 제거 총 길이를 계산해 스캔·사진 PDF 여부를 판별한다.
 */
export function countElectronicPdfTextChars(rawTexts: string[]): number {
  let total = 0;
  for (const t of rawTexts) {
    total += t.replace(/\s+/g, '').length;
  }
  return total;
}

/**
 * 등기부 텍스트에서 '말소사항 포함' 열람본 여부를 0.1초 내 판별한다.
 */
export function detectCancellationIncluded(rawTexts: string[]): boolean {
  const joined = rawTexts.join(' ');
  return joined.includes('말소사항');
}

/**
 * 등기부 텍스트에서 표제부 건물 용도 키워드를 비식별 추출한다.
 */
export function extractRegistryPurposeHint(rawTexts: string[]): string | null {
  const joined = rawTexts.join(' ');
  const candidates = [
    '다세대주택',
    '연립주택',
    '도시형생활주택',
    '공동주택',
    '다가구주택',
    '단독주택',
    '제1종근린생활시설',
    '제2종근린생활시설',
    '근린생활시설',
    '오피스텔',
    '업무시설',
    '사무소',
    '주택',
  ];
  for (const kw of candidates) {
    if (joined.includes(kw)) return kw;
  }
  return null;
}

/**
 * 정부24 건축물대장 PDF 텍스트에서 용도·위반건축물·전유면적·변동사항을 비식별 추출한다.
 */
export function extractManualBuildingLedgerFromTexts(
  rawTexts: string[]
): ManualBuildingLedgerExtract {
  const joined = rawTexts.join(' ').replace(/\s+/g, ' ');

  const purposeKeywords = [
    '제1종근린생활시설',
    '제2종근린생활시설',
    '근린생활시설',
    '일반음식점',
    '소매점',
    '사무소',
    '업무시설',
    '오피스텔',
    '다세대주택',
    '연립주택',
    '도시형생활주택',
    '공동주택',
    '다가구주택',
    '단독주택',
  ];
  let mainPurposeName: string | null = null;
  for (const kw of purposeKeywords) {
    if (joined.includes(kw)) {
      mainPurposeName = kw;
      break;
    }
  }

  const hasViolationWord = joined.includes('위반건축물');
  const hasExplicitNoViolation =
    /위반건축물\s*(?:없음|해당\s*없음|미해당|N)/i.test(joined);
  const hasViolationFlag = hasViolationWord && !hasExplicitNoViolation;

  let exclusiveAreaM2: number | null = null;
  const areaMatch =
    joined.match(/전유(?:면적|부분)[^\d]{0,18}(\d+(?:\.\d+)?)\s*(?:㎡|m2|제곱미터)?/i) ??
    joined.match(/(\d{2,3}\.\d{1,2})\s*(?:㎡|m2|제곱미터)/i);
  if (areaMatch?.[1]) {
    const val = Number(areaMatch[1]);
    if (!Number.isNaN(val) && val > 5 && val < 1000) {
      exclusiveAreaM2 = Number(val.toFixed(2));
    }
  }

  // 단순 증축·대수선으로 인한 R02 오탐 차단: 실제 단독/다가구 → 다세대(집합건물) 전환 문구만 매칭
  const conversionMatch = joined.match(
    /(?:(?:단독|다가구)[^\n.]{0,20}(?:다세대|공동주택)[^\n.]{0,10}(?:전환|변경)|집합건물(?:로)?\s*전환|구분건물\s*전환)/
  );

  return {
    mainPurposeName,
    hasViolationFlag,
    exclusiveAreaM2,
    hasConversionNote: Boolean(conversionMatch),
    conversionNoteSnippet: conversionMatch ? conversionMatch[0] : null,
  };
}

/**
 * 브라우저 메모리 내에서만 소유자 성명 토큰들을 추출해 SHA-256 단방향 해시로 변환한다.
 * 실명은 절대 함수 밖으로 노출되거나 서버로 전송되지 않는다.
 * 공동명의(2인 이상) 기재 순서 차이에 따른 R15 오탐을 막기 위해 중복 제거 후 정렬 집합으로 비교한다.
 */
function extractNormalizedOwnerNamesForLocalHash(rawTexts: string[]): string[] {
  const names: string[] = [];
  let prev = '';

  for (const raw of rawTexts) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const inline = trimmed.match(/(?:소유자|공유자|소유권자)\s+([가-힣]{2,4})/);
    if (inline?.[1] && !NON_NAME_STOPWORDS.has(inline[1])) {
      names.push(inline[1]);
    } else if (
      OWNER_KEYWORDS.has(prev) &&
      KOREAN_NAME_RE.test(trimmed) &&
      !NON_NAME_STOPWORDS.has(trimmed)
    ) {
      names.push(trimmed);
    }

    prev = trimmed;
  }

  if (names.length === 0) return [];
  // 공동명의 포함 소유자 집합 전체를 중복 제거·가나다 정렬해 기재 순서 차이 오탐 방지
  return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b, 'ko'));
}

async function sha256Hex(data: BufferSource): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

/**
 * 브라우저 메모리 내에서 PDF를 Canvas(scale=2.0, 약 150~200 DPI)로 렌더링하고
 * 주민등록번호와 소유자 성명을 검정 박스로 로컬 마스킹한 WebP 이미지 배열을 반환한다.
 * - 스캔·사진 PDF(텍스트 레이어 < 30자)는 Canvas 이미지를 반환하기 전에 즉시 SCAN_PDF_BLOCKED로 차단한다.
 * - 원본 PDF 바이트는 서버로 절대 전송하지 않는다.
 */
export async function maskPdfLocallyInBrowser(
  file: File,
  onProgress?: (current: number, total: number) => void,
  options?: { documentKind?: 'REGISTRY' | 'BUILDING_LEDGER' }
): Promise<LocalPdfMaskResult> {
  if (typeof window === 'undefined') {
    throw new Error('로컬 PDF 마스킹은 브라우저 환경에서만 실행할 수 있습니다.');
  }

  const pdfjs = await import('pdfjs-dist');
  // CDN 워커 설정 (Next.js 클라이언트 번들 안정성 확보)
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  }

  const arrayBuffer = await file.arrayBuffer();
  const pdfSha256 = await sha256Hex(arrayBuffer);
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer.slice(0) });
  const pdf = await loadingTask.promise;

  const totalPagesInPdf = pdf.numPages;
  const maxScanPages = Math.min(totalPagesInPdf, MAX_PDF_PAGES);

  // [P0-1 보안 가드] 1차 텍스트 레이어 전수 검증: 스캔·사진 PDF(총 글자 < 30자)는 렌더링·전송 전 즉시 차단
  const rawPageContents: Array<{
    pageNum: number;
    items: Array<Record<string, unknown>>;
    texts: string[];
  }> = [];

  for (let pageNum = 1; pageNum <= maxScanPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const typedItems = textContent.items as Array<Record<string, unknown>>;
    const texts: string[] = [];

    for (const item of typedItems) {
      if ('str' in item && typeof item.str === 'string') {
        texts.push(item.str);
      }
    }
    rawPageContents.push({ pageNum, items: typedItems, texts });
  }

  // 등기부등본 본문 종료 표식('-- 이 하 여 백 --') 감지 시 뒤에 붙은 신탁원부 스캔본·간지 자동 절삭
  const trimDecision =
    options?.documentKind === 'BUILDING_LEDGER'
      ? { targetPages: maxScanPages, trimmedAfterEndMarker: false }
      : detectCoreRegistryPageLimit(
          rawPageContents.map((p) => p.texts),
          MAX_PDF_PAGES
        );

  const targetPages = trimDecision.targetPages;
  const pageTextContents = rawPageContents.slice(0, targetPages);
  const allRawTexts = pageTextContents.flatMap((p) => p.texts);

  const totalTextChars = countElectronicPdfTextChars(allRawTexts);
  if (totalTextChars < MIN_ELECTRONIC_PDF_TEXT_CHARS) {
    throw new Error(SCAN_PDF_BLOCKED_CODE);
  }

  const isCancellationIncluded = detectCancellationIncluded(allRawTexts);
  const registryPurposeHint = extractRegistryPurposeHint(allRawTexts);
  const manualLedgerExtract =
    options?.documentKind === 'BUILDING_LEDGER'
      ? extractManualBuildingLedgerFromTexts(allRawTexts)
      : null;

  const ownerNames = extractNormalizedOwnerNamesForLocalHash(allRawTexts);
  const ownerNamesSha256 =
    ownerNames.length > 0
      ? await sha256Hex(new TextEncoder().encode(ownerNames.join('|')))
      : null;

  const pages: MaskedPdfPage[] = [];
  let totalMaskedPiiCount = 0;

  for (const { pageNum, items } of pageTextContents) {
    onProgress?.(pageNum, targetPages);
    const page = await pdf.getPage(pageNum);
    const scale = 2.0;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('브라우저 Canvas 2D 컨텍스트를 초기화할 수 없습니다.');
    }

    await page.render({ canvasContext: ctx, viewport }).promise;

    let pageMaskedCount = 0;
    let prevStr = '';

    for (const item of items) {
      if (!('str' in item) || typeof item.str !== 'string') continue;
      const text = item.str;

      if (isPiiTextItem(text, prevStr)) {
        const transform = item.transform as number[];
        const tx = pdfjs.Util.transform(viewport.transform, transform);
        const x = tx[4] ?? 0;
        const y = tx[5] ?? 0;
        const fontHeight = Math.hypot(tx[2] ?? 0, tx[3] ?? 0) || 14 * scale;
        const rawWidth = typeof item.width === 'number' ? item.width : 60;
        const width = Math.max((rawWidth || 60) * scale, fontHeight * 2.5);
        const pad = 4;

        ctx.fillStyle = '#000000';
        ctx.fillRect(x - pad, y - fontHeight - pad, width + pad * 2, fontHeight + pad * 2);
        pageMaskedCount += 1;
      }

      if (text.trim()) {
        prevStr = text;
      }
    }

    totalMaskedPiiCount += pageMaskedCount;
    const dataUrl = canvas.toDataURL('image/webp', 0.85);
    pages.push({
      pageNumber: pageNum,
      dataUrl,
      maskedCount: pageMaskedCount,
    });
  }

  return {
    pages,
    nonPiiAuditTokens: extractNonPiiAuditTokens(allRawTexts),
    totalPagesInPdf,
    processedPages: targetPages,
    truncated: !trimDecision.trimmedAfterEndMarker && totalPagesInPdf > MAX_PDF_PAGES,
    totalMaskedPiiCount,
    totalTextChars,
    isCancellationIncluded,
    pdfSha256,
    ownerNamesSha256,
    registryPurposeHint,
    manualLedgerExtract,
  };
}
