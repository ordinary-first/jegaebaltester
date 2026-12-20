# 작업 이력, 의사결정 기록(ADR) & 주의사항 (`WORKLOG_AND_DECISIONS`)

> **목적:** 원격(REMOTE)과 로컬(LOCAL) 에이전트가 번갈아 작업할 때 **변경사항·진행사항·결정사유·주의사항**을 단일 문서에 누적 기록하여 맥락 유실을 0%로 만든다.  
> **작성 규칙:** 새 작업 로그는 항상 **아래 "누적 작업 로그" 최상단**에 역순(최신이 위)으로 추가한다. **비밀키/토큰 원문은 절대 기입 금지.**

---

## 1. 인프라 & 외부 연동 현황 (단일 기준표 — 값 제외, 상태만 기록)

| 구분 | 서비스 / 식별자 | 현재 상태 | 비고 |
| :--- | :--- | :---: | :--- |
| **GitHub** | `ordinary-first/jegaebaltester` (`main`) | **완료** | Vercel 자동 배포 연결됨 |
| **Vercel 프로덕션** | 프로젝트 `jegaebaltester` (`prj_bbCAmx8gza7cBw6jFntlVEqiIovi`)<br>팀 `ordinaryindividuality-6666s-projects` (`team_oOdGXtnDKQ2tUyWaVTf3sKzJ`) | **라이브 (`READY`)** | URL: `https://jegaebaltester.vercel.app`<br>`ssoProtection: null` (공개 접속 허용 완료) |
| **Supabase DB** | 프로젝트 `swcurvexznsnvtcstdgd` (`eu-west-1`)<br>URL: `https://swcurvexznsnvtcstdgd.supabase.co` | **완료** | `0001_initial_schema.sql` + `0002_pricing_v1_1.sql` 원격 적용 완료<br>`seoul_zones` 12개 구역 `VERIFIED` 시드 적재 완료 |
| **Vercel 환경변수 (12종 등록됨)** | `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `VWORLD_API_KEY`, `VWORLD_DOMAIN`, `BUILDING_HUB_API_KEY`, `PAYMENT_PROVIDER`, `GUEST_SESSION_SECRET`, `CRON_SECRET`, `ADMIN_EMAIL_ALLOWLIST` | **완료** | 로컬에서는 `npx vercel env pull .env.local`로 즉시 내려받기 가능 |
| **GitHub Actions Secrets (5종 등록됨)** | `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `APP_BASE_URL` | **완료** | `.github/workflows/seoul-gazette-sync.yml` 연동됨 |
| **래피드(Latpeed) 결제** | `LATPEED_PRODUCT_SINGLE_URL`, `LATPEED_PRODUCT_PACK3_URL`, `LATPEED_PRODUCT_UPGRADE_URL`, `LATPEED_WEBHOOK_SECRET` | **미완료 (로컬 인계)** | `latpeed.com/spaces/0/products/editor?type=link` 에디터 진입 직후 중단됨 |
| **국가법령정보센터** | `NATIONAL_LAW_OC` | **미완료 (로컬 인계)** | `open.law.go.kr` 무료 가입 이메일 ID |
| **텔레그램 경보 (선택)** | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | **미완료 (선택)** | Vercel + GitHub Secrets 양쪽에 등록 필요 |

---

## 2. 누적 작업 로그 (최신 항목을 맨 위에 추가)

### [2026-12-20 | REMOTE] 전체 MVP(Phase 1~2) 구현, 가격 v1.1 패치, Supabase·Vercel 라이브 배포 및 로컬 인수인계 세팅

