# 04. PDF 로컬 마스킹·Vision 파서 & 14대 결정론적 Rule Engine 명세

---

## 1. Stage 0: 브라우저 로컬 PII 마스킹 (`src/lib/parsers/maskPiiClient.ts`)

원본 등기부등본 PDF는 절대 서버로 전송하지 않는다. 브라우저에서 아래 절차로 처리한다.

1. `pdfjs-dist`로 PDF 페이지를 순회하며 `scale = 2.0` (약 150~200 DPI)으로 `<canvas>`에 렌더링한다. (최대 15페이지 제한, 초과 시 '요약/말소사항 포함 주요 페이지' 우선 처리 안내)
2. `page.getTextContent()`로 모든 텍스트 아이템과 좌표(`transform`)를 읽는다.
3. 아래 패턴과 매칭되는 텍스트 박스에 검정 사각형(`ctx.fillStyle = '#000000'; ctx.fillRect(...)`)을 그려 덮는다:
   - 주민등록번호 패턴: `/\d{6}-[1-4]\d{6}/`, `/\d{6}-[1-4]\*{6}/`, `/\d{6}-\*{7}/`
   - 소유자 성명 인접 셀: 갑구 `소유자` 또는 `공유자` 키워드 직후 2~4자 한글 토큰
4. 동시에 **숫자·날짜·면적·권리 키워드만 추출한 비식별 텍스트 토큰 배열**(`nonPiiAuditTokens`)을 생성해 Sanity Check용으로 함께 전송한다.
5. 마스킹 완료된 캔버스를 `canvas.toDataURL('image/webp', 0.85)`로 변환하고, 사용자에게 마스킹된 첫 페이지 썸네일을 미리보기로 보여준다.

---

## 2. Stage 1: Vision LLM 취소선 파싱 (`src/lib/parsers/registryVision.ts`)

### 2.1 시스템 프롬프트 (Production Prompt)

```text
당신은 대한민국 부동산 등기부등본(집합건물·토지·건물) 초정밀 Vision 추출기다.
입력으로 제공되는 마스킹된 등기부등본 이미지 배열을 분석해, 반드시 지정된 JSON Schema 형식만 반환하라.

[절대 준수 규칙]
1. 취소선(말소선 — 붉은색 또는 검은색 가로선이 텍스트를 관통하는 항목)이 그어진 소유권, 근저당권, 압류, 가압류, 가처분, 신탁은 'activeEncumbrances' 및 현재 소유자 정보에 절대 포함하지 마라.
2. 예외: '임차권등기명령'은 취소선이 그어져 말소되었더라도 과거 전세보증금 미반환 이력이므로 반드시 'pastLeaseOrderCount'에 카운트하고, 말소되지 않은 현재 유효 건은 'activeEncumbrances'에도 추가하라.
3. 대지권(표제부): '대지권의 목적인 토지의 표시'의 전체 면적(㎡)과 '대지권 비율'(분자/분모)을 정확히 추출하고, 대지지분(landShareM2 = 전체면적 * 분자 / 분모)을 소수점 둘째 자리까지 계산하라.
4. 현 소유자(갑구 최하단 취소선 없는 행): 소유자 수(ownerCount), 접수일자(YYYY-MM-DD), 등기원인(SALE/INHERITANCE/GIFT/TRUST/PARTITION/OTHER)을 추출하라.
5. 분할·전환 이력: 표제부나 갑구에 '분할', '분필', '구분건물 전환', '다가구에서 다세대' 등의 문구가 있으면 날짜와 원문을 'landSplitDates' 또는 'conversionEvents'에 빠짐없이 기록하라.
6. 판독이 흐리거나 확실하지 않은 값은 절대 추측하지 말고 null로 반환하라.
```

