import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type { RuleEngineOutput, RuleResult } from '@/lib/rules/types';
import { sanitizeDeep } from './disclaimerFilter';

export const DefenseKitSchema = z.object({
  executiveSummary: z.array(z.string()).min(1).max(5),
  contractClauses: z
    .array(
      z.object({
        title: z.string(),
        body: z.string(),
      })
    )
    .min(1)
    .max(6),
  districtOfficeScript: z.object({
    targetDept: z.string(),
    scriptSteps: z.array(z.string()).min(2).max(6),
  }),
  sellerDeclarationText: z.string(),
});

export type DefenseKit = z.infer<typeof DefenseKitSchema>;

const DEFENSE_KIT_SYSTEM_PROMPT = `당신은 서울 정비사업 실전 계약 방어 문서 작성기(v2.0)다.
입력으로 전달된 불변 판정 결과(ruleResults, outcomeType 포함)와 구역 정보를 바탕으로 아래 4가지를 한국어 JSON으로 작성하라.

[엄격한 제약]
- ruleResults의 severity 등급과 outcomeType(현금청산 위험 / 합산 분양 위험 / 일부 지분 청산 위험)을 절대 축소하거나 뒤집지 마라.
- "100% 입주권", "안전하게 계약하세요", "법적 보장", "분양자격이 확정됩니다", "법적으로 문제가 없습니다", "무조건 현금청산입니다" 같은 단정 문구를 절대 쓰지 마라.
- 변호사법상 법률 감정이 아니라 객관적 공부 대조 참고 문서 및 계약 방어 체크리스트 어조를 유지하라.
- sellerDeclarationText에는 반드시 도시 및 주거환경정비법 제122조 근거, 세대 분리 배우자·미혼 19세 미만 자녀의 본 구역 및 결합개발 구역 내 타 물권 미보유, 조합원 분양신청 완료, 공유자 전원 예외 요건 충족 체크박스, 매도인·공인중개사 날인란을 포함하라.

[출력 JSON 구조]
{
  "executiveSummary": ["핵심 요약 1", "핵심 요약 2", "핵심 요약 3"],
  "contractClauses": [
    { "title": "조합원 입주권 자격 미부여 시 계약 해제 특약", "body": "복사해 바로 쓸 수 있는 계약서 조항 전문" }
  ],
  "districtOfficeScript": {
    "targetDept": "관할 구청 주거정비과(또는 도시개발과)",
    "scriptSteps": ["안녕하세요, OO동 OO번지 매수 검토 중인 민원인입니다...", "질문 1...", "질문 2..."]
  },
  "sellerDeclarationText": "도시정비법 제122조 근거 매도인 사실 확인서 본문"
}`;

export interface DefenseKitContext {
  fullAddress: string;
  unitName: string;
  guName: string;
  dongName: string;
  zoneName: string | null;
  rightsCutoffDate: string | null;
  ruleOutput: RuleEngineOutput;
}

export interface OutcomeRiskBreakdown {
  cashLiquidation: RuleResult[];
  mergedAllocation: RuleResult[];
  partialLiquidation: RuleResult[];
}

/**
 * v2.0 결과 유형 3분화 집계기:
 * [현금청산 위험(권리 0)] / [합산 분양 위험(N명→1채 공유)] / [일부 지분 청산 위험]
 */
export function classifyOutcomeRisks(results: RuleResult[]): OutcomeRiskBreakdown {
  const active = results.filter((r) => r.severity !== 'PASS');
  return {
    cashLiquidation: active.filter(
      (r) => r.outcomeType === 'CASH_LIQUIDATION' || r.outcomeType === 'CASH_OR_MERGED'
    ),
    mergedAllocation: active.filter(
      (r) => r.outcomeType === 'MERGED_ALLOCATION' || r.outcomeType === 'CASH_OR_MERGED'
    ),
    partialLiquidation: active.filter((r) => r.outcomeType === 'PARTIAL_LIQUIDATION'),
  };
}

/**
 * Gemini 장애·타임아웃 시에도 즉시 실전 품질의 방어 키트를 제공하는 결정론적 폴백 생성기 (v2.0).
 */
