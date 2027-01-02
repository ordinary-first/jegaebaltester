---
description: 한국어 전용 응답 규칙, 원격↔로컬 양방향 맥락 동기화, 그리고 법령 무결점 검증 불변 프로토콜
---

# 1. 언어 규칙 (절대 준수)

- 사용자와의 모든 대화, 설명, 안내, 요약, 질문은 **무조건 한국어로만** 작성한다.
- 코드 식별자, 파일 경로, CLI 명령어, 고유한 기술 용어를 제외하고 영어 문장이나 영어 설명을 섞지 않는다.

---

# 2. 원격 ↔ 로컬 양방향 맥락 동기화 규칙 (Cross-Environment Sync)

이 저장소(`ordinary-first/jegaebaltester`)는 **원격 클라우드 에이전트(REMOTE)**와 **사용자 PC 로컬 에이전트(LOCAL)**가 번갈아 협업한다. 맥락이 절대 끊어지지 않도록 모든 에이전트는 아래 절차를 의무적으로 준수한다.

## 2.1 세션 시작 시 필수 절차
1. `git fetch origin && git pull --rebase origin main`으로 최신 변경사항을 먼저 받는다.
2. 아래 4개 핵심 문서를 순서대로 읽고 현재 상태와 불변 원칙을 파악한다:
   - `docs/HANDOFF_REMOTE_TO_LOCAL.md` (최신 인수인계 현황 및 남은 할 일)
   - `docs/WORKLOG_AND_DECISIONS.md` (누적 작업 이력, 의사결정 사유, 주의사항)
   - `docs/legal_audit/LEGAL_TRACEABILITY_MATRIX.md` (17대 룰 + X01~X04 1차 법령 원문 추적 기준표)
   - `docs/00_ANTIGRAVITY_MASTER_GUIDE.md` 및 `docs/10_PRICING_STRATEGY_AND_UNIT_ECONOMICS_v1.1.md`
3. 추가 스펙이 필요하면 `docs/01`~`docs/09`의 해당 문서를 참조하되, **법령·조례 기준은 반드시 제3장(1차 법령 원문 원칙)을 최우선**으로 삼는다.

## 2.2 작업 종료 / 핸드오프 시 필수 절차
1. 작업한 코드·설정이 있다면 반드시 아래 4종 검증 게이트 통과를 확인한다:
   - `npm run verify:legal` (5대 법령 무결성 정적 가드)
   - `npm run typecheck` (TypeScript strict 0건)
   - `npm run test` (17대 룰·조합 매트릭스 포함 전체 PASS)
   - `npm run build` (라우트·컴포넌트·룰 변경 시 Next.js 프로덕션 빌드 통과)
2. `docs/WORKLOG_AND_DECISIONS.md` 최상단 로그 섹션에 아래 5가지를 빠짐없이 기록한다:
   - **환경 태그 및 일시** (`[YYYY-MM-DD | LOCAL]` 또는 `[YYYY-MM-DD | REMOTE]`)
   - **변경사항** (수정한 파일, 추가한 외부 연동/환경변수 *이름만*, 배포 URL)
   - **진행사항** (완료한 항목 / 진행 중 / 다음 남은 항목)
   - **결정 사유 (Why)** (왜 그렇게 선택했는지, 대안 대비 근거)
   - **주의사항 (Gotchas)** (다음 에이전트가 밟으면 안 되는 함정·제약)
3. 필요 시 `docs/HANDOFF_REMOTE_TO_LOCAL.md`의 체크박스 상태를 최신으로 갱신한다.
4. `.env`, `.env*.local` 및 **어떤 API 키·토큰·비밀값도 커밋되지 않았음을 확인**한 뒤 `git push origin main`으로 GitHub에 반영한다. (`.githooks/pre-commit` 및 `.githooks/pre-push` 자동 검증을 절대 `--no-verify`로 우회 금지!)
5. 환경변수 동기화 원칙: 실제 비밀값은 GitHub에 절대 올리지 않고 **Vercel 프로젝트(`jegaebaltester`) 환경변수**를 단일 진실 원천으로 관리한다. 로컬에서는 `npx vercel env pull .env.local`로 내려받아 사용한다.