#### 1) 변경사항 (주요 커밋)
- `c6c7045`: **Phase 1 MVP 전체(Task 1~7)** 구현
  - Next.js 15(App Router, React 19, TypeScript `strict`, Tailwind CSS v4), Vitest, Zod, `@google/genai`, `@supabase/supabase-js`, `lucide-react`, `pdfjs-dist` 초기화.
  - DB DDL(`supabase/migrations/0001_initial_schema.sql`) 및 서울 12개 핵심 구역 시드(`supabase/seed/seoul_zones_seed.json`) 원격 Supabase 실반영.
  - 14대 결정론적 Rule Engine(`src/lib/rules/engine.ts`) + 경계값 테스트 `T01~T15` 15/15 PASS.
  - 브이월드(`vworld.ts`), 건축HUB(`buildingHub.ts`), `/api/lookup`, 브라우저 로컬 Canvas PII 마스킹(`maskPiiClient.ts`), Gemini Vision 취소선 파서(`registryVision.ts`), Sanity Check(`sanityCheck.ts`), Stage 3 방어 키트(`defenseKit.ts`), 금지어 필터(`disclaimerFilter.ts`), 서버 페이월 강제 DTO(`paywallDto.ts`), 핵심 3대 화면(`/`, `/inspect/new`, `/report/[id]`), Payment Adapter(`latpeed.ts`, `portone.ts`, `/api/checkout`, `/api/webhooks/latpeed`, `/api/redeem`).
- `008ea7d`: **Phase 2 전체(Task 8~12)** 구현
  - 국가법령 10개 감시 + Gemini Diff 분류 + 텔레그램 경보(`/api/cron/law-diff`, `vercel.json` 매일 03:00 KST Cron).
  - 서울시보 크롤러(`scripts/sync-seoul-gazette.mjs`) + GitHub Actions(`.github/workflows/seoul-gazette-sync.yml`).
  - 운영자 1클릭 검수 대시보드(`/admin/sync`, 50:50 스플릿 뷰, `ADMIN_EMAIL_ALLOWLIST` + `CRON_SECRET` 인증, 미인가 시 404).
  - 임장 후보 3건 나란히 비교 대시보드(`/compare`, `/api/compare`).
- `eb642a5`: **가격 전략 v1.1 전면 패치** (`docs/10_PRICING_STRATEGY_AND_UNIT_ECONOMICS_v1.1.md` 반영)
  - 원격 DB 제약조건 패치(`0002_pricing_v1_1.sql`: `SINGLE_29K`, `PACK3_59K`, `UPGRADE_30K`, `CARE_99K`).
  - 결제 게이트(`PaywallGateCard.tsx`) 취소선 앵커 + 주력 3건 60일 패스 `59,000원` / 단건 오픈 특가 `29,000원` + 3대 리스크 리버설 배지 반영.
  - 랜딩 최상단 실시간 데이터 신선도 배지 + 리포트 `RED` 적발 시 50% 할인 쿠폰 배너 추가.
  - `vworld.ts`에 `VWORLD_DOMAIN`(`https://jegaebaltester.vercel.app`) 파라미터 추가.

#### 2) 진행사항 (검증 완료)
- `npm run typecheck`: 에러 0건
- `npm run test`: 8개 파일 / **33개 테스트 100% PASS**
- `npm run build`: 16개 라우트 전체 성공
- 실서버 E2E 검증 완료: `/api/lookup`(서울 200 / 경기 400 차단), `/api/inspect` → 원격 Supabase 저장, 잠금 `/api/reports/[id]` 페이월 누출 0건, `/api/redeem`(`DEMO-UNLOCK`) 해제, `/compare`, `/admin/sync`(미인가 404 → 운영자 인증 후 `verifiedZoneCount: 12` 실조회).
- Vercel 프로덕션 배포 `READY` 확인 (`https://jegaebaltester.vercel.app`, 커밋 `eb642a5`).