### 2.2 Regex Sanity Check (`src/lib/parsers/sanityCheck.ts`)
Vision LLM 응답 수신 직후 아래 교차 검증을 실행한다.
- 추출된 `currentOwnerAcquiredDate`의 연·월·일 토큰이 `nonPiiAuditTokens`에 실제 존재하는지 검증.
- 추출된 `landShareM2`가 `totalLandAreaM2 * (numerator / denominator)`와 오차 `±0.1㎡` 이내인지 재계산 검증.
- 불일치 시 `confidence: 'LOW'`를 반환하고, Vision LLM에 해당 필드만 재추출(1회 재시도)하거나 `/inspect/new` 화면에서 사용자 확인 인풋(Editable Field)을 띄워 오파싱을 원천 차단한다.

---

## 3. Stage 2: 14대 결정론적 Rule Engine (`src/lib/rules/engine.ts`)

외부 I/O가 전혀 없는 순수 함수로 구현한다.

### 3.1 상수 정의 (`src/lib/rules/constants.ts`)

```typescript
export const RULE_ENGINE_VERSION = 'v1.0.0';

export const SEOUL_ORDINANCE_DATES = {
  UNLICENSED_CUTOFF: '1989-01-24',      // 서울시 특정무허가건축물('뚜껑') 기준일
  CONVERSION_AND_SMALL_LOT: '2003-12-30', // 다가구->다세대 전환 및 90㎡ 과소필지 부칙 기준일
  SPLIT_PREVENTION_2008: '2008-07-30',  // 지분 쪼개기 방지 조례 개정일
  SPLIT_PREVENTION_2010: '2010-07-15',  // 권리산정기준일 일괄 적용 기준일
  SHINTONG_BULK_2022: '2022-01-28',     // 신통기획·모아타운 1차 일괄 기준일
  PUBLIC_COMPLEX_DEFAULT: '2021-06-29', // 도심공공주택복합사업 우선공급기준일
} as const;

export const MIN_LAND_ONLY_AREA_M2 = 90;       // 서울시 조례 제36조 토지 단독 분양 최소 면적
export const CONVERSION_SMALL_AREA_M2 = 60;    // 2003.12.30 이전 전환 다세대 소형 공급 분기점
export const MOA_EXCLUSION_NEW_YEARS = 10;     // 모아타운 신축 제척 주의 연한
```

### 3.2 14대 룰셋 전체 판정 명세 (`R01` ~ `R14`)

