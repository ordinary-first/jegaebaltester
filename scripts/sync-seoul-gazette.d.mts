export function decodeHtmlEntities(input: string): string;
export function normalizeZoneKey(str: string): string;
export function buildPatchDedupKey(
  sourceProvider: string,
  sourceNoticeNo: string,
  targetZoneId: string | null,
  zoneName: string
): string;
export function extractGazetteNoticeBlocks(
  rawPdfText: string,
  issueLabel: string,
  issueDateIso: string,
  pdfUrl: string
): Array<{
  sourceProvider: string;
  sourceNoticeNo: string;
  sourceNoticeDate: string;
  sourceNoticeUrl: string;
  keywords: string[];
  text: string;
}>;
export function matchExistingZone<
  T extends { zone_id: string; gu_code: string; zone_name: string; verified_status?: string }
>(existingZones: T[], guCode: string, zoneName: string): T | null;