export function buildDeterministicDefenseKit(ctx: DefenseKitContext): DefenseKit {
  const redRules = ctx.ruleOutput.results.filter((r) => r.severity === 'RED');
  const orangeRules = ctx.ruleOutput.results.filter((r) => r.severity === 'ORANGE');
  const yellowRules = ctx.ruleOutput.results.filter((r) => r.severity === 'YELLOW');
  const outcomes = classifyOutcomeRisks(ctx.ruleOutput.results);
  const zoneLabel = ctx.zoneName ?? `${ctx.guName} ${ctx.dongName} 일대 (공식 구역 미지정)`;

  const outcomeSummaryParts: string[] = [];
  if (outcomes.cashLiquidation.length > 0) {
    outcomeSummaryParts.push(
      `현금청산 위험(권리 0) ${outcomes.cashLiquidation.length}건(${outcomes.cashLiquidation.map((r) => r.ruleId).join(', ')})`
    );
  }
  if (outcomes.mergedAllocation.length > 0) {
    outcomeSummaryParts.push(
      `합산 분양 위험(N명→1채 공유) ${outcomes.mergedAllocation.length}건(${outcomes.mergedAllocation.map((r) => r.ruleId).join(', ')})`
    );
  }
  if (outcomes.partialLiquidation.length > 0) {
    outcomeSummaryParts.push(
      `일부 지분 청산 위험 ${outcomes.partialLiquidation.length}건(${outcomes.partialLiquidation.map((r) => r.ruleId).join(', ')})`
    );
  }

  const executiveSummary: string[] = [];
  if (redRules.length > 0) {
    executiveSummary.push(
      `치명적 위험 신호(RED) ${redRules.length}건(${redRules.map((r) => r.ruleId).join(', ')})이 감지되어 가계약금 송금 보류를 강하게 권고합니다.${outcomeSummaryParts.length > 0 ? ` [${outcomeSummaryParts.join(' · ')}]` : ''}`
    );
  } else if (orangeRules.length > 0) {
    executiveSummary.push(
      `치명적 RED 신호는 미검출이나, 관할 구청·조합 확인이 필수인 ORANGE 신호가 ${orangeRules.length}건(${orangeRules.map((r) => r.ruleId).join(', ')}) 감지되었습니다.${outcomeSummaryParts.length > 0 ? ` [${outcomeSummaryParts.join(' · ')}]` : ''}`
    );
  } else {
    executiveSummary.push(
      '제출된 공부와 공개 법령 대조 결과 주요 RED/ORANGE 위험 신호는 감지되지 않았으나, 3대 사각지대 및 구청·조합 확인 후 계약을 검토하시기 바랍니다.'
    );
  }

  executiveSummary.push(
    `대상 물건(${ctx.fullAddress} ${ctx.unitName})은 ${zoneLabel} 기준${ctx.rightsCutoffDate ? `(권리산정기준일 ${ctx.rightsCutoffDate})` : ''}으로 17대 법령 항목(${ctx.ruleOutput.engineVersion})을 교차 검증했습니다.`
  );

  if (yellowRules.length > 0) {
    executiveSummary.push(
      `구역 좌초·대출·감정평가·하자 주의(YELLOW) 항목 ${yellowRules.length}건(${yellowRules.map((r) => r.ruleId).join(', ')})에 대해 잔금 전 현장 대조 및 특약 보완이 필요합니다.`
    );
  } else {
    executiveSummary.push(
      '계약 체결 전 반드시 관할 구청 주거정비과 유권해석 확인과 도시정비법 제122조 근거 매도인 사실확인서 징구를 병행하세요.'
    );
  }

  const contractClauses: Array<{ title: string; body: string }> = [
    {
      title: '제1특약: 정비사업 분양자격(입주권) 결격·합산·일부 청산 사유 발견 시 계약 해제',
      body: `매도인은 본 목적물(${ctx.fullAddress} ${ctx.unitName})이 잔금일 기준 관할 구청·서울시 고시상 권리산정기준일(허가·착공·사용승인·보존등기 4시점) 위반, 토지·건물 분리 취득, 다가구→다세대 전환 부칙 위반, 필지 분할, 재정비촉진지구 존치구역 합산 등 단독 분양자격 제한 사유에 해당하지 않음을 진술·보증한다. 만일 잔금일 이전 관할 구청 또는 조합 확인 결과 매수인에게 단독 분양자격이 부여되지 않거나 합산 분양·일부 지분 청산 사유가 확인될 경우, 매수인은 본 계약을 즉시 해제할 수 있으며 매도인은 수령한 계약금 및 중도금 전액을 지체 없이 반환한다.`,
    },
    {
      title: '제2특약: 매도인 다물권자(세대 분리 배우자·결합개발 포함) 미보유 및 도시정비법 제122조 확인서 교부',
      body: '매도인 및 동일 세대원(세대 분리된 배우자 및 미혼 19세 미만 자녀 포함)은 조합설립인가일(또는 사업시행자 지정일) 이후 계약일 현재까지 본 정비구역 및 결합개발 인접 구역 내에 본 목적물 외의 다른 주택·토지·공유지분을 보유하고 있지 않음을 확인하며, 계약 체결 시 별첨 「도시정비법 제122조 근거 매도인 사실확인서」에 매도인 및 공인중개사가 서명·날인하여 교부한다. 사실과 다를 경우 매수인은 계약을 해제하고 위약벌 및 손해배상을 청구할 수 있다.',
    },
    {
      title: '제3특약: 등기부상 권리제한 잔금 동시말소 및 국세·지방세 완납 확인',
      body: '매도인은 잔금 지급과 동시에 등기부상 설정된 근저당권·압류·가압류·임차권등기 등 일체의 권리제한 사항을 매도인 비용으로 완전 말소하기로 하며, 잔금일 전까지 국세 및 지방세 완납증명서를 매수인에게 제시한다.',
    },
  ];

  const hasPartialOrApplicationIssue = ctx.ruleOutput.results.some(
    (r) =>
      (r.ruleId === 'R10' && r.outcomeType === 'PARTIAL_LIQUIDATION') ||
      (r.ruleId === 'R17' &&
        r.subFlags?.some((f) => f.code === 'PRIOR_OWNER_APPLICATION_UNCONFIRMED'))
  );
  if (hasPartialOrApplicationIssue) {
    contractClauses.push({
      title: '제4특약: 전 소유자 조합원 분양신청 완료 증빙 및 공유자 전원 양도 예외 확인',
      body: '매도인은 잔금일 전까지 조합 사무실이 발급한 「조합원 분양신청 접수 확인서」(사업시행인가 이후 단계 해당 시)와 공유자 전원(부부 공동명의 포함)의 지분별 10년 보유·5년 거주 등 법정 양도 예외 증빙서류를 매수인에게 교부한다. 미신청 또는 일부 지분 현금청산 위험이 확인될 경우 매수인은 위약금 없이 계약을 해제할 수 있다.',
    });
  }

  const hasToheojeIssue = ctx.ruleOutput.results.some(
    (r) =>
      (r.ruleId === 'R04' && r.severity === 'RED') ||
      (r.ruleId === 'R14' && r.severity === 'RED')
  );
  if (hasToheojeIssue && contractClauses.length < 6) {
    contractClauses.push({
      title: `제${contractClauses.length + 1}특약: 토지거래허가 불허가 시 계약 무효 및 계약금 전액 반환`,
      body: '본 계약은 관할 구청의 토지거래허가 처분을 정지조건으로 하며, 매수인의 귀책사유 없이 토지거래허가가 불허가되거나 보완 불능으로 반려될 경우 본 계약은 소급하여 무효로 하고 매도인은 수령한 계약금 전액을 3영업일 이내에 매수인에게 반환한다.',
    });
  }

  const hasViolationOrTopFloor = ctx.ruleOutput.results.some(
    (r) =>
      (r.ruleId === 'R12' && r.severity !== 'PASS') ||
      (r.ruleId === 'R14' && r.subFlags?.some((f) => f.code === 'TOP_FLOOR_UNFLAGGED_EXTENSION'))
  );
  if (hasViolationOrTopFloor && contractClauses.length < 6) {
    contractClauses.push({
      title: `제${contractClauses.length + 1}특약: 위반건축물·불법확장 원상복구 및 이행강제금 정산`,
      body: '본 목적물에 등재되었거나 향후 적발되는 잔금일 이전 원인의 위반건축물(발코니·징크·옥탑 무단확장 포함)에 대한 이행강제금 및 원상복구 비용은 매도인이 전액 부담하거나 매매대금에서 공제하기로 한다.',
    });
  }

  const flaggedQuestions: string[] = [];
  const topIssues: RuleResult[] = [...redRules, ...orangeRules].slice(0, 3);
  for (const issue of topIssues) {
    flaggedQuestions.push(
      `[${issue.ruleId} 확인] ${issue.title}과 관련해, 본 지번이 구청 관리대장 및 최신 서울시 고시 기준 단독 분양대상자 요건(현금청산·합산 분양·일부 지분 청산 해당 여부)에 결격이 없는지 확인 부탁드립니다.`
    );
  }
  if (flaggedQuestions.length === 0) {
    flaggedQuestions.push(
      `[권리산정기준일 4시점 확인] 본 지번의 적용 권리산정기준일(${ctx.rightsCutoffDate ?? '미고시/예정'})과 허가·착공·사용승인·보존등기일 및 전환 이력상 결격 사유가 없는지 확인 부탁드립니다.`
    );
  }

  const districtOfficeScript = {
    targetDept: `${ctx.guName}청 주거정비과 (또는 도시개발과 · 해당 조합 사무실)`,
    scriptSteps: [
      `안녕하세요. ${ctx.fullAddress} ${ctx.unitName} 매수를 검토 중인 민원인입니다. 가계약 전 분양자격 관련 사실관계 몇 가지만 여쭤보려고 전화드렸습니다.`,
      ...flaggedQuestions,
      `[구역계 및 최신 고시 확인] 본 지번이 ${zoneLabel} 구역계 내부에 온전히 포함되는지, 그리고 최근 1~2주 내 신규 고시나 행위제한·행정소송 변동 사항이 있는지 안내 부탁드립니다.`,
      '친절히 안내해 주셔서 감사합니다. 말씀해 주신 부서명과 담당자분 성함(또는 내선번호)만 메모해 두어도 될까요?',
    ],
  };

  const sellerDeclarationText = `[매도인 분양자격 사실 확인서 — 도시 및 주거환경정비법 제122조 참조]

1. 대상 부동산: ${ctx.fullAddress} ${ctx.unitName}
2. 법적 근거: 「도시 및 주거환경정비법」 제122조(권리·의무 승계 및 서류 인계·확인), 제39조(조합원의 자격), 제77조(주택 등 건축물을 분양받을 권리의 산정 기준일)
3. 매도인 확인 체크리스트 (해당 항목 모두 확인 후 서명·날인):
   [ ] ① 동일 세대원(세대 분리된 배우자 및 미혼 19세 미만 자녀 포함)의 본 정비구역 및 결합개발 인접 구역 내 타 물권(주택·토지·공유지분·분양권) 미보유 확인
   [ ] ② 사업시행계획인가·관리처분계획인가 단계 구역인 경우, 조합원 분양신청 기간 내 정상 분양신청 완료 및 조합 접수 확인서 인계 가능 확인
   [ ] ③ 공유지분(부부 공동명의 포함) 물건인 경우, 공유자 전원 지분 100% 일괄 매도 및 공유자 각자 법정 양도 예외 요건(10년 보유·5년 거주 등) 충족 확인
   [ ] ④ 권리산정기준일 이후 신축(허가·착공·사용승인·보존등기)·토지/건물 소유자 분리 취득·필지 분할·다가구→다세대 전환·불법 가구수 증설(방 쪼개기) 미해당 확인
   [ ] ⑤ 위 확인 내용이 사실과 달라 매수인이 단독 조합원 분양자격을 부여받지 못하거나 합산 분양·일부 지분 청산·현금청산 손해가 발생할 경우, 매도인은 매매계약 해제 및 기 수령 금원 전액 반환·손해배상 책임을 부담함

작성일자: 202__년 __월 __일
매도인 성명: ________________ (서명 또는 날인) / 연락처: __________________
공인중개사 확인: ________________ (사무소명·등록번호 기재 및 서명·날인)

※ 검증 기준: 물딱지검사기 서울정비사업 리서치팀 v2.0 (jegaebaltester.vercel.app)`;

  return sanitizeDeep({
    executiveSummary,
    contractClauses,
    districtOfficeScript,
    sellerDeclarationText,
  });
}