| Rule ID | 항목명 | 정확한 코드 판정 조건 | 출력 등급 | 근거 법령 (`lawRef`) |
| :---: | :--- | :--- | :---: | :--- |
| **R01** | 권리산정기준일 이후 신축·착공 | `projectLaw ∈ {URBAN_REDEV, MOA_TOWN}` & `cutoff !== null`:<br>• `effectiveBuildDate > cutoff` → **RED**<br>• `effectiveBuildDate === cutoff` → **ORANGE** *(당일 경계 구청 유권해석 필수)*<br>• 그 외 → **PASS** *(단 `effectiveBuildDate = constructionStartDate ?? approvalDate`)* | `RED` / `ORANGE` / `PASS` | 도정법 제77조 / 소규모주택정비법 제24조 |
| **R02** | 다가구→다세대 전환 (2003 부칙) | `hasMultiToVillaConversion === true`:<br>• `conversionDate > '2003-12-30'` OR `(cutoff && conversionDate > cutoff)` → **RED**<br>• `conversionDate <= '2003-12-30'` & `exclusiveAreaM2 <= 60` → **YELLOW** *(소형/임대 제한)*<br>• 그 외 → **PASS** | `RED` / `YELLOW` / `PASS` | 서울시 도시정비조례 제36조 및 2003.12.30 부칙 |
| **R03** | 도심복합 우선공급기준일 | `projectLaw === 'PUBLIC_COMPLEX'` → **RED** *(2021.06.29 또는 구역 기준일 이후 취득 원칙 현금청산, 1주택 장기보유 예외 안내)*<br>그 외 → **PASS** | `RED` / `PASS` | 공공주택 특별법 제40조의10 |
| **R04** | 필지 분할 & 사도(도로) 토허제 | • `landCategory === '도'` → **RED** *(2026 서울 사도 토허제 + 도로지분 물딱지)*<br>• `landSplitDates` 중 `d > (cutoff ?? '2010-07-15')` 존재 → **RED**<br>• 그 외 → **PASS** | `RED` / `PASS` | 도정법 제77조 / 서울시 사도 토허제 공고 |
| **R05** | 투기과열지구 조합원 지위 양도 제한 | `isSpeculativeZone === true`:<br>• `(URBAN_REDEV && stage === 'MGMT_DISPOSAL')` OR `(MOA_TOWN && stage ∈ {UNION_OR_TRUST, CONTRACTOR_SELECTED, PROJECT_APPROVED, MGMT_DISPOSAL})`:<br>  - `sellerHoldYears >= 10 && sellerResideYears >= 5` → **ORANGE** *(초본 검증)*<br>  - 미충족 → **RED**<br>• 그 외 → **PASS** | `RED` / `ORANGE` / `PASS` | 도정법 제39조 제2항 / 소규모주택정비법 제24조 |
| **R06** | 동일인 다물권자 / 세대원 분리 | • `sellerMultiPropertyConfirmed === 'MULTI'` → **RED**<br>• `sellerMultiPropertyConfirmed === 'UNKNOWN'` → **ORANGE** *(PDF 사각지대)*<br>• `'CONFIRMED_SINGLE'` → **PASS** | `RED` / `ORANGE` / `PASS` | 도정법 제39조 제1항 제3호 |
| **R07** | 투기과열지구 5년 재당첨 제한 | `isSpeculativeZone && buyerReWinningWithin5Yr === true` → **RED**, else **PASS** | `RED` / `PASS` | 도정법 제72조 제6항 |
| **R08** | 근린생활시설 불법 주거 (근생빌라) | `exclusiveUsage ∉ {'RESIDENTIAL_VILLA', 'DETACHED_HOUSE'}` (단, 토지 단독 나대지 제외) → **RED**, else **PASS** | `RED` / `PASS` | 서울시 도시정비조례 제36조 제1항 |
| **R09** | 토지 단독 소유 90㎡ 과소필지 | `exclusiveAreaM2 === 0 && landShareM2 < 90`:<br>• 분할일 `<= '2003-12-30'` 확인 시 → **ORANGE** *(무주택 경과 예외)*<br>• 그 외 → **RED** | `RED` / `ORANGE` / `PASS` | 서울시 도시정비조례 제36조 제1항 제3호 및 부칙 |
| **R10** | 다수 공유지분 소유 | `ownerCount >= 2 && !isSpouseJointOnly` → **ORANGE** *(대표 1인만 입주권)*, else **PASS** | `ORANGE` / `PASS` | 도정법 제39조 제1항 제1호 |
| **R11** | 무허가건축물('뚜껑') 1989 부칙 | `isUnlicensedBuilding === true`:<br>• `isRegisteredIn1989Ledger !== true` → **RED**<br>• `true` → **ORANGE** *(주거용 공과금 입증 필수)* | `RED` / `ORANGE` / `PASS` | 서울시 도시정비조례 제36조 및 1989.01.24 부칙 |
| **R12** | 위반건축물 등재 및 불법 증축 | `hasViolationFlag === true` → **YELLOW** *(대출 거절·이행강제금 + 방쪼개기 시 RED 격상 안내)*, else **PASS** | `YELLOW` / `PASS` | 건축법 제79조 |
| **R13** | 등기부 권리 침해 & 신탁·전세사고 | • `PROVISIONAL_DISPOSITION \| AUCTION \| TRUST` 존재 → **RED**<br>• `SEIZURE \| LEASE_ORDER` 존재 OR `pastLeaseOrderCount > 0` → **ORANGE**<br>• 그 외 → **PASS** | `RED` / `ORANGE` / `PASS` | 민사집행법 / 신탁법 / 주택임대차보호법 |
| **R14** | 토허제 실거주·경계 제척·탑층·최신고시 | 복합 체크(최고 심각도 1건 또는 세부 sub-flag 배열 반환):<br>• `isToheoje && toheojeScope === 'ALL' && !isResidentialPurchase` → **RED**<br>• `inclusionStatus === 'BORDER_TOUCH'` OR `(MOA_TOWN && 준공 10년 이내)` OR `hasRecentUnverifiedDraftInDong` → **ORANGE**<br>• `isTopFloor && !hasViolationFlag` → **YELLOW** *(탑층 징크 미적발 확장 점검)* | `RED` / `ORANGE` / `YELLOW` / `PASS` | 국계법 제118조 / 서울시보 고시 |

