export interface MaskedPdfPage {
  pageNumber: number;
  dataUrl: string; // image/webp Data URL
  maskedCount: number;
}

export interface LocalPdfMaskResult {
  pages: MaskedPdfPage[];
  nonPiiAuditTokens: string[];
  totalPagesInPdf: number;
  processedPages: number;
  truncated: boolean;
  totalMaskedPiiCount: number;
}

export const MAX_PDF_PAGES = 15;

// 주민등록번호 패턴 3종 (스펙 04번 1절)
const RRN_PATTERNS: RegExp[] = [
  /\d{6}-[1-4]\d{6}/,
  /\d{6}-[1-4]\*{6}/,
  /\d{6}-\*{7}/,
];

const OWNER_KEYWORDS = new Set(['소유자', '공유자', '소유권자']);
const KOREAN_NAME_RE = /^[가-힣]{2,4}$/;
const NON_NAME_STOPWORDS = new Set([
  '소유자',
  '공유자',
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
 * 주어진 텍스트 토큰이 주민등록번호이거나 소유자/공유자 직후 성명 토큰인지 판별한다.
 */
export function isPiiTextItem(text: string, prevText?: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;

  for (const re of RRN_PATTERNS) {
    if (re.test(trimmed)) return true;
  }

  // "소유자 홍길동" 같이 한 토큰에 붙어있는 경우
  if (/(?:소유자|공유자)\s+[가-힣]{2,4}/.test(trimmed)) {
    return true;
  }

  // 직전 토큰이 '소유자' 또는 '공유자'이고 현재 토큰이 2~4자 한글 이름인 경우
  const prevTrimmed = (prevText ?? '').trim();
  if (
    OWNER_KEYWORDS.has(prevTrimmed) &&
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
 * 브라우저 메모리 내에서 PDF를 Canvas(scale=2.0, 약 150~200 DPI)로 렌더링하고
 * 주민등록번호와 소유자 성명을 검정 박스로 로컬 마스킹한 WebP 이미지 배열을 반환한다.
 * 원본 PDF 바이트는 서버로 절대 전송하지 않는다.
 */
export async function maskPdfLocallyInBrowser(
  file: File,
  onProgress?: (current: number, total: number) => void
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
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const totalPagesInPdf = pdf.numPages;
  const targetPages = Math.min(totalPagesInPdf, MAX_PDF_PAGES);
  const pages: MaskedPdfPage[] = [];
  const allRawTexts: string[] = [];
  let totalMaskedPiiCount = 0;

  for (let pageNum = 1; pageNum <= targetPages; pageNum += 1) {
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

    const textContent = await page.getTextContent();
    let pageMaskedCount = 0;
    let prevStr = '';

    for (const item of textContent.items) {
      if (!('str' in item) || typeof item.str !== 'string') continue;
      const text = item.str;
      allRawTexts.push(text);

      if (isPiiTextItem(text, prevStr)) {
        const tx = pdfjs.Util.transform(viewport.transform, item.transform);
        const x = tx[4] ?? 0;
        const y = tx[5] ?? 0;
        const fontHeight = Math.hypot(tx[2] ?? 0, tx[3] ?? 0) || 14 * scale;
        const width = Math.max((item.width || 60) * scale, fontHeight * 2.5);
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
    truncated: totalPagesInPdf > MAX_PDF_PAGES,
    totalMaskedPiiCount,
  };
}
