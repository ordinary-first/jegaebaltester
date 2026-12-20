# 11. 법률 레드팀 감사 및 《물딱지검사기》 v2.0 룰 엔진 패치 명세서

> **문서 목적:** 전영진 소장(재개발연구회) 실전 사례 및 2023\~2026년 대법원 판례·국토부 유권해석·Top-Down 법령 전수 감사를 통해 적발된 v1.0 스펙(`R01~R14`, `T01~T15`)의 치명적 사각지대를 보완한다.\
> **안티그래비티 적용 지침:** 본 문서의 P0·P1 패치를 `docs/03`, `docs/04`, `docs/08` 스펙에 우선(Override) 적용하여 \*\*룰 엔진 `v2.0.0` 및 단위 테스트 22종(`T01~T22`)\*\*을 완성한다.

---

## 1. v2.0 패치 우선순위 요약

| 우선순위 | 핵심 패치 항목 | 해결하는 치명적 리스크 |
| :---: | :--- | :--- |
| **P0** *(즉시)* | `R01` 4시점 대조 / `R05` 2018.1.24 예외 / `R09` 30\~90㎡ 부칙 / `R10` 공유지분 지분별 청산 / `R15` 토지·건물 분리 취득 | 현금청산 오판(False Negative) 및 정상 구역 오탐(False Positive) 원천 차단 |
| **P1** *(출시 전)* | `R16` 재정비촉진지구 존치구역(2008.7.30 합산) / `R17` 분양신청 미신청·민간도심복합·가짜 구역계 / 결과 3분화 / 도정법 제122조 확인서 | 합산 분양(N명→1채) 누락 방지 및 실전 계약 방어력 극대화 |
| **P2** *(운영 중)* | 국민신문고 5대 공식 질의 회신(`OFFICIAL_REPLY`) 적재 / 상도15구역 항소심(2027.01.20\~) 추적 | 회색지대 해소 및 분기별 판례·방침 최신화 |

---

## 2. 기존 룰셋(`R01`, `R05`, `R06`, `R09`, `R10`) 핵심 수정 명세

### 2.1 `R01`: 권리산정기준일 4시점 전수 대조 (v1.0 버그 수정)

* **기존 버그:** `min(착공일, 사용승인일) > cutoff`만 체크해, \*\*기준일 전 착공·기준일 후 사용승인(상도15구역 87가구 1심 취소 유형)\*\*을 `PASS`로 오판할 위험 존재.
* **v2.0 판정 로직:** `허가일`, `착공일`, `사용승인일`, `소유권보존등기일(preservationRegDate)` 4개 시점을 모두 대조한다.

```typescript
// src/lib/rules/engine.ts (R01 v2.0 패치)
if (['URBAN_REDEV', 'MOA_TOWN', 'PROMOTION_DISTRICT'].includes(zone.projectLaw) && cutoff) {
  if (building.constructionStartDate && building.constructionStartDate > cutoff) {
    return {
      ruleId: 'R01',
      severity: 'RED',
      outcomeType: 'CASH_OR_MERGED',
      lawRef: '도정법 제77조 / 소규모주택정비법 제24조',
      factSummary: `착공일(${building.constructionStartDate})이 구역 권리산정기준일(${cutoff})을 초과한 신축 물건입니다.`,
      requiredAction: '현금청산 또는 합산 분양 위험이 매우 높으므로 가계약을 즉시 보류하세요.'
    };
  }
  if (
    (building.approvalDate && building.approvalDate > cutoff) ||
    (registry.preservationRegDate && registry.preservationRegDate > cutoff)
  ) {
    return {
      ruleId: 'R01',
      severity: 'RED',
      outcomeType: 'CASH_OR_MERGED',
      lawRef: '도정법 제77조 / 서울시보 고시 단서 (상도15구역 1심 판결 참조)',
      factSummary: `권리산정기준일(${cutoff}) 이후 사용승인 또는 소유권보존등기가 완료된 신축 물건입니다(기준일 전 착공 구제 처분 관련 행정소송 리스크 존재).`,
      requiredAction: '관할 구청 고시 단서 및 관련 소송 확정 여부를 서면 확인하기 전 가계약을 보류하세요.'
    };
  }
  if (building.constructionStartDate === cutoff || building.approvalDate === cutoff) {
    return {
      ruleId: 'R01',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      lawRef: '도정법 제77조',
      factSummary: `착공 또는 사용승인일이 권리산정기준일(${cutoff}) 당일과 일치합니다.`,
      requiredAction: '접수 시각 및 구청 유권해석에 따라 입주권 여부가 갈리므로 관할 구청 서면 확인이 필수입니다.'
    };
  }
}
```