function extractJsonObject(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced?.[1]?.trim() ?? text.trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('Stage 3 LLM 응답에서 JSON을 파싱할 수 없습니다.');
  }
  return JSON.parse(raw.slice(start, end + 1));
}

/**
 * Stage 3 Constrained LLM 방어 키트 생성기.
 * GEMINI_API_KEY가 설정되어 있으면 Gemini 모델로 맞춤형 문서를 생성하고,
 * 모든 결과는 반드시 sanitizeDeep(Hard Legal Disclaimer Filter)를 통과시킨다.
 */
export async function generateDefenseKit(
  ctx: DefenseKitContext,
  options?: { skipLlm?: boolean }
): Promise<DefenseKit> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || options?.skipLlm) {
    return buildDeterministicDefenseKit(ctx);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const promptPayload = {
      address: `${ctx.fullAddress} ${ctx.unitName}`,
      guName: ctx.guName,
      dongName: ctx.dongName,
      zoneName: ctx.zoneName,
      rightsCutoffDate: ctx.rightsCutoffDate,
      engineVersion: ctx.ruleOutput.engineVersion,
      overallGrade: ctx.ruleOutput.overallGrade,
      counts: ctx.ruleOutput.counts,
      flaggedRules: ctx.ruleOutput.results
        .filter((r) => r.severity !== 'PASS')
        .map((r) => ({
          ruleId: r.ruleId,
          title: r.title,
          severity: r.severity,
          outcomeType: r.outcomeType ?? 'CHECK_REQUIRED',
          summary: r.summary,
          lawRef: r.lawRef,
        })),
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `아래 불변 Rule Engine v2.0 판정 결과를 바탕으로 실전 계약 방어 키트 JSON을 작성하세요.\n\n${JSON.stringify(promptPayload, null, 2)}`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: DEFENSE_KIT_SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          temperature: 0.2,
          abortSignal: controller.signal,
        },
      });

      const parsed = DefenseKitSchema.parse(extractJsonObject(response.text ?? ''));
      return sanitizeDeep(parsed);
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return buildDeterministicDefenseKit(ctx);
  }
}
