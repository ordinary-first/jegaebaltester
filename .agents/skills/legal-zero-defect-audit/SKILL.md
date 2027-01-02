---
name: legal-zero-defect-audit
description: 서울 정비사업 법령·조례·고시·17대 룰·교차검증·구역 시드·1~2단계 UI 법령 문구를 작성·수정·감사할 때 반드시 따르는 무결점 원문 검증 스킬.
---

# 법령 무결점 원문 검증 스킬 (`legal-zero-defect-audit`)

## 언제 활성화하는가?
- `src/lib/rules/` (constants, policies, engine, types) 변경 시
- `src/lib/reports/` (freeLookupSignals, reportModel), `src/lib/external/` (lookupService, buildingHub, nationalLaw), `src/app/api/inspect/` 변경 시
- `supabase/seed/seoul_zones_seed.json` 또는 구역 동기화 스크립트 변경 시
- UI에 법령 기준일·예외 요건·입주권 판정 문구를 추가하거나 수정할 시

## 필수 실행 절차 (6단계 — 생략 금지)

### 1단계: 1차 공식 원문 조회 (블로그·기억·기존 스펙 문서 불신)
- 수정하려는 룰과 관련된 **국가법령정보센터(`law.go.kr`) 현행 본문 조항 + 개정 부칙 전문**을 직접 조회한다.
- 특히 **부칙(경과조치)**의 적용 대상 구역 조건(예: `2010.07.16 이전 기본계획 수립 구역 한정`, `2018.01.24 이전 사업시행인가 신청 구역 한정`, `2026.10 이후 모아통합기획 개편 구역`)을 반드시 확인한다.
- 판례를 인용할 경우 사건번호·선고일자·판시 요지를 대법원(`scourt.go.kr`) 등 1차 근거로 검증한다.

### 2단계: 적대적 반증 매트릭스 점검 (Red-Team Check)
변경 대상 룰을 아래 조합에 강제 대입해 반례(False Positive / False Negative)를 색출한다:
- **6대 사업유형**: `URBAN_REDEV` / `MOA_TOWN` / `PUBLIC_COMPLEX` / `PRIVATE_COMPLEX` / `PROMOTION_DISTRICT` / `NON_REDEV`
- **3대 구역시점**: `isPre20100716OrdinanceZone=true` (구 조례) / 현행 조례 (`2010.07.16~2026.09`) / `2026.10` 이후 개편
- **경계값 3점**: 기준일 `-1일`, `당일(===)`, `+1일` + 기준일 `null`(미고시)
- **비정비사업 격리**: `NON_REDEV` 구역에서 조합원 전용 룰이 오발동하지 않는지 확인
- **API 매핑 누락**: `src/app/api/inspect/route.ts`와 `lookupService.ts`에서 새/기존 플래그가 실제 `RuleInput`까지 끊김 없이 전달되는지 확인

### 3단계: 단일 진실 원천(SSOT) 구현
- 법령 상수는 `src/lib/rules/constants.ts`, 법령 분기 정책은 `src/lib/rules/policies.ts`에만 작성한다.
- `engine.ts`, `freeLookupSignals.ts`, `reportModel.ts`, `buildingHub.ts`, UI 컴포넌트는 모두 `policies.ts`만 import한다.
- `src/lib/rules/` 바깥에 법령 기준일 문자열 리터럴을 절대 하드코딩하지 않는다.

### 4단계: 1:1 법령 추적 매트릭스 동기화
- `docs/legal_audit/LEGAL_TRACEABILITY_MATRIX.md`에서 변경된 룰의 공식 조문 원문·URL·예외·코드 위치를 즉시 갱신한다.
- `docs/02_SEOUL_LEGAL_4TIER_AND_API_ARCHITECTURE.md` 등 기존 스펙 문서와 모순이 생기면 스펙 문서도 함께 정정한다.

### 5단계: 조합 경계값 회귀 테스트 작성
- `src/lib/rules/legalMatrix.test.ts`에 수정된 룰의 긍정·부정 경계값 테스트를 추가한다.

### 6단계: 자동 게이트 4종 전체 통과 (우회 금지)
```bash
npm run verify:legal && npm run typecheck && npm run test && npm run build
```
- Git 커밋/푸시 시 `.githooks/pre-commit`과 `.githooks/pre-push`를 절대 `--no-verify`로 건너뛰지 않는다.