### 2.2 `R05`: 투기과열지구 조합원 지위 양도제한 예외 분기 보강

* **오탐 방지:** `zone.projectAppBefore20180124 === true` (2018.01.24 이전 사업시행인가 **신청** 재개발 구역) 또는 `zone.isDelayedOver3YrAfterStart === true` (착공 후 3년 미준공 + 매도인 3년 이상 소유)이면 `RED` 대신 **`ORANGE`**("법정 양도 예외 구역 해당 가능성 — 조합 사무실 최종 확인 필수")로 분기한다.
* **모아타운 신탁방식 반영:** `MOA_TOWN`은 조합설립인가뿐 아니라 **사업시행자(신탁사) 지정고시일**(`UNION_OR_TRUST` 이상)부터 양도제한을 적용한다.

### 2.3 `R06`: 2023 대법원 다물권 세대 중첩 + 결합개발 반영

* 기준 시점을 **조합설립인가일(또는 사업시행자 지정일) 이후**로 명시.
* 매도인 확인 범위를 \*\*'세대 분리된 배우자·미혼 19세 미만 자녀 + 결합개발 인접 구역 내 타 물권 포함'\*\*으로 확장하고, `UNKNOWN` 시 `ORANGE` + `outcomeType: 'MERGED_ALLOCATION'` 경고.

### 2.4 `R09`: 30\~90㎡ 과소필지 3단 정밀 분기 (2010.07.16 삭제 부칙 반영)

* 건물 없는 토지 단독 소유(`exclusiveAreaM2 === 0`) 시:
  * `landShareM2 < 30` → 예외 없이 **`RED`**
  * `30 <= landShareM2 < 90` → `zone.isPre20100716OrdinanceZone && isSingleParcelBefore20031230 && landCategory !== '도'`일 때만 **`ORANGE`** *(사업시행인가\~공사완료까지 **전 소유자 포함** 세대원 전원 무주택 이력 검증 필수)*, 그 외 전부 **`RED`**.

### 2.5 `R10`: 2025.8 대법원 & 2026 국토부 공유지분 지분별 양도제한 반영

* 투기과열지구 양도제한 단계(`R05` 해당 구간)에서 `ownerCount >= 2`이면 **부부 공동명의(`isSpouseJointOnly === true`)라도 예외로 빼지 않고 `ORANGE`** 발동.
* 경고 내용: *"2025년 대법원 판결 및 국토부 해석에 따라 공유자 중 1인이라도 10년 보유·5년 거주 예외를 미충족하면 **일부 지분만 현금청산**될 위험이 있습니다(기존 공유자 간 지분 조정 포함)."*

---

## 3. 신규 룰셋 3종 신설 (`R15` \~ `R17`)

| Rule ID | 신규 판별 항목 | 정확한 코드 판정 조건 | 등급 | 결과 유형 (`outcomeType`) |
| :---: | :--- | :--- | :---: | :---: |
| **R15** | **토지·건축물 소유자 분리 취득** *(도정법 제77조 3호)* | `registry.landBuildingOwnerMismatch === true` (토지·건물 등기 소유자 불일치 또는 기준일 이후 분리 취득 이력 감지) | **`RED`** | `MERGED_ALLOCATION` (합산 분양) |
| **R16** | **재정비촉진지구 존치구역 & 2008.7.30 신축 합산** *(도촉법 제33조 / 서울 구 조례)* | `zone.projectLaw === 'PROMOTION_DISTRICT'` 또는 `zone.isRetentionZone === true` 이면서 `approvalDate > '2008-07-30'` (또는 `permitDate > '2008-07-30'`) | **`RED`** *(전용 < 임대 최소면적 시)* / **`ORANGE`** | `MERGED_ALLOCATION` (합산 분양) |
| **R17** | **사업 단계별 특수 물딱지 & 구역 좌초 리스크** | ① `currentStage ∈ {'PROJECT_APPROVED', 'MGMT_DISPOSAL'}`인데 `userAnswers.priorOwnerAppliedForUnit !== 'CONFIRMED'` → **`ORANGE`** *(분양신청 미신청 시 100% 현금청산!)*<br>② `projectLaw === 'PRIVATE_COMPLEX'` (서울시 주거중심형 운영기준 미확정) → **`ORANGE`**<br>③ 공식 서울시보 미등재 점선 구역 또는 기준일 밖 신축 급증 노후도 훼손 우려 → **`YELLOW`** | **`ORANGE`** / **`YELLOW`** | `CASH_LIQUIDATION` / `PROJECT_RISK` |

