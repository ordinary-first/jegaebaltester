import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

export const ActiveEncumbranceSchema = z.object({
  type: z.enum([
    'MORTGAGE',
    'SEIZURE',
    'PROVISIONAL_SEIZURE',
    'PROVISIONAL_DISPOSITION',
    'AUCTION',
    'TRUST',
    'LEASE_ORDER',
    'OTHER',
  ]),
  label: z.string(),
  registeredDate: z.string().nullable().optional(),
  amountKrw: z.number().nullable().optional(),
});

export const ConversionEventSchema = z.object({
  date: z.string().nullable(),
  rawText: z.string(),
});

export const ShareTransferEventSchema = z.object({
  date: z.string().nullable(),
  rawText: z.string(),
});

export const RegistryVisionExtractSchema = z.object({
  landCategory: z.string().nullable().default('대'),
  totalLandAreaM2: z.number().nullable().default(null),
  landShareNumerator: z.number().nullable().default(null),
  landShareDenominator: z.number().nullable().default(null),
  landShareM2: z.number().nullable().default(null),
  exclusiveAreaM2: z.number().nullable().default(null),
  ownerCount: z.number().int().min(1).default(1),
  isSpouseJointOnly: z.boolean().default(false),
  currentOwnerAcquiredDate: z.string().nullable().default(null),
  preservationRegDate: z.string().nullable().default(null),
  acquisitionCause: z
    .enum(['SALE', 'INHERITANCE', 'GIFT', 'TRUST', 'PARTITION', 'OTHER'])
    .nullable()
    .default(null),
  activeEncumbrances: z.array(ActiveEncumbranceSchema).default([]),
  pastLeaseOrderCount: z.number().int().min(0).default(0),
  landSplitDates: z.array(z.string()).default([]),
  conversionEvents: z.array(ConversionEventSchema).default([]),
  hasMultiToVillaConversion: z.boolean().default(false),
  conversionDate: z.string().nullable().default(null),
  landBuildingOwnerMismatch: z.boolean().default(false),
  shareTransferEvents: z.array(ShareTransferEventSchema).default([]),
});

export type RegistryVisionExtract = z.infer<typeof RegistryVisionExtractSchema>;

