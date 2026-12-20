# 09. 안티그래비티(Antigravity) 복사·붙여넣기 실행 프롬프트 모음

> **사용법:** 데스크탑에서 안티그래비티를 열고 프로젝트 루트에 `docs/` 폴더(본 10개 `.md` 파일)를 넣은 뒤, 아래 프롬프트를 **Step 1부터 순서대로 1개씩** 붙여넣어 실행하세요. 한 번에 다 시키지 않고 Step별로 테스트 통과를 확인하며 넘어가야 컨텍스트 붕괴 없이 엔터프라이즈 품질이 나옵니다.

---

## Step 1. 프로젝트 세팅 + DB DDL + 14대 Rule Engine & 15개 테스트 (Task 1~2)

```markdown
너는 지금부터 서울특별시 한정 재개발 빌라 현금청산 진단 서비스 《물딱지검사기》의 수석 풀스택·리걸테크 엔지니어다.
먼저 `docs/00_ANTIGRAVITY_MASTER_GUIDE.md`, `docs/03_DATABASE_SCHEMA_AND_SEED_SPEC.md`, `docs/04_PDF_PARSING_AND_RULE_ENGINE_SPEC.md`, `docs/08_ANTIGRAVITY_EXECUTION_TASKS_AND_QA.md`를 모두 정독하라.

[이번 세션 범위: Task 1 및 Task 2만 완벽히 구현]
1. Next.js 15(App Router, TypeScript strict, Tailwind CSS), Vitest, Zod, `@google/genai`, `@supabase/supabase-js`, `lucide-react`, `pdfjs-dist`로 프로젝트를 초기화하고 `.env.local.example`을 작성하라.
2. `supabase/migrations/0001_initial_schema.sql`과 `supabase/seed/seoul_zones_seed.json`을 문서 스펙 그대로 생성하라.
3. `src/lib/rules/types.ts`, `constants.ts`, `engine.ts`에 14대 결정론적 Rule Engine(R01~R14)과 서울시 도시정비조례 5대 부칙을 순수 함수로 구현하라. (외부 API·LLM 호출 절대 금지)
4. `src/lib/rules/engine.test.ts`에 명세서의 경계값 테스트 T01~T15를 모두 작성하고 `npm run test`를 직접 실행해 15/15 PASS를 증명하라.

모든 출력과 코드 주석·에러 메시지는 한국어로 작성하고, 완료 후 생성 파일 목록과 테스트 실행 결과를 보고하라.
```

---

## Step 2. 외부 공공 API 연동 + 로컬 PII 마스킹 + Vision 취소선 파서 (Task 3~4)

```markdown
`docs/02_SEOUL_LEGAL_4TIER_AND_API_ARCHITECTURE.md`, `docs/04_PDF_PARSING_AND_RULE_ENGINE_SPEC.md`, `docs/08_ANTIGRAVITY_EXECUTION_TASKS_AND_QA.md`를 읽고 **Task 3 및 Task 4**를 구현하라.

[필수 준수 사항]
1. `src/lib/external/vworld.ts`와 `buildingHub.ts`:
   - 19자리 PNU 앞 2자리가 `'11'`(서울특별시)이 아니면 즉시 `400 SEOUL_ONLY_SUPPORTED`로 차단하라.
   - 모든 외부 API 호출은 5초 AbortController 타임아웃과 `external_api_cache` 캐싱을 적용하고, 건축HUB 장애·누락 시 `requiresManualBuildingLedger: true` Smart Fallback을 반환하라.
2. `src/lib/parsers/maskPiiClient.ts` & `src/components/LocalPdfMaskUploader.tsx`:
   - 브라우저 Canvas(200 DPI)에서 주민등록번호와 소유자 성명을 검정 박스로 로컬 마스킹하고 WebP 이미지 배열 + 비식별 숫자 토큰(`nonPiiAuditTokens`)만 반환하라. 원본 PDF는 절대 서버로 전송하지 마라.
3. `src/lib/parsers/registryVision.ts` & `sanityCheck.ts`:
   - 취소선(말소선)이 그어진 근저당·압류는 `activeEncumbrances`에서 제외하되, 말소된 `임차권등기명령`만 `pastLeaseOrderCount`에 카운트하는 시스템 프롬프트와 Zod 스키마를 구현하라.
   - 날짜·대지지분 Regex 교차 검증(`sanityCheck.ts`)의 단위 테스트를 추가하고 `npm run test`로 검증하라.
```