---

## 4. DB 스키마 & Vision LLM 파서 추가 패치

### 4.1 `supabase/migrations/0002_v2_rules_patch.sql`

```sql
-- 1. seoul_zones에 재정비촉진지구(PROMOTION_DISTRICT) 및 v2.0 판정용 컬럼 추가
ALTER TABLE seoul_zones DROP CONSTRAINT IF EXISTS seoul_zones_project_law_check;
ALTER TABLE seoul_zones ADD CONSTRAINT seoul_zones_project_law_check
  CHECK (project_law IN ('URBAN_REDEV', 'MOA_TOWN', 'PUBLIC_COMPLEX', 'PRIVATE_COMPLEX', 'PROMOTION_DISTRICT'));

ALTER TABLE seoul_zones
  ADD COLUMN IF NOT EXISTS is_retention_zone BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_pre_20100716_ordinance_zone BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS project_app_before_20180124 BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_delayed_over_3yr_after_start BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS has_cutoff_litigation BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS cutoff_trigger_type VARCHAR(30) DEFAULT 'APPROVAL_OR_PRESERVATION';
```

### 4.2 Vision LLM 등기부 추가 추출 필드 (`src/lib/parsers/registryVision.ts`)

1. `preservationRegDate` (`string | null`): 표제부/갑구 최초 **소유권보존등기일** (`R01` 4시점 검증용)
2. `landBuildingOwnerMismatch` (`boolean`): 토지·건물 소유자 분리 여부 (`R15`용)
3. `shareTransferEvents` (`Array<{ date: string; rawText: string }>`): 공유자 간 지분 증여·조정 이력 (`R10`용)

### 4.3 Stage 3 방어 키트(`DefenseKit`) 3대 업그레이드

1. **결과 유형 3분화 배지:** 리포트 상단 및 각 룰 카드에 `[현금청산 위험(권리 0)]` / `[합산 분양 위험(N명→1채 공유)]` / `[일부 지분 청산 위험]`을 명확히 구분 표기.
2. **도정법 제122조 근거 삽입 매도인 확인서:** 매도인 날인란 + 공인중개사 확인란 + *"동일 세대원(세대 분리 배우자·미혼 19세 미만 자녀)의 본 구역 및 결합개발 구역 내 타 물권 미보유 / 조합원 분양신청 완료 / 공유자 전원 예외 요건 충족"* 체크박스 포함.
3. **조건부 사용자 문항 1개 추가 (`/inspect/new`):** 구역 단계가 `PROJECT_APPROVED` 이상일 때만 *"조합 사무실을 통해 전 소유자가 조합원 분양신청을 정상 완료했는지 확인하셨나요?"* 노출.

---

## 5. 신규 필수 경계값 단위 테스트 7종 (`T16` \~ `T22`)

`src/lib/rules/engine.test.ts`에 기존 `T01~T15`에 더해 아래 7개 테스트를 추가해 총 **22/22 PASS**를 달성한다.

