# 00. 《물딱지검사기》 안티그래비티(Antigravity) 마스터 실행 가이드

> **문서 버전:** v1.0 (2026-12-20 확정판)  
> **서비스 범위:** 대한민국 서울특별시 25개 자치구 한정  
> **대상 독자:** 구글 안티그래비티(Antigravity) 코딩 에이전트 및 프로젝트 오너  
> **목적:** 에이전트가 도메인 추측, 가짜 API 생성, 법령 환각 없이 Phase 1(유료 MVP)부터 Phase 2(자동화·확장)까지 일관된 엔터프라이즈 품질로 즉시 구현할 수 있도록 최상위 아키텍처 원칙과 문서 읽는 순서를 정의한다.

---

## 1. 문서 패키지 구성 (10-File Spec Bundle)

프로젝트 루트의 `docs/` 폴더에 본 파일 묶음을 배치하고, 모든 작업 전 아래 지도를 기준으로 해당 문서를 참조한다.

| 파일명 | 핵심 내용 | Antigravity 필수 참조 시점 |
| :--- | :--- | :--- |
| `00_ANTIGRAVITY_MASTER_GUIDE.md` | 전체 아키텍처 불변 원칙, ADR(방향 전환 기록), 코딩 규칙 | **모든 Task 시작 전 필독** |
| `01_PRD_BUSINESS_AND_LEGAL_GUARDRAILS.md` | 타깃 페르소나, 가격·퍼널, 변호사법·개인정보법 가드레일, 금지어 필터 | Task 5, Task 6, Task 7 |
| `02_SEOUL_LEGAL_4TIER_AND_API_ARCHITECTURE.md` | 서울 4계층 정비사업 법령·5대 부칙, 건축HUB·브이월드·국가법령 API 명세 | Task 2, Task 3, Task 8 |
| `03_DATABASE_SCHEMA_AND_SEED_SPEC.md` | Supabase PostgreSQL+PostGIS 전체 SQL DDL, RLS, 서울 핵심 구역 시드 | Task 1, Task 3, Task 10 |
| `04_PDF_PARSING_AND_RULE_ENGINE_SPEC.md` | 로컬 PII 마스킹, Vision 취소선 파서, 14대 결정론적 룰셋, Stage 3 방어키트 | Task 2, Task 4, Task 5 |
| `05_UI_UX_DESIGN_SYSTEM_AND_SCREEN_SPECS.md` | 디자인 토큰, 전체 라우트별 와이어프레임, 상태 전이, 한국어 UX 카피 | Task 6, Task 10, Task 12 |
| `06_PAYMENT_ADAPTER_AND_SECURITY_SPEC.md` | 초기비용 0원 Payment Adapter(래피드→포트원 V2), 보안·페이월 강제 설계 | Task 7, Task 11 |
| `07_SYNC_PIPELINE_AND_SOLO_OPS_PLAYBOOK.md` | 일일 법령 Diff, 목요일 서울시보 크롤링, 1인 운영 런북, 4주 검증 플랜 | Task 8, Task 9, Task 10 |
| `08_ANTIGRAVITY_EXECUTION_TASKS_AND_QA.md` | 전체 디렉토리 트리, `.env.local`, Task 1~12 티켓(DoD), 15개 단위테스트 | **전체 개발 진행 관리** |
| `09_COPY_PASTE_KICKOFF_PROMPTS.md` | 안티그래비티에 단계별로 복사해 넣는 실전 작업 지시 프롬프트 모음 | 사용자가 IDE 실행 시 사용 |

---

## 2. 아키텍처 핵심 불변 원칙 (Non-Negotiable Engineering Laws)

안티그래비티는 어떤 티켓을 구현하든 아래 6가지 원칙을 절대 위반해서는 안 된다.

