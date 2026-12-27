# 32. 《물딱지검사기》 보안 가드·법원×구청 교차 검증·업로드 슬롯·크레딧 보호 통합 패치 명세서

* **문서 목적**: `ordinary-first/jegaebaltester` (`main` 커밋 `e9c8e5c`) 실제 코드 및 라이브 사이트(`https://jegaebaltester.vercel.app/`) 교차 검진에서 적출된 **5대 P0 결함**을 한 번에 해결해 외부 부동산 블로거·카페 협업이 가능한 실전 무결점 상태로 끌어올린다.
* **절대 보존 규칙 (최신 UI 정책 역행 금지)**:
  * 사용자 노출 판정 용어는 최신 기준(`계약 보류 권고` / `확인 후 진행 가능` / `조건 충족 시 진행`, 항목 라벨 `입주권 탈락 사유` / `현장 확인 필수` / `매수 조건 유의` / `공부 결격 없음`)을 그대로 유지한다. **사용자 화면에 영문 `RED`·`ORANGE`·`PASS`·`R01~R17`·`X01~X04` 코드를 직접 노출하지 않는다** (내부 엔진 식별자로만 사용).
  * 법률명은 `도시정비법`, 면적 단위는 `㎡`, 오류 표기는 `인식 오류`를 유지한다(`도정법`, `m²`, `오파싱` 금지).
  * 결제 후 10분 운영자 확인 안내, 통일 환불 정책, 푸터 `통신판매업` 미노출 상태는 그대로 유지한다.

---

## P0-1. 스캔·사진 PDF 서버 전송 전 100% 차단 가드 + "말소사항 포함" 0.1초 검증

### 대상 파일

* `src/lib/parsers/maskPiiClient.ts` (L163–195)
* `src/components/LocalPdfMaskUploader.tsx` (L44–45, L140, L388)

### 수정 지시

1. **스캔·사진 PDF(텍스트 레이어 0) 원천 차단 (`maskPiiClient.ts`)**
   * 모든 페이지에서 `page.getTextContent()`로 추출한 텍스트의 공백 제거 총 길이(`totalTextChars`)를 집계한다.
   * `totalTextChars < 30`이면 로컬 PII 마스킹이 작동하지 않는 스캔·사진 PDF로 판정하고, **Canvas 이미지를 반환하거나 서버로 전송하기 전에 즉시 `Error('SCAN_PDF_BLOCKED')`를 throw**한다.
   * `LocalPdfMaskUploader.tsx`에서 `SCAN_PDF_BLOCKED`를 잡아 빨간 경고 박스로 명확히 안내한다:
     * *"스캔·사진으로 저장된 PDF는 개인정보 자동 마스킹이 불가능해 보안상 업로드가 차단됩니다. 인터넷등기소(iros.go.kr)에서 'PDF 저장'으로 발급받은 전자 원본 파일을 올려주세요."*
2. **"말소사항 포함" 0.1초 자동 검증 (`maskPiiClient.ts` + `LocalPdfMaskUploader.tsx`)**
   * `maskPiiClient.ts` 반환 객체에 `isCancellationIncluded: boolean` (`joinedRawText.includes('말소사항')`) 및 `pdfSha256: string` (브라우저 `crypto.subtle.digest('SHA-256', arrayBuffer)` hex)을 추가한다.
   * `isCancellationIncluded === false`이면 업로드 슬롯 바로 아래에 주의 배너를 즉시 표시한다:
     * *"'말소사항 포함'이 아닌 현재 유효사항 등기부로 감지되었습니다. 과거 임차권·가압류·지분 변동 취소선이 누락될 수 있으니 인터넷등기소에서 \[말소사항 포함\]으로 재발급해 올리시길 권장합니다."*
   * 사용자가 재업로드하거나, 경고 인지 체크박스(`현재 유효사항만으로 진행할 경우 과거 이력이 누락됨을 이해했습니다`)를 체크한 뒤에만 검사 실행 버튼이 활성화되게 처리한다.