#### 3) 핵심 결정 사유 (Why)
1. **가격 전략 v1.0(49k/99k) → v1.1(29k/59k/30k) 전환**: `docs/10_PRICING_STRATEGY_AND_UNIT_ECONOMICS_v1.1.md`에 따라 무명 런칭 초기 3만 원 심리적 장벽을 넘지 않으면서(단건 29,000원), 3건 60일 패스(59,000원)로 AOV 44,000원과 광고 CAC(18,000원) 흑자 구조를 동시에 확보.
2. **래피드 상품 유형 `링크형 디지털 상품` 채택**: `기타 상품`은 구매자 3일 내 임의 환불 가능으로 리포트 열람 후 환불 악용 위험이 있음. `링크형 디지털 상품`은 구매 후 고객 취소 불가 규정 적용.
3. **Next.js 15 Route 파일 export 분리**: Next.js 15 App Router 빌드 규칙상 `route.ts`에서 HTTP 핸들러 외 커스텀 함수 export 불가 → `lookupService.ts`, `webhookHandler.ts`로 비즈니스 로직 분리.
4. **세션 쿠키 `Secure` 동적 분기**: `NODE_ENV === 'production'` 고정 시 로컬 `http://localhost` `next start`에서 쿠키가 붙지 않는 문제를 발견해 `req.url.startsWith('https://') || x-forwarded-proto === 'https'`로 분기.
5. **`SUPABASE_URL` 폴백 지원(`src/lib/supabase/admin.ts`)**: 잘못된 셸 환경변수 충돌을 방지하기 위해 `NEXT_PUBLIC_SUPABASE_URL`이 `http`로 시작하지 않을 경우 `SUPABASE_URL`을 참조하도록 방어 로직 추가.
6. **브이월드 `domain` 파라미터 명시**: 브이월드 인증키 발급 시 등록한 도메인(`https://jegaebaltester.vercel.app`)과 일치시켜 `INCORRECT_KEY` 오류를 방지.

#### 4) 주의사항 (다음 에이전트 필독 — Gotchas)
1. **절대 위반 금지 6대 원칙 (`docs/00_ANTIGRAVITY_MASTER_GUIDE.md`)**:
   - R01~R14 판정에 LLM 절대 개입 금지 (`src/lib/rules/engine.ts` 순수 함수 유지).
   - 원본 등기부 PDF·마스킹 전 이미지 서버 전송/저장 금지 (브라우저 Canvas 마스킹 유지).
   - `is_unlocked === false`일 때 API·RSC 응답에 상세 `ruleResults`·`defenseKit` 절대 포함 금지.
   - 모든 출력물 `sanitizeLegalDisclaimer()` 필수 통과.
2. **원격 VM에서 남아 있던 잘못된 환경변수 주의**: 원격 VM의 `NEXT_PUBLIC_SUPABASE_URL` credential에 실수로 키 문자열이 들어간 적이 있었으나, Vercel 환경변수와 `.env.local`에는 정상 URL(`https://swcurvexznsnvtcstdgd.supabase.co`)이 정확히 들어가 있음. 로컬에서 `npx vercel env pull .env.local`로 받으면 정상값이 내려옴.
3. **테스트 리딤 코드(`DEMO-UNLOCK`) 자동 비활성화 조건**: `src/app/api/redeem/route.ts`는 `LATPEED_WEBHOOK_SECRET`이 설정되지 않은 개발/검증 환경에서만 `DEMO-UNLOCK`을 허용함. 실운영에서 `LATPEED_WEBHOOK_SECRET`을 등록하면 `DEMO-UNLOCK`은 자동으로 차단됨.
4. **공공데이터포털 건축HUB 키 인코딩**: `buildingHub.ts`는 `URL.searchParams.set('serviceKey', ...)`를 쓰므로 반드시 **Decoding 키**를 넣어야 함 (현재 Vercel에 64자 Decoding 키 정상 등록됨).
5. **래피드 Free vs Pro 플랜 차이**: 래피드 Free 플랜(월 0원)은 웹훅 미지원, Pro 플랜부터 웹훅 지원. Free로 시작할 경우 결제 완료 시 자동 발송 링크/메시지로 리딤 코드 또는 안내를 제공하고, 추후 Pro/포트원 V2로 전환.

---

## 3. 다음 작업 로그 작성 템플릿 (복사해서 위에 추가)

```markdown
### [YYYY-MM-DD | LOCAL 또는 REMOTE] 작업 제목

#### 1) 변경사항
- (수정 파일 / 커밋 해시 / 추가된 외부 서비스 및 환경변수 키 이름)

#### 2) 진행사항
- 완료:
- 남은 작업:

#### 3) 결정 사유 (Why)
-

#### 4) 주의사항 (Gotchas)
-
```