1. **Neuro-Symbolic Strict Separation (추출은 AI, 판정은 순수 코드):**
   - 등기부등본 PDF의 비정형 텍스트·취소선(말소선) 판독과 Stage 3 방어 키트 문구 생성에만 LLM을 사용한다.
   - **R01~R14 현금청산·물딱지 판정과 날짜·면적 비교는 100% 결정론적 순수 TypeScript 함수(`src/lib/rules/engine.ts`)**로만 수행한다.
   - LLM이 Stage 2에서 확정된 `Severity (RED / ORANGE / YELLOW / PASS)`를 임의로 완화하거나 변경하는 경로는 코드 레벨에서 원천 차단한다.
2. **No RAG for Legal Cutoff Decisions (법전 벡터 검색 판정 금지):**
   - 법령 PDF를 임베딩해 RAG로 "입주권이 나오나요?"를 묻는 구조를 절대 작성하지 않는다.
   - 모든 기준일(`1989-01-24`, `2003-12-30`, `2008-07-30`, `2010-07-15`, `2022-01-28`, 구역별 자치구 추천일 소급)은 코드 상수와 정규화 DB 컬럼(`DATE`)의 직접 비교로 처리한다.
3. **Zero-PII Storage (개인정보 서버 비저장):**
   - 사용자가 업로드하는 등기부등본 PDF의 소유자 실명과 주민등록번호(뒷자리 포함)는 **반드시 브라우저(클라이언트) 메모리 내에서 Canvas 마스킹**한 뒤 서버로 전송한다.
   - 서버 디스크, Supabase Storage, 로그, DB 어떤 곳에도 원본 PDF와 마스킹 전 이미지를 저장하지 않는다.
4. **Server-Side Paywall Enforcement (클라이언트 블러 꼼수 금지):**
   - `audit_reports.is_unlocked === false` 상태에서는 백엔드 API가 상세 `rule_results_json` 텍스트와 `defense_kit_json`(방어 특약·구청 전화 대본)을 클라이언트에 절대 내려주지 않는다.
   - 잠금 상태에서는 오직 `overall_grade`, `red_count`, `orange_count`, `yellow_count`, `pass_count`, 그리고 블러용 더미/요약 라벨만 반환한다.
5. **Hard Legal Disclaimer Filter (단정 표현 출력 금지):**
   - 모든 리포트와 LLM 출력물은 `sanitizeLegalDisclaimer()`를 통과해야 하며, `"100% 입주권"`, `"안전하게 계약"`, `"법적 보장"` 등의 표현이 발견되면 즉시 표준 면책 표현으로 치환한다.
6. **Korean-First Production Polish (한국어 전용 실전 UI):**
   - 모든 UI 레이블, 에러 메시지, 리포트 문구, 특약 조항, 구청 전화 대본은 자연스럽고 신뢰감 있는 한국어로 작성한다. 영문 변수명이나 개발자 용어가 유저 화면에 노출되어서는 안 된다.

---

## 3. 확정된 아키텍처 의사결정 기록 (ADR: Architecture Decision Records)

인터넷 실사 및 한국 실전 시장 검증을 통해 확정된 5대 설계 결단이다. 구현 중 임의로 되돌리지 않는다.

### ADR-001: 결제 시스템 — 초기비용 0원 2단계 Payment Adapter 패턴
- **배경:** 토스페이먼츠 등 국내 PG 직접 계약 시 초기 가입비 22~30만 원 + 보증보험 + 3~5일 심사 장벽이 존재하며, 글로벌 MoR(Polar/Paddle)은 달러 청구로 한국 부동산 B2C 고객의 결제 이탈을 유발한다.
- **결정:** `PaymentProvider` 추상화 인터페이스를 구축한다.
  - **Phase 1 (런칭 즉시, 초기비용 0원):** **래피드(Latpeed)** 무료 플랜 연동(원화 카드·카카오페이·네이버페이 지원, Webhook 기반 자동 리포트 잠금 해제).
  - **Phase 2 (유료 결제 20건 검증 후, 가입비 0원):** **포트원(PortOne V2) 추천패키지**로 가입비 면제 인앱 결제(카카오페이·카드)로 환경변수 1줄 전환.