### 3.3 종합 등급(overallGrade) 산출 규칙
- `redCount > 0` → **`RED`** (가계약 즉시 보류 권고)
- `redCount === 0 && orangeCount > 0` → **`ORANGE`** (현장·구청 확인 후 진행)
- `redCount === 0 && orangeCount === 0 && yellowCount > 0` → **`YELLOW`** (대출·감평·하자 조건 점검)
- 전부 `PASS` → **`PASS`** (공부상 14대 결격 신호 미검출 — 3대 사각지대 최종 확인 권장)

---

## 4. Stage 3: 방어 키트 생성 프롬프트 & 분담금 시뮬레이터 산식

### 4.1 Constrained LLM 방어 키트 프롬프트 (`src/lib/ai/defenseKit.ts`)

```text
당신은 서울 정비사업 실전 계약 방어 문서 작성기다.
입력으로 전달된 불변 판정 결과(ruleResults)와 구역 정보를 바탕으로 아래 4가지를 JSON으로 작성하라.
[엄격한 제약]
- ruleResults의 severity 등급을 절대 축소하거나 뒤집지 마라.
- "100% 입주권", "안전하게 계약하세요", "법적 보장" 같은 단정 문구를 절대 쓰지 마라.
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
  "sellerDeclarationText": "매도인 동일 구역 내 타 물권 미보유 및 권리변동 사실 확인서 본문"
}
```

### 4.2 공사비별 추가분담금 간이 시뮬레이터 산식 (`src/components/ContributionSimulator.tsx`)
리포트 하단에서 사용자가 슬라이더로 직접 조절해 보는 실전 보너스 모듈이다.
- 입력 슬라이더:
  - `constructionCostPerPyeong`: 평당 공사비 (`750만 ~ 1,100만 원`, 기본 `850만 원`)
  - `estimatedAppraisalKrw`: 내 물건 예상 감정평가액 (`1억 ~ 8억 원`, 기본값은 매물 연식·대지지분 기반 보수적 추정치)
  - `proportionalRatePct`: 예상 비례율 (`90% ~ 115%`, 기본 `100%` — 실무 관습 반영)
  - `targetType`: 희망 평형 (`59㎡` 공급 25평 / `84㎡` 공급 34평)
- 산식:
  - `권리가액 = estimatedAppraisalKrw × (proportionalRatePct / 100)`
  - `추정 조합원 분양가(84㎡ 기준) = (constructionCostPerPyeong × 34 × 1.35[간접·금융비 계수]) + 토지비 기본가` (구역별 `est_total_units / est_owners_count` 사업성 비율에 따라 일반분양 기여분 할인율 반영)
  - `예상 추가분담금 = max(0, 추정 조합원 분양가 - 권리가액)`
  - 상단 안내 문구: *"본 계산기는 공사비 변동에 따른 분담금 민감도를 가늠하는 참고 시뮬레이션이며, 실제 금액은 향후 관리처분인가 시 확정됩니다."*
