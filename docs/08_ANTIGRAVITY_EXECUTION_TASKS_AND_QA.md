# 08. 안티그래비티(Antigravity) 실행 티켓, 폴더 구조 & 15대 QA 명세

---

## 1. 전체 프로젝트 디렉토리 트리

```text
multtakji-scanner/
├── docs/                                    # 본 10개 스펙 마크다운 파일 묶음
├── .github/workflows/
│   └── seoul-gazette-sync.yml               # Phase 2: 매주 목 서울시보 크롤러
├── supabase/
│   ├── migrations/
│   │   └── 0001_initial_schema.sql
│   └── seed/
│       └── seoul_zones_seed.json
├── src/
│   ├── app/
│   │   ├── layout.tsx                       # Pretendard 폰트, 메타데이터, 글로벌 헤더/푸터
│   │   ├── page.tsx                         # 랜딩 & 무료 지번 1차 조회
│   │   ├── inspect/new/page.tsx             # 등기부 로컬 마스킹 업로드 & 3문항
│   │   ├── report/[id]/page.tsx             # 결제 게이트(Locked) & 정밀 X-ray(Unlocked)
│   │   ├── compare/page.tsx                 # Phase 2: 3건 비교 대시보드
│   │   ├── admin/sync/page.tsx              # Phase 2: 서울시보·법령 1클릭 승인 어드민
│   │   └── api/
│   │       ├── lookup/route.ts              # 브이월드 PNU + 건축HUB + 구역 무료 1차 조회
│   │       ├── inspect/route.ts             # Vision 파싱 + Sanity Check + Rule Engine + Stage 3
│   │       ├── reports/[id]/route.ts        # 서버 사이드 페이월 강제 리포트 조회
│   │       ├── checkout/route.ts            # PaymentAdapter 세션 생성
│   │       ├── redeem/route.ts              # 리딤 코드 백업 해제
│   │       ├── webhooks/latpeed/route.ts    # Phase 1: 래피드 웹훅
│   │       ├── webhooks/portone/route.ts    # Phase 2: 포트원 V2 웹훅
│   │       └── cron/law-diff/route.ts       # Phase 2: 국가법령 일일 Diff 배치
│   ├── components/
│   │   ├── AddressSearchForm.tsx
│   │   ├── FreeLookupResultCard.tsx
│   │   ├── LocalPdfMaskUploader.tsx         # 브라우저 Canvas PII 마스킹
│   │   ├── BlindSpotQuestions.tsx
│   │   ├── PaywallGateCard.tsx
│   │   ├── TimelineXrayChart.tsx
│   │   ├── RuleResultAccordion.tsx
│   │   ├── DefenseKitCard.tsx
│   │   └── ContributionSimulator.tsx
│   └── lib/
│       ├── supabase/
│       │   ├── client.ts
│       │   └── admin.ts                     # SERVICE_ROLE 전용 서버 클라이언트
│       ├── rules/
│       │   ├── types.ts
│       │   ├── constants.ts
│       │   ├── engine.ts                    # 14대 결정론적 Rule Engine (Pure Function)
│       │   └── engine.test.ts               # 필수 15개 경계값 단위 테스트 (Vitest)
│       ├── parsers/
│       │   ├── maskPiiClient.ts
│       │   ├── registryVision.ts
│       │   └── sanityCheck.ts
│       ├── external/
│       │   ├── vworld.ts
│       │   ├── buildingHub.ts
│       │   └── nationalLaw.ts
│       ├── ai/
│       │   ├── defenseKit.ts
│       │   └── disclaimerFilter.ts
│       └── payment/
│           ├── adapter.ts
│           ├── latpeed.ts
│           └── portone.ts
├── .env.local.example
├── vitest.config.ts
└── package.json
```

---

## 2. 환경변수 명세 (`.env.local.example`)

```env
# 1. Supabase (https://supabase.com)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# 2. 한국 공공 API (전액 무료)
BUILDING_HUB_API_KEY=            # 공공데이터포털 (data.go.kr - 15134735 건축HUB 건축물대장정보)
VWORLD_API_KEY=                  # 브이월드 (vworld.kr 오픈API)
NATIONAL_LAW_OC=                 # 국가법령정보센터 (open.law.go.kr 가입 이메일 ID)

# 3. Vision & Structured LLM
GEMINI_API_KEY=                  # Google AI Studio (https://aistudio.google.com)

# 4. Payment Adapter ('latpeed' | 'portone')
PAYMENT_PROVIDER=latpeed
LATPEED_PRODUCT_SINGLE_URL=      # 래피드 49,000원 상품 결제 URL
LATPEED_PRODUCT_PACK3_URL=       # 래피드 99,000원 상품 결제 URL
LATPEED_WEBHOOK_SECRET=
PORTONE_API_SECRET=              # Phase 2 전환 시 설정
NEXT_PUBLIC_PORTONE_STORE_ID=    # Phase 2 전환 시 설정

# 5. 보안·운영·알림
GUEST_SESSION_SECRET=            # 32바이트 이상 랜덤 문자열
ADMIN_EMAIL_ALLOWLIST=           # 쉼표 구분 운영자 이메일
CRON_SECRET=                     # Vercel Cron Bearer 시크릿
TELEGRAM_BOT_TOKEN=              # Phase 2 법령/고시 경보용
TELEGRAM_CHAT_ID=
```