---

## Step 3. Stage 3 방어 키트 + 페이월 API + 핵심 3대 화면 UI/UX (Task 5~6)

```markdown
`docs/01_PRD_BUSINESS_AND_LEGAL_GUARDRAILS.md`, `docs/05_UI_UX_DESIGN_SYSTEM_AND_SCREEN_SPECS.md`, `docs/06_PAYMENT_ADAPTER_AND_SECURITY_SPEC.md`를 읽고 **Task 5 및 Task 6**을 구현하라.

[필수 준수 사항]
1. `src/lib/ai/disclaimerFilter.ts`: 명세서 01번의 금지어 정규식 차단 필터를 구현하고 단위 테스트를 통과시켜라.
2. `src/app/api/reports/[id]/route.ts`: `is_unlocked === false`일 때 서버 레벨에서 상세 판정 내용과 방어 키트를 응답 JSON에서 완전히 제거하라(클라이언트 블러 꼼수 금지).
3. 화면 구현 (`/`, `/inspect/new`, `/report/[id]`):
   - Legal-FinTech X-ray 디자인 토큰(Slate-900, 신호등 4색, tabular-nums)을 적용하고 모바일(375px)·데스크탑(1280px) 반응형을 완성하라.
   - `/`에 즉시 테스트 가능한 샘플 주소 2개(신길동 113-5, 시흥동 869-43) 버튼을 넣고, `/report/[id]`에 타임라인 충돌 X-ray 차트, 14대 아코디언, 계약서 특약 원클릭 복사, 구청 30초 전화 대본, 공사비별 추가분담금 슬라이더 시뮬레이터를 구현하라.
4. 구현 후 `npm run build`와 `npm run test`를 실행해 에러가 없음을 확인하라.
```

---

## Step 4. 초기비용 0원 Payment Adapter — 래피드 연동 (Task 7)

```markdown
`docs/06_PAYMENT_ADAPTER_AND_SECURITY_SPEC.md`를 읽고 **Task 7**을 구현하라.

1. `src/lib/payment/adapter.ts`에 `PaymentProvider` 인터페이스를 정의하고, `latpeed.ts`에 초기비용 0원 래피드 연동을 구현하라. (추후 `PORTONE_V2`로 환경변수 1줄 전환 가능하도록 설계)
2. `/api/checkout`, `/api/webhooks/latpeed`, `/api/redeem`을 구현하라.
3. 웹훅은 `external_tx_id` 기준 멱등성(Idempotency)을 보장하고, 결제 확인 시 `orders.status = 'PAID'`와 `audit_reports.is_unlocked = true`를 원자적으로 갱신하라.
4. 결제 버튼 상단에 필수 면책·청약철회 제한 동의 체크박스를 연결하고, 모의 웹훅 호출 테스트로 잠금 해제가 정상 동작함을 검증하라.
```

---

## Step 5. Phase 2 자동 동기화, 어드민 & 포트원 확장 (Task 8~12 — MVP 검증 후 실행)

```markdown
`docs/07_SYNC_PIPELINE_AND_SOLO_OPS_PLAYBOOK.md`와 `docs/08_ANTIGRAVITY_EXECUTION_TASKS_AND_QA.md`의 Phase 2(Task 8~12)를 순서대로 구현하라.
1. Task 8: 국가법령정보센터 Open API 일일 Diff 배치(`/api/cron/law-diff`) + 텔레그램 경보.
2. Task 9: 매주 목요일 서울시보 고시 PDF 크롤링 및 `AI_DRAFT` 적재 스크립트 + GitHub Actions 워크플로우.
3. Task 10: `/admin/sync` 운영자 1클릭 검수 대시보드 (좌측 원문 PDF 뷰어 + 우측 `seoul_zones` 폼 + `VERIFIED` 전환).
4. Task 11~12: `src/lib/payment/portone.ts`(포트원 V2 추천패키지 서버 이중 검증) 및 `/compare`(임장 후보 3건 비교 대시보드).
```