---

# 3. 법령 무결점 검증 불변 프로토콜 (Zero-Hallucination Legal Protocol — 절대 준수)

본 서비스의 핵심 신뢰는 법령·조례·고시 판정의 무결성이다. 어느 환경·컴퓨터·세션에서 작업하든 아래 6대 원칙을 **단 하나의 예외도 없이** 강제한다.

1. **1차 공식 원문 최우선 원칙 (블로그·기억·기존 스펙 문서 맹신 금지)**
   - 법령·조례·시행령·판례 조건을 새로 작성하거나 수정할 때는 반드시 **국가법령정보센터(`law.go.kr`) 현행 조문·부칙 전문, 대법원(`scourt.go.kr`), 서울시 공식 고시(`seoul.go.kr`)**를 직접 조회·확인한다.
   - 과거 스펙 문서(`docs/02` 등)나 기존 코드·테스트가 현행 원문과 충돌하면 **무조건 현행 원문이 정답**이며, 스펙 문서와 기존 테스트까지 함께 정정한다.
2. **단일 진실 원천(SSOT) 강제**
   - 모든 법령 기준일 상수는 `src/lib/rules/constants.ts`, 모든 사업유형·구역시점별 법령 정책 분기(`resolveCutoffComparisonPolicy`, `resolveConversionPolicy`, `resolveTransferRestrictionPolicy`, `resolveReWinningPolicy` 등)는 `src/lib/rules/policies.ts` **단 1곳**에만 정의한다.
   - `freeLookupSignals.ts`, `reportModel.ts`, `buildingHub.ts`, `lookupService.ts`, `api/inspect/route.ts`, UI 컴포넌트 등 `src/lib/rules/` 바깥 파일에 법령 기준일 리터럴(`2003-12-30` 등)이나 판정 조건을 중복 하드코딩하는 것을 엄격히 금지한다. (`npm run verify:legal`에서 위반 시 자동 차단)
3. **적대적 반증 감사 의무화 (Red-Team First)**
   - 법령 로직을 수정하거나 추가할 때는 "맞는지 확인"이 아니라 **"틀린 반례를 찾아내는 적대적 검증"**을 수행한다.
   - 반드시 **`6대 사업유형(URBAN_REDEV · MOA_TOWN · PUBLIC_COMPLEX · PRIVATE_COMPLEX · PROMOTION_DISTRICT · NON_REDEV) × 3대 구역시점(2010.7.16 구 조례 / 현행 조례 / 2026.10 개편)`** 매트릭스에 대입해 False Positive(정상 매물 과잉 탈락)와 False Negative(물딱지 누락)를 모두 점검한다.
4. **추적 매트릭스 동기화 의무화**
   - R01~R17 또는 X01~X04의 판정 조건·예외·법조문 인용을 변경한 경우, 반드시 같은 커밋 안에서 `docs/legal_audit/LEGAL_TRACEABILITY_MATRIX.md`를 갱신한다.
5. **조합 경계값 회귀 테스트 추가 의무화**
   - 법령 수정·버그 수정 시 반드시 `src/lib/rules/legalMatrix.test.ts`에 `(기준일 -1일 / 당일 / +1일)` 경계값 테스트와 부정 회귀 테스트(예: "현행 구역에 구 조례 2003.12.30 오적용 금지")를 추가한다.
6. **Git 훅 및 CI 우회 절대 금지**
   - 어떤 상황에서도 `git commit --no-verify` 또는 `git push --no-verify`를 사용하지 않는다.
   - 법령·룰 관련 작업을 시작할 때는 프로젝트 전용 스킬 `.agents/skills/legal-zero-defect-audit/SKILL.md`를 반드시 먼저 읽고 절차를 따른다.