---

## P0-2. `/inspect/new` 유령 배너 수정 + 일반건축물 2슬롯 + 건축물대장 PDF 스마트 업로드

### 대상 파일

* `src/app/inspect/new/page.tsx`
* `src/components/LocalPdfMaskUploader.tsx`
* `src/app/api/inspect/route.ts`

### 수정 지시

1. **건축물대장 PDF '유령 안내' 버그 해결 (실제 조건부 업로드 슬롯 구현)**
   * 현재 `상도동 279-20` 등 `lookupMeta.requiresManualBuildingLedger === true`일 때 *"다음 단계에서 건축물대장 PDF를 함께 올리시면 중단 없이 검사됩니다"* 배너만 뜨고 실제 업로드 칸이 없는 버그를 수정한다.
   * `requiresManualBuildingLedger === true` (4대 사각지대: 2000\~2006년 준공, 최근 90일 초신축, 건축HUB API 지연/0건, 용도·면적 충돌 의심)일 때 배너 바로 아래에 **실제 `정부24 건축물대장 PDF 업로드 (선택 권장)` 파일 슬롯**을 노출한다.
   * 사용자가 건축물대장 PDF를 올리면 브라우저에서 동일하게 텍스트·PII 마스킹 처리 후 `/api/inspect`에 `buildingLedgerSource: 'MANUAL_PDF'`와 추출 데이터(용도·위반 표기·전유면적·변동사항)를 전달한다. 미업로드 시에는 `buildingLedgerSource: 'API_ONLY'`로 진행하고 `X04` 경고를 띄운다.
2. **일반건축물(단독·다가구) vs 집합건축물(빌라·다세대) 자동 분기**
   * 주소 조회 결과 `lookupMeta.building?.isCollectiveBuilding === false` (일반건축물):
     * 동·호수 입력창을 자동 숨김 처리한다.
     * 등기부 업로드 영역을 **2개 슬롯**으로 자동 분기한다:
       * 슬롯 1 (필수): `토지 등기부등본 PDF (말소사항 포함)`
       * 슬롯 2 (필수): `건물 등기부등본 PDF (말소사항 포함)`
     * 두 등기부의 소유자 성명(마스킹 전 브라우저 로컬 해시 비교 — 예: `ownerNameHashMatch: boolean`만 서버로 전송, 실명 미전송)을 비교해 불일치 시 `landBuildingOwnerMismatch = true`로 세팅 → **`R15` (토지·건물 소유자 분리 취득, `입주권 탈락 사유`)** 자동 트리거.
   * `lookupMeta.building?.isCollectiveBuilding === true` (집합건축물):
     * 기존 1슬롯(`집합건물 등기부등본 PDF`) 유지.
     * `availableUnits`가 존재하고 `unitName`이 비어 있거나 표기 불일치(`unitMatchStatus === 'MANUAL_SELECT_REQUIRED'`)인 경우, `/inspect/new`에도 무료 조회와 동일한 **호수 선택 드롭다운/칩 피커**를 노출해 정확한 호수를 고르게 한다.

---

## P0-3. 법원(등기부) × 구청(건축물대장) 교차 검증 엔진 (`X01~X04`) + 대조표 UI + `X-T01~X-T05` 테스트

### 대상 파일

* `src/lib/rules/types.ts`
* `src/lib/rules/engine.ts`
* `src/lib/reports/reportModel.ts`
* `src/lib/reports/sampleReportData.ts`
* `src/components/report/PrecisionXrayReport.tsx`
* `src/lib/rules/engine.test.ts`

### 수정 지시