| Test ID | 테스트 입력 조건 | 기대 판정 | 검증 목적 |
| :---: | :--- | :---: | :--- |
| **T16** | 신통기획(`cutoff: '2022-01-28'`), 착공 `'2021-10-01'`, **사용승인 `'2022-06-15'`** | `R01: RED` | 상도15구역 유형(전 착공·후 준공) 오판 방지 |
| **T17** | 투기과열지구 재개발 `MGMT_DISPOSAL`, **`projectAppBefore20180124: true`** | `R05: ORANGE` | 2018.01.24 이전 신청 구역 오탐 RED 방지 |
| **T18** | 투기과열지구 양도제한 단계, **부부 공동명의(각 50%)**, 배우자 1인 4년 보유 | `R10: ORANGE` | 2025.8 대법원 지분별 양도제한·일부 청산 경고 |
| **T19** | 건물 없는 나대지 **`29.5㎡`** (30㎡ 미만), 2003년 이전 분할 | `R09: RED` | 30㎡ 미만 절대 불가 경계값 검증 |
| **T20** | 건물 없는 나대지 **`45㎡`**, 2003년 이전 단독필지, **`isPre20100716OrdinanceZone: false`** | `R09: RED` | 2010.07.16 조례 삭제 부칙 검증 |
| **T21** | `registry.landBuildingOwnerMismatch: true` (기준일 후 토지·건물 소유자 분리) | `R15: RED` | 도정법 제77조 3호 분리 취득 합산 차단 |
| **T22** | 재정비촉진지구 **존치관리구역(`isRetentionZone: true`)**, 2012년 신축 다세대(28㎡) | `R16: RED` | 뉴타운 존치구역 2008.7.30 신축 합산 경고 |

---

## 6. 공식 기관 서면 질의서 5종 패키지 (국민신문고·정보공개포털 복붙용)

운영자가 직접 접수해 회신 PDF를 `legal_provisions (law_code='OFFICIAL_REPLY')`에 적재한다.

1. **\[서울시 주거정비과 — 국민신문고 + 정보공개\]** 신속통합기획 '기준일 전 착공 · 후 사용승인/보존등기' 신축빌라의 상도15구역 1심 판결 이후 현행 행정 실무 기준 및 2026년 신규 선정 구역 적용 여부 질의.
2. **\[국토교통부 주택정비과 — 국민신문고\]** 대법원 2025.8 판결 이후 투기과열지구 부부 공동명의·일반 공유지분 매매 및 기존 공유자 간 지분 조정 시 지분별 일부 청산 적용 기준 확인.
3. **\[서울시 전략주택공급과 — 국민신문고 + 정보공개\]** 2026년 12월 현재 민간 도심복합개발사업 '주거중심형' 최종 운영기준(간선도로 1/8·8m 도로) 확정 여부 및 권리산정기준일 소급 적용 여부 질의.
4. **\[국토교통부 도심주택공급과 — 국민신문고\]** 공공주택 특별법 제40조의10 도심공공주택복합사업 우선공급기준일(2021.06.29 vs 구역별 후보지 선정일) 현행 구분 기준 및 1세대 1주택 예외 승계 요건 확인.
5. **\[서울시 주거정비과 — 국민신문고\]** 2023년 대법원 다물권 판결 이후 조합설립인가 후 타 소유자 소규모 토지(10㎡) 추가 매입 시 합산 인정 여부 및 도촉법·서울시 조례(2003.12.30) 충돌 시 적용 기준 확인.

---

## 7. 안티그래비티(Antigravity) 즉시 패치 실행 프롬프트

```markdown
`docs/11_LEGAL_REDTEAM_AUDIT_AND_V2_RULES_PATCH.md`를 정독하고 《물딱지검사기》 룰 엔진을 v1.0에서 v2.0.0으로 업그레이드하라.
1. `supabase/migrations/0002_v2_rules_patch.sql`을 생성하라.
2. `src/lib/rules/types.ts`와 `engine.ts`에 R01(4시점 대조), R05(2018.1.24 예외), R06(2023 대법원 다물권·결합개발), R09(30~90㎡ 및 2010.7.16 삭제 부칙), R10(공유지분 지분별 청산) 수정안과 신규 룰 R15, R16, R17을 구현하라. (RULE_ENGINE_VERSION = 'v2.0.0')
3. `src/lib/rules/engine.test.ts`에 신규 경계값 테스트 T16~T22를 추가하고 `npm run test`를 실행해 총 22/22 PASS를 증명하라.
4. `src/lib/parsers/registryVision.ts`에 `preservationRegDate`, `landBuildingOwnerMismatch`, `shareTransferEvents` 추출 필드를 추가하고, `src/lib/ai/defenseKit.ts`에 결과 유형 3분화 및 도정법 제122조 근거 매도인 확인서를 반영하라.
```