---

## 3. 안티그래비티 단계별 실행 티켓 (Task 1 ~ Task 12)

에이전트는 반드시 **1~2개 티켓 단위로 구현 → 빌드·테스트 검증 → 다음 티켓 진행** 순서로 작업한다.

### [Phase 1: 유료 MVP 코어 — Task 1 ~ Task 7]

* **Task 1: 워크스페이스 부트스트랩 & Supabase DB 마이그레이션**
  - **목표:** Next.js 15(App Router, TypeScript strict, Tailwind), Vitest, Zod, `@google/genai`, `@supabase/supabase-js`, `lucide-react`, `pdfjs-dist` 설치 및 DB DDL·시드 구축.
  - **생성 파일:** `package.json`, `vitest.config.ts`, `.env.local.example`, `supabase/migrations/0001_initial_schema.sql`, `supabase/seed/seoul_zones_seed.json`, `src/lib/supabase/*`.
  - **DoD:** `npm run build` 성공, SQL 문법 오류 없음, 시드 JSON 스키마 검증 통과.

* **Task 2: 14대 결정론적 Rule Engine & 15개 경계값 단위 테스트**
  - **목표:** `04_PDF_PARSING_AND_RULE_ENGINE_SPEC.md`의 14대 룰셋과 서울 조례 5대 부칙을 순수 TypeScript 함수로 구현하고 15개 테스트 케이스 작성.
  - **생성 파일:** `src/lib/rules/types.ts`, `src/lib/rules/constants.ts`, `src/lib/rules/engine.ts`, `src/lib/rules/engine.test.ts`.
  - **DoD:** `npm run test` 실행 시 아래 **T01~T15 전체 15/15 PASS** (0 warnings, 0 skipped).

* **Task 3: 외부 공공 API 클라이언트(브이월드·건축HUB) & `/api/lookup`**
  - **목표:** 서울 25개구 게이트키퍼(`pnu.startsWith('11')`), 5초 타임아웃, `external_api_cache` DB 캐싱, 건축HUB 장애 시 Smart Fallback 플래그 반환 구현.
  - **생성 파일:** `src/lib/external/vworld.ts`, `src/lib/external/buildingHub.ts`, `src/app/api/lookup/route.ts`.
  - **DoD:** 서울 주소 2건(구역 지정 / 미지정) 및 경기도 주소 1건(400 차단)에 대해 API 단위/통합 테스트 통과 + 모의 타임아웃 시 `requiresManualBuildingLedger: true` 정상 반환.

* **Task 4: 브라우저 로컬 PII 마스킹 업로더 & Vision 취소선 파서**
  - **목표:** 클라이언트 Canvas에서 주민번호·성명 마스킹 → WebP 변환 → 서버 Vision LLM 취소선 구분 파싱 → Regex Sanity Check 구현.
  - **생성 파일:** `src/lib/parsers/maskPiiClient.ts`, `src/components/LocalPdfMaskUploader.tsx`, `src/lib/parsers/registryVision.ts`, `src/lib/parsers/sanityCheck.ts`.
  - **DoD:** PDF 업로드 시 브라우저에서 마스킹 썸네일이 렌더링되며, 취소선 모의 텍스트/JSON에 대한 Sanity Check 단위 테스트 통과.

* **Task 5: Stage 3 방어 키트·금지어 필터 & `/api/inspect` + `/api/reports/[id]`**
  - **목표:** 전체 파이프라인(Vision → Rule Engine → Defense Kit → `sanitizeLegalDisclaimer()` → `audit_reports` 저장)과 서버 사이드 페이월 강제 조회 API 구현.
  - **생성 파일:** `src/lib/ai/disclaimerFilter.ts`, `src/lib/ai/defenseKit.ts`, `src/app/api/inspect/route.ts`, `src/app/api/reports/[id]/route.ts`.
  - **DoD:** `is_unlocked=false` 리포트 조회 시 상세 텍스트·특약이 JSON 응답에 일절 포함되지 않음을 검증하고, 금지어 필터 단위 테스트 통과.

* **Task 6: 핵심 3대 화면 UI/UX 완성 (`/`, `/inspect/new`, `/report/[id]`)**
  - **목표:** `05_UI_UX_DESIGN_SYSTEM_AND_SCREEN_SPECS.md`의 디자인 토큰·와이어프레임·타임라인 X-ray·아코디언·방어 키트 복사·분담금 시뮬레이터 구현.
  - **생성 파일:** `src/app/page.tsx`, `src/app/inspect/new/page.tsx`, `src/app/report/[id]/page.tsx`, `src/components/*`.
  - **DoD:** 모바일(`375px`)과 데스크탑(`1280px`)에서 샘플 주소 조회 → PDF 업로드 → 잠금 화면 → 해제 화면(테스트 플래그)까지 에러 없이 완주, `npm run build` 통과.