export const REGISTRY_VISION_SYSTEM_PROMPT = `당신은 대한민국 부동산 등기부등본(집합건물·토지·건물) 초정밀 Vision 추출기다.
입력으로 제공되는 마스킹된 등기부등본 이미지 배열을 분석해, 반드시 지정된 JSON 형식만 반환하라.

[절대 준수 규칙]
1. 취소선(말소선 — 붉은색 또는 검은색 가로선이 텍스트를 관통하는 항목)이 그어진 소유권, 근저당권, 압류, 가압류, 가처분, 신탁은 'activeEncumbrances' 및 현재 소유자 정보에 절대 포함하지 마라.
2. 예외: '임차권등기명령'은 취소선이 그어져 말소되었더라도 과거 전세보증금 미반환 이력이므로 반드시 'pastLeaseOrderCount'에 카운트하고, 말소되지 않은 현재 유효 건은 'activeEncumbrances'에도 추가하라.
3. 대지권(표제부): '대지권의 목적인 토지의 표시'의 전체 면적(㎡)과 '대지권 비율'(분자/분모)을 정확히 추출하고, 대지지분(landShareM2 = 전체면적 * 분자 / 분모)을 소수점 둘째 자리까지 계산하라.
4. 현 소유자(갑구 최하단 취소선 없는 행): 소유자 수(ownerCount), 접수일자(currentOwnerAcquiredDate, YYYY-MM-DD), 등기원인(SALE/INHERITANCE/GIFT/TRUST/PARTITION/OTHER)을 추출하라. [필수] currentOwnerAcquiredDate는 반드시 갑구 표의 3번째 열 '접수' 날짜(예: 2022년6월15일 -> 2022-06-15)를 추출해야 하며, 4번째 열 '등기원인'의 매매계약일(예: 2022년5월16일 매매)을 절대 currentOwnerAcquiredDate로 넣지 마라(접수 열이 비어 있는 극히 예외적인 경우에만 등기원인 날짜 사용).
5. 분할·전환 이력: 표제부나 갑구에 '분할', '분필', '구분건물 전환', '다가구에서 다세대' 등의 문구가 있으면 날짜와 원문을 'landSplitDates' 또는 'conversionEvents'에 빠짐없이 기록하라.
6. 소유권보존등기일(preservationRegDate): 표제부 또는 갑구 1번 '소유권보존' 등기의 3번째 열 '접수' 최초 일자(YYYY-MM-DD)를 반드시 추출하라(권리산정기준일 4시점 검증용).
7. 토지·건물 소유자 분리 여부(landBuildingOwnerMismatch): 토지등기부와 건물등기부의 현 소유자가 다르거나 대지권 미등기·분리처분 가능 규약·기준일 이후 토지/건물 분리 취득 정황이 명확하면 true, 그렇지 않으면 false로 반환하라.
8. 공유자 간 지분 증여·조정 이력(shareTransferEvents): 갑구에 기존 공유자 간 '지분전부이전', '일부이전', '증여', '공유물분할' 등 지분 조정 이력이 있으면 접수일과 원문을 배열로 기록하라.
9. 판독이 흐리거나 확실하지 않은 값은 절대 추측하지 말고 null로 반환하라.

반드시 아래 JSON 키 구조를 정확히 준수해 응답하라:
{
  "landCategory": "대" | "도" | string | null,
  "totalLandAreaM2": number | null,
  "landShareNumerator": number | null,
  "landShareDenominator": number | null,
  "landShareM2": number | null,
  "exclusiveAreaM2": number | null,
  "ownerCount": number,
  "isSpouseJointOnly": boolean,
  "currentOwnerAcquiredDate": "YYYY-MM-DD" | null,
  "preservationRegDate": "YYYY-MM-DD" | null,
  "acquisitionCause": "SALE" | "INHERITANCE" | "GIFT" | "TRUST" | "PARTITION" | "OTHER" | null,
  "activeEncumbrances": [{ "type": "MORTGAGE"|"SEIZURE"|"PROVISIONAL_SEIZURE"|"PROVISIONAL_DISPOSITION"|"AUCTION"|"TRUST"|"LEASE_ORDER"|"OTHER", "label": string, "registeredDate": "YYYY-MM-DD"|null, "amountKrw": number|null }],
  "pastLeaseOrderCount": number,
  "landSplitDates": ["YYYY-MM-DD"],
  "conversionEvents": [{ "date": "YYYY-MM-DD"|null, "rawText": string }],
  "hasMultiToVillaConversion": boolean,
  "conversionDate": "YYYY-MM-DD" | null,
  "landBuildingOwnerMismatch": boolean,
  "shareTransferEvents": [{ "date": "YYYY-MM-DD"|null, "rawText": string }]
}`;

function parseDataUrlToInlinePart(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match?.[1] || !match[2]) return null;
  return { mimeType: match[1], data: match[2] };
}

function extractJsonObject(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced?.[1]?.trim() ?? text.trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('Vision 응답에서 JSON 본문을 찾을 수 없습니다.');
  }
  return JSON.parse(raw.slice(start, end + 1));
}

/**
 * 마스킹된 등기부등본 이미지 배열을 Gemini Vision 모델로 판독한다.
 * 이미지는 Node.js 메모리에서만 전달되며 디스크·스토리지에 저장하지 않는다.
 */