1. **교차 검증 4대 룰 (`X01~X04`) 구현 (`engine.ts`, `types.ts`)**
   * `RuleId` 타입에 `'X01' | 'X02' | 'X03' | 'X04'` 추가 (또는 `crossCheckResults` 별도 배열로 반환 후 `overallGrade`에 반영).
   * **`X01` (내부 `RED` → UI `입주권 탈락 사유`, `winner: 'DISTRICT'`)**:
     * 조건: 등기부 표제부 용도는 주거용(`다세대주택`/`연립`/`공동주택`/`주택`)이나, 구청 건축물대장 전유부 용도가 비주거용(`근린생활시설`/`사무소`/`업무시설` 등)인 경우.
     * 판정 사유: *"법원 등기부에는 주택으로 보이나 구청 건축물대장 전유부 용도가 비주거(근린생활시설 등)로 확인됩니다. 재개발 입주권은 구청 건축물대장 기준이 우선하므로 현금청산 위험이 매우 높습니다."*
   * **`X02` (내부 `ORANGE` → UI `현장 확인 필수`)**:
     * 조건: 등기부상 권리·위반 표기가 없으나 구청 건축물대장에 `위반건축물` 표기(`hasViolationFlag === true`)가 존재하는 경우.
     * 판정 사유: *"등기부에는 표시되지 않으나 구청 건축물대장에 위반건축물 이력이 등재되어 있습니다. 이행강제금 승계 및 불법 용도변경 여부를 계약 전 반드시 확인해야 합니다."*
   * **`X03` (내부 `ORANGE` → UI `현장 확인 필수`)**:
     * 조건: 등기부 전유면적과 건축물대장 전유면적이 모두 존재하고 상대 오차가 **3% 이상**인 경우 (`Math.abs(regArea - hubArea) / hubArea >= 0.03`).
     * 판정 사유: *"법원 등기부와 구청 건축물대장의 전유면적이 3% 이상 차이 납니다. 과거 증축·분할·표기 오류 여부를 구청 대장 원문으로 확인하세요."*
   * **`X04` (내부 `ORANGE` → UI `현장 확인 필수`)**:
     * 조건: 사용승인일이 `2000-01-01 ~ 2006-12-31`인 다세대·연립 물건인데 `ledgerSource === 'API_ONLY'`(건축물대장 원본 PDF 미제출)인 경우.
     * 판정 사유: *"2000\~2006년 사용승인 구축 다세대는 공공 API만으로 2003.12.30 다가구→다세대 전환 이력을 100% 확정할 수 없습니다. 정부24 건축물대장 변동사항란 원본 확인이 필수입니다."*
2. **호수 매칭 상태 필드 추가 (`buildingHub.ts`)**
   * `BuildingHubSpec`에 `unitMatchStatus: 'EXACT' | 'NOT_APPLICABLE' | 'MANUAL_SELECT_REQUIRED'` 추가.
   * 사용자가 `B01호`처럼 입력했는데 전유부 목록이 `['지하1층 1호', '101호', '201호']`로 정규화 매칭이 안 될 때, 임의 fallback 대신 `unitMatchStatus: 'MANUAL_SELECT_REQUIRED'`를 반환해 UI가 실제 호수 목록 피커를 띄우도록 한다.
3. **리포트 상단 `법원 등기부 vs 구청 건축물대장 교차 대조표` UI (`PrecisionXrayReport.tsx`, `sampleReportData.ts`)**
   * 핵심 해부 섹션 바로 아래(17대 전수 점검표 위)에 4행 대조표(전유부 용도 / 위반건축물 표기 / 전유면적 / 대장 변동사항·원본 확인)를 추가한다.
   * 컬럼: `대조 항목 | 법원 등기부등본 | 구청 건축물대장 | 대조 결과` (일치: 중립 회색 `일치`, 불일치/경고: `입주권 탈락 사유` 또는 `현장 확인 필수` 배지 — 영문 코드 미노출).
   * `sampleReportData.ts`에도 상도15구역 샘플용 교차 대조표 데이터를 동일 구조로 추가한다.