* **Task 7: 초기비용 0원 Payment Adapter (래피드 웹훅 + 리딤 코드)**
  - **목표:** `PaymentProvider` 추상화 + `LatpeedProvider` + `/api/checkout` + `/api/webhooks/latpeed` + `/api/redeem` 구현.
  - **생성 파일:** `src/lib/payment/adapter.ts`, `src/lib/payment/latpeed.ts`, `src/app/api/checkout/route.ts`, `src/app/api/webhooks/latpeed/route.ts`, `src/app/api/redeem/route.ts`.
  - **DoD:** 테스트 웹훅 요청 2회 연속 전송 시 멱등하게 1회만 처리되며 `audit_reports.is_unlocked`가 `true`로 전환됨을 확인.

---

### [Phase 2: 자동 동기화, 어드민 & 정식 PG 확장 — Task 8 ~ Task 12]

* **Task 8:** 국가법령정보센터 일일 Diff 배치 (`src/lib/external/nationalLaw.ts`, `/api/cron/law-diff`, 텔레그램 경보).
* **Task 9:** 매주 목요일 서울시보 PDF 크롤러 & `AI_DRAFT` 적재 (`.github/workflows/seoul-gazette-sync.yml` + 크롤링 스크립트).
* **Task 10:** 운영자 1클릭 승인 어드민 대시보드 (`/admin/sync`, 좌측 PDF 뷰어 + 우측 편집 폼 + `VERIFIED` 전환).
* **Task 11:** 포트원 V2 추천패키지 Adapter 활성화 (`src/lib/payment/portone.ts`, `/api/webhooks/portone`, 서버 이중 결제 검증).
* **Task 12:** 3건 비교 패스(`PACK3_99K`) 크레딧 차감 및 `/compare` 나란히 비교 대시보드.

---

## 4. 필수 통과 15개 경계값 단위 테스트 명세 (`src/lib/rules/engine.test.ts`)

| Test ID | 테스트 입력 조건 | 기대 결과 (`ruleId: severity`) | 검증 핵심 |
| :---: | :--- | :---: | :--- |
| **T01** | 신통기획(`rightsCutoffDate: '2026-04-24'`), `constructionStartDate: '2026-04-25'` | `R01: RED` | 기준일 익일(초과) 신축 판별 |
| **T02** | 신통기획(`rightsCutoffDate: '2026-04-24'`), `constructionStartDate: '2026-04-24'` | `R01: ORANGE` | 기준일 당일 경계 오판 방지 |
| **T03** | `hasMultiToVillaConversion: true`, `conversionDate: '2004-01-05'` | `R02: RED` | 2003.12.30 이후 전환 현금청산 |
| **T04** | `hasMultiToVillaConversion: true`, `conversionDate: '2003-10-15'`, `exclusiveAreaM2: 45` | `R02: YELLOW` | 2003 이전 전환 60㎡ 이하 소형 제한 |
| **T05** | `projectLaw: 'PUBLIC_COMPLEX'` (신길15구역 등) | `R03: RED` | 도심복합 우선공급기준일 원칙 경고 |
| **T06** | `landCategory: '도'` (지목상 도로) | `R04: RED` | 2026 서울 사도 토허제·도로지분 경보 |
| **T07** | 투기과열지구 `MOA_TOWN`, `currentStage: 'UNION_OR_TRUST'`, `sellerHoldYears: 4` | `R05: RED` | 모아타운 조합설립 후 양도제한 구분 |
| **T08** | 투기과열지구 `URBAN_REDEV`, `currentStage: 'MGMT_DISPOSAL'`, `sellerHoldYears: 10`, `sellerResideYears: 5` | `R05: ORANGE` | 10년 보유·5년 거주 예외 분기 |
| **T09** | `sellerMultiPropertyConfirmed: 'UNKNOWN'` | `R06: ORANGE` | PDF 사각지대 무조건 경고 트리거 |
| **T10** | `exclusiveUsage: 'NEIGHBORHOOD_FACILITY'` (근린생활시설) | `R08: RED` | 근생빌라 100% 현금청산 경고 |
| **T11** | `exclusiveAreaM2: 0`, `landShareM2: 89.9`, 분할일 `2012-03-01` | `R09: RED` | 서울시 조례 90㎡ 과소필지 경계값 |
| **T12** | `isUnlicensedBuilding: true`, `isRegisteredIn1989Ledger: false` | `R11: RED` | 1989.01.24 무허가('뚜껑') 자격 검증 |
| **T13** | `hasViolationFlag: false`, `isTopFloor: true` (4층 중 401호) | `R14: YELLOW` | 최상층 미적발 징크 불법확장 주의 |
| **T14** | `isToheoje: true`, `toheojeScope: 'ALL'`, `isResidentialPurchase: false` | `R14: RED` | 토허제 구역 갭투자 불가 경고 |
| **T15** | `hasRecentUnverifiedDraftInDong: true` (최근 7일 미검수 고시 존재) | `R14: ORANGE` | 어제 자 신규 고시 미반영 거짓 PASS 차단 |