export async function parseMaskedRegistryImages(
  maskedDataUrls: string[],
  retryHint?: string
): Promise<RegistryVisionExtract> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY가 설정되어 있지 않아 Vision 판독을 수행할 수 없습니다.');
  }

  const inlineParts = maskedDataUrls
    .map(parseDataUrlToInlinePart)
    .filter((p): p is { mimeType: string; data: string } => p !== null);

  if (inlineParts.length === 0) {
    throw new Error('유효한 마스킹 이미지가 전달되지 않았습니다.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const userInstruction = retryHint
    ? `위 등기부등본 마스킹 이미지를 다시 정밀 판독해 JSON으로 반환하세요. 특히 다음 필드를 재확인하세요: ${retryHint}`
    : '위 등기부등본 마스킹 이미지를 취소선(말소선)에 유의해 정밀 판독하고 지정된 JSON 스키마로만 반환하세요.';

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: [
      {
        role: 'user',
        parts: [
          ...inlineParts.map((part) => ({
            inlineData: {
              mimeType: part.mimeType,
              data: part.data,
            },
          })),
          { text: userInstruction },
        ],
      },
    ],
    config: {
      systemInstruction: REGISTRY_VISION_SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  });

  const text = response.text ?? '';
  const parsedJson = extractJsonObject(text);
  const validated = RegistryVisionExtractSchema.parse(parsedJson);

  // landShareM2가 누락됐지만 분자/분모/전체면적이 있으면 자동 산출
  if (
    validated.landShareM2 === null &&
    validated.totalLandAreaM2 !== null &&
    validated.landShareNumerator !== null &&
    validated.landShareDenominator &&
    validated.landShareDenominator > 0
  ) {
    validated.landShareM2 = Number(
      (
        (validated.totalLandAreaM2 * validated.landShareNumerator) /
        validated.landShareDenominator
      ).toFixed(2)
    );
  }

  return validated;
}

/**
 * 샘플 체험(PDF 없이 빠른 시뮬레이션)용 현실적 등기부 추출 결과 생성기.
 * 실제 PDF 업로드 시에는 사용되지 않으며, 오직 사용자가 명시적으로 샘플 체험을 선택했을 때만 사용한다.
 */
export function buildDemoRegistryExtract(pnu: string): RegistryVisionExtract {
  if (pnu === '1154510300108690043') {
    // 금천구 시흥동 869-43: 2004년 다가구→다세대 전환 + 과거 말소된 임차권등기명령 1건
    return {
      landCategory: '대',
      totalLandAreaM2: 198.4,
      landShareNumerator: 24.8,
      landShareDenominator: 198.4,
      landShareM2: 24.8,
      exclusiveAreaM2: 44.2,
      ownerCount: 1,
      isSpouseJointOnly: false,
      currentOwnerAcquiredDate: '2019-08-22',
      preservationRegDate: '2004-06-20',
      acquisitionCause: 'SALE',
      activeEncumbrances: [],
      pastLeaseOrderCount: 1,
      landSplitDates: [],
      conversionEvents: [
        { date: '2004-06-15', rawText: '2004년 6월 15일 다가구주택에서 다세대주택으로 구분건물 전환' },
      ],
      hasMultiToVillaConversion: true,
      conversionDate: '2004-06-15',
      landBuildingOwnerMismatch: false,
      shareTransferEvents: [],
    };
  }

  // 기본/신길동 113-5: 깔끔한 등기부 + 대지지분 24.82㎡
  return {
    landCategory: '대',
    totalLandAreaM2: 248.2,
    landShareNumerator: 24.82,
    landShareDenominator: 248.2,
    landShareM2: 24.82,
    exclusiveAreaM2: 36.5,
    ownerCount: 1,
    isSpouseJointOnly: false,
    currentOwnerAcquiredDate: '2020-05-15',
    preservationRegDate: '2018-12-05',
    acquisitionCause: 'SALE',
    activeEncumbrances: [
      {
        type: 'MORTGAGE',
        label: '근저당권 (시중은행)',
        registeredDate: '2020-05-15',
        amountKrw: 180000000,
      },
    ],
    pastLeaseOrderCount: 0,
    landSplitDates: [],
    conversionEvents: [],
    hasMultiToVillaConversion: false,
    conversionDate: null,
    landBuildingOwnerMismatch: false,
    shareTransferEvents: [],
  };
}