### ADR-002: 건축물대장 확보 — 건축HUB Open API 자동 조회 + Smart Fallback
- **배경:** 유저에게 등기부등본과 건축물대장 PDF 2장을 모두 떼오게 하면 모바일/데스크탑 이탈률이 급증한다.
- **결정:** 국토교통부 **`건축HUB_건축물대장정보 서비스`(공공데이터포털 `15134735`)** 무료 Open API로 지번·동호수 입력 즉시 표제부·전유부·위반건축물·사용승인일·주용도를 자동 조회한다. 단, API가 월간 갱신이며 비정형 `변동사항` 텍스트가 누락될 수 있으므로 API 장애·2003년 전후 전환 의심 구축·초신축의 경우에만 건축물대장 PDF 보조 업로드를 활성화한다.

### ADR-003: 서울 정비구역·기준일 SSOT — 서울시보(매주 목) 직수집 DB
- **배경:** 브이월드 토지이용계획은 월간/분기 갱신이며, 2026년 서울시는 권리산정기준일을 **자치구 추천일로 소급 고시**하고, 사업구역 내 **지목상 '도로(사도)' 필지**에 핀셋 토허제를 지정하고 있다.
- **결정:** 브이월드는 `PNU(필지고유번호)`·`지목`·`면적` 조회용으로만 사용하고, 구역·기준일·토허제의 단일 진실 원천(SSOT)은 Supabase `seoul_zones` 테이블(초기 서울 핵심 구역 시딩 + 매주 목요일 서울시보 PDF 크롤링 → `AI_DRAFT` → 운영자 1클릭 `VERIFIED`)로 운용한다.

### ADR-004: 2025~2026 서울 신규 법령 반영 — 4대 법률 축 + 사도 토허제
- **결정:** 기존 도정법·소규모주택정비법·공공주택특별법에 더해 **2025.02 시행 `도심 복합개발 지원에 관한 법률`(민간 도심복합)**을 4번째 법률 축으로 반영하고, 지목 `'도'`(도로) 입력 시 즉시 `RED` 경보를 띄우는 사도 토허제 룰을 `R04`에 내장한다.

### ADR-005: 서울특별시 25개 자치구 100% 한정
- **결정:** 경기도·인천·지방 주소 입력 시 불완전한 조례로 오판하지 않도록 PNU 앞 2자리(`11`)를 검증해 서울 외 지역은 즉시 안내 메시지("현재 서울특별시 25개 자치구 전용 서비스입니다")로 차단한다.

---

## 4. 글로벌 코딩 컨벤션 (Antigravity Rules)

- **언어/프레임워크:** TypeScript 5.x (`strict: true`, `noUncheckedIndexedAccess: true`), Next.js 15 App Router, React 19, Tailwind CSS v4 (또는 v3.4+).
- **유효성 검증:** 모든 API Route 입력값과 LLM Structured Output 응답은 `zod` 스키마로 런타임 검증한다.
- **에러 핸들링:** 외부 공공 API 호출은 반드시 5초 `AbortController` 타임아웃과 구조화된 `Result<T, E>` 패턴을 적용해 UI가 흰 화면(Crash)으로 죽지 않도록 한다.
- **시간/날짜 처리:** 모든 법령 기준일 비교는 타임존 오차를 없애기 위해 UTC 자정 기준 `YYYY-MM-DD` 문자열 비교 또는 명시적 `parseKstDate()` 유틸리티만 사용한다.
- **테스트 게이트:** `src/lib/rules/engine.ts`를 수정할 때마다 `npm run test`를 실행해 15개 경계값 단위 테스트(`T01`~`T15`)가 100% PASS해야만 완료로 간주한다.