4. **신규 단위 테스트 5종 (`X-T01` \~ `X-T05`) 추가 (`src/lib/rules/engine.test.ts`)**
   * 기존 `T01~T23` 23개에 아래 5종을 추가해 **총 28/28 PASS**를 달성한다:
     * **`X-T01`**: 등기부 `다세대주택` vs 건축물대장 전유부 `제2종근린생활시설(사무소)` → `X01: RED`, `winner: 'DISTRICT'`
     * **`X-T02`**: 등기부 권리 깨끗함 vs 건축물대장 `hasViolationFlag: true` → `X02: ORANGE` + 위반 경고 문구
     * **`X-T03`**: `approvalDate: '2004-03-15'` 다세대 + `ledgerSource: 'API_ONLY'` → `X04: ORANGE` + 원본 확인 경고
     * **`X-T04`**: 유저 입력 `B01호`, API 전유부 목록 `['지하1층 1호', '101호', '201호']` → `unitMatchStatus: 'MANUAL_SELECT_REQUIRED'`
     * **`X-T05`**: 일반건축물(다가구) 토지 소유자 `김OO` vs 건물 소유자 `박OO` (`landBuildingOwnerMismatch: true`) → 2슬롯 분기 + `R15: RED`

---

## P0-4. 동일 물건 중복 업로드 크레딧 보호(Idempotency) & `reportStore.ts` `'PASS'` 역변환 제거

### 대상 파일

* `src/app/api/inspect/route.ts` (L209–245)
* `src/lib/store/reportStore.ts` (L98, L448–475)

### 수정 지시

1. **동일 물건 중복 업로드 Idempotency (`api/inspect/route.ts` + `reportStore.ts`)**
   * `/api/inspect` 요청 스키마에 `pdfSha256?: string` 추가.
   * 새 리포트를 생성하기 전에 동일 `guest_session_hash` + 동일 `pnu` + 동일 `unit_name` + 동일 `pdfSha256`로 최근 24시간 내 생성된 기존 리포트가 있는지 조회한다.
   * 기존 리포트가 존재하면 새 `reportId`를 발급하지 않고 **기존 `reportId` (이미 해제된 리포트라면 잠금 해제 상태 그대로)를 반환**해 `PACK3_59K` 유저의 새로고침·중복 업로드 시 크레딧 이중 차감을 원천 차단한다.
2. **원자적 크레딧 차감 (`reportStore.ts` L448–475)**
   * `consumeRedeemOrderCredit`에서 Supabase update 시 `.eq('order_id', orderId).gt('remaining_credits', 0)` 조건을 걸고 업데이트된 행 수가 0이면 `false`를 반환해 동시 클릭 레이스 컨디션을 차단한다.
3. **`reportStore.ts` L98 `'PASS'` 역변환 제거**
   * `report.overall_grade === 'PROPERTY_CLEAR' ? 'PASS' : report.overall_grade` 코드를 제거하고, `supabase/migrations/0004_v2_1_dual_shield.sql`의 체크 제약에 `'PROPERTY_CLEAR'`가 허용되는지 확인한 뒤 DB에도 `'PROPERTY_CLEAR'` 그대로 저장한다.

---

## 최종 완료 기준 (Definition of Done)

* \[ \] `npm run test` → **28/28 PASS** (`T01~T23` + `X-T01~X-T05`) 및 기존 전체 테스트 스위트 100% 통과
* \[ \] `npm run build` → 타입·빌드 에러 0건
* \[ \] 스캔·사진 PDF(텍스트 레이어 0) 업로드 시 서버 요청(Network 탭 `/api/inspect`) 자체가 발생하지 않고 브라우저에서 100% 차단됨
* \[ \] `/inspect/new`에서 `상도동 279-20` 조회 시 건축물대장 PDF 업로드 슬롯이 실제로 노출되며, 일반건축물 조회 시 토지+건물 2슬롯으로 분기됨
* \[ \] `/sample-report` 및 실제 `/report/[id]`에 `법원 등기부 vs 구청 건축물대장 교차 대조표`가 정상 렌더링되며, 사용자 노출 텍스트에 `RED`·`ORANGE`·`PASS`·`도정법`·`오파싱`·`m²`가 0건임