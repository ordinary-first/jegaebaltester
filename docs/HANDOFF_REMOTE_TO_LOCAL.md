# 원격(REMOTE) → 로컬(LOCAL) 에이전트 인수인계서 (`HANDOFF_REMOTE_TO_LOCAL`)

> **작성 일시:** 2026-12-20  
> **작성 환경:** 원격 클라우드 에이전트 (REMOTE)  
> **대상:** 사용자 로컬 PC에서 실행되는 Antigravity 에이전트 (사용자 브라우저 로그인 세션 활용 가능)  
> **저장소:** `https://github.com/ordinary-first/jegaebaltester` (`main` 브랜치)  
> **라이브 서비스 URL:** `https://jegaebaltester.vercel.app`

---

## 1. 로컬 에이전트 즉시 시작용 킥오프 프롬프트 (복사·붙여넣기용)

로컬 Antigravity를 열고 아래 문장을 그대로 붙여넣으면 맥락 유실 없이 즉시 이어서 작업합니다.

```markdown
GitHub 저장소 `ordinary-first/jegaebaltester`를 최신화(`git pull --rebase origin main`)한 뒤,
먼저 `AGENTS.md`, `docs/HANDOFF_REMOTE_TO_LOCAL.md`, `docs/WORKLOG_AND_DECISIONS.md`, `docs/marketing/LATPEED_SALES_COPY_PATCH.md`를 정독하라.

원격 에이전트가 마케팅 OS 12종(`docs/marketing/`)을 GitHub에 동기화하고, 웹사이트 UI 전면 업그레이드(3자 대립 비교표·비식별 적발 아카이브·브랜드 오리진 스토리·PLG 공유/워터마크·페이월 리스크 리버설 3종) 및 서울 정비구역 pSEO(`/zones`, `/zones/[slug]`, `sitemap.ts`, `robots.ts`)까지 Vercel 라이브 배포했다.

이제 로컬 브라우저(이미 로그인된 래피드 세션)로 아래 3개 라이브 상품 편집 화면에 접속해 `docs/marketing/LATPEED_SALES_COPY_PATCH.md` 섹션 2의 상품명과 상세 설명 본문으로 업데이트하고 저장하라:
1. 단건 (`ppAbJ`): https://www.latpeed.com/products/ppAbJ
2. 3건 패스 (`QRaKk`): https://www.latpeed.com/products/QRaKk
3. 7일 업그레이드 (`YnnAR`): https://www.latpeed.com/products/YnnAR

저장 완료 후 실제 공개 페이지 3곳에서 변경된 내용이 정상 노출되는지 확인하고, `docs/WORKLOG_AND_DECISIONS.md` 최상단에 `[YYYY-MM-DD | LOCAL]` 로그를 기록한 뒤 `git push origin main` 하라.
모든 응답은 무조건 한국어로만 작성하라.
```

---

## 2. 현재 상태 요약 (어디까지 끝났는가?)

### 완료된 항목 (다시 할 필요 없음)
- [x] 전체 스펙 문서 11종 GitHub `docs/` 폴더에 보관 (`00`~`09` + `10_PRICING_STRATEGY_AND_UNIT_ECONOMICS_v1.1.md`)
- [x] **마케팅 OS 번들 12종** GitHub `docs/marketing/` (`00`~`05` + `agents/` 6종) 보관 및 공유 완료
- [x] **Phase 1 MVP(Task 1~7) + Phase 2(Task 8~12)** 전체 구현 및 가격 전략 v1.1 반영 완료
- [x] **마케팅 OS 웹사이트 UI 전면 업그레이드 & pSEO 구축 완료**:
  - 3자 대립 비교표, 비식별 적발 아카이브 3건, 브랜드 오리진 스토리, 마스터 카피라이팅 키트 전 퍼널 적용, PLG 카톡·가족 공유 및 워터마크
  - 서울 검증 구역 pSEO (`/zones`, `/zones/[slug]` 6대 블록 + `WebPage`/`FAQPage` JSON-LD + 프리필 조회, `sitemap.ts`, `robots.ts`, `/report/[id]` `noindex`)
  - 래피드 판매사이트 카피 업그레이드 패치 문서(`docs/marketing/LATPEED_SALES_COPY_PATCH.md`) 작성 완료
- [x] **Supabase 원격 DB (`swcurvexznsnvtcstdgd`)**: `0001_initial_schema.sql` + `0002_pricing_v1_1.sql` 적용 완료, `seoul_zones` 12개 서울 핵심 정비구역 `VERIFIED` 시드 적재 완료
- [x] **Vercel 프로덕션 배포 완료**: `https://jegaebaltester.vercel.app` (`READY`, 서울 리전 `icn1`, 공개 접속 허용 `ssoProtection: null`, GitHub `main` 자동 배포 연결)
- [x] **Vercel 환경변수 19종 등록 완료**: 기존 18종 + `LATPEED_WEBHOOK_SECRET`
- [x] **GitHub Actions 시크릿 7종 등록 완료**: `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `APP_BASE_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- [x] **[LOCAL 완료] Task A**: 래피드 Legal-FinTech 썸네일 3종·상세 인포그래픽 제작 및 링크형 디지털 상품 3종 등록 (`ppAbJ`, `QRaKk`, `YnnAR`) → Vercel 연동 완료
- [x] **[LOCAL 완료] Task B**: 국가법령정보센터(`open.law.go.kr`) OPEN API 자동승인 + `Referer` 헤더 보강(`de77f23`) → `/api/cron/law-diff` 10/10 법령·서울시 조례 초기 스냅샷 적재 완료
- [x] **[LOCAL 완료] Task C**: 텔레그램 경보 봇(`@jegaebaltester_alert_bot`) 생성 → Vercel + GitHub Actions Secrets 등록 및 테스트 알림 발송 완료
- [x] **[LOCAL 완료] Task D**: 라이브 프로덕션(`https://jegaebaltester.vercel.app`) 실전 E2E 검증 완료 (Gemini 모델 `gemini-3.5-flash-lite` 업그레이드 및 리딤 자동 리로드 패치 `faf8e18` 후 전 항목 PASS)
- [x] **[LOCAL 완료] 브이월드·건축HUB 실연동 보강**: 서울 리전(`icn1`) 전환 및 5개 실주소 100% 라이브 검증 완료 (`a15314e`)
- [x] **[LOCAL 완료] A+B 하이브리드 결제 해제 완성**: 래피드 상품 3종 공식 Webhook 연동(12/27까지 자동 해제) + `/admin/sync` 1클릭 수동 승인 UI(12/27 이후 0원 운영) + `DEMO-UNLOCK` 프로덕션 완전 차단 및 6단계 실전 검증 완료 (`b3af7a5`)
- [x] **[LOCAL 완료] 래피드 판매페이지 3종(`ppAbJ`, `QRaKk`, `YnnAR`) 마케팅 OS 카피 동기화**: `docs/marketing/LATPEED_SALES_COPY_PATCH.md` 섹션 2 기준 상품명·상세 본문·`YnnAR` 필수 질문 반영 및 공개 페이지 3곳 정상 노출 검증 완료 (기존 썸네일·인포그래픽 이미지 유지)
- [x] **[LOCAL 완료] 법률 레드팀 감사 반영 룰 엔진 `v2.0.0` 풀스택 업그레이드**: `docs/11_LEGAL_REDTEAM_AUDIT_AND_V2_RULES_PATCH.md`, `0003_v2_rules_patch.sql`, `R01~R17` + `T01~T22`, Vision 3필드, Stage 3 결과 3분화·도정법 제122조 확인서, `/inspect/new` 조건부 Q5 및 `/report/[id]` 3분화 배지 연동, `.github/workflows/ci.yml` 추가 완료
- [x] **[REMOTE 완료] v2.1 인적 리스크 '듀얼 실드(Dual-Shield)' & 초보자 UX 업그레이드**: `docs/12_HUMAN_RISK_DUAL_SHIELD_UX_SPEC.md`, `0004_v2_1_dual_shield.sql`, 룰 엔진 `v2.1.0` (`PASS` 폐기 → `PROPERTY_CLEAR`, T01~T23), `PATCH /api/reports/[id]/checklist`, 신규 UX 4종(`MultiOwnerStoryCard`, `DualShieldHeader`, `KakaoRequestGenerator`, `LieDetectorGuide`), 페이월 2단계 가치 스태킹 및 쉬운 말 번역표 전면 통합 완료

### 남은 작업 (운영자 확인 필요)
- [ ] **[진행 중] 원격 Supabase DB(`swcurvexznsnvtcstdgd`)에 `supabase/migrations/0003_v2_rules_patch.sql` 및 `supabase/migrations/0004_v2_1_dual_shield.sql` 적용** (브라우저 Supabase 로그인 후 SQL Editor 실행 — 적용 전에도 앱은 무중단 하위 호환으로 정상 동작함)
- [ ] **[운영자 직접]** 유료 결제 실제 개시 전 래피드 스페이스 설정(`https://www.latpeed.com/spaces/0/setting`)에서 **입금 계좌·판매자 정보 등록** 및 월 판매 한도(기본 10만 원) 상향

---

## 3. 로컬 환경 빠른 세팅 명령어 (최초 1회)

```bash
git clone https://github.com/ordinary-first/jegaebaltester.git
cd jegaebaltester
npm install

# Vercel에 이미 등록된 12종 환경변수를 로컬 .env.local로 1초 만에 동기화
npx vercel link --project jegaebaltester
npx vercel env pull .env.local

# 정상 동작 확인
npm run typecheck && npm run test
```

---

## 4. 로컬 에이전트가 수행할 남은 작업 (Task A ~ E)

### Task A. 래피드(Latpeed) 상품 썸네일·상세 이미지 제작 & 상품 3종 등록 (최우선)
- **목표:** 사용자 대신 고신뢰 Legal-FinTech X-ray 스타일의 상품 썸네일(정사각형 1:1) 및 상세 안내 이미지를 생성하고, 로그인된 브라우저로 래피드(`https://latpeed.com/spaces/0/products/editor?type=link`)에서 **`링크형 디지털 상품`** 3종을 등록한다.
- **반드시 준수할 법적 가드레일 (`docs/01_PRD_BUSINESS_AND_LEGAL_GUARDRAILS.md`):**
  - 상품 이미지·설명에 `"100% 입주권"`, `"법적 보장"`, `"안전하게 계약"` 등 단정 표현 절대 금지.
  - `'공개 법령·서울시보 고시·공부 자동 대조 소프트웨어'` 포지셔닝 유지.
- **등록할 v1.1 상품 3종 스펙 (`docs/10_PRICING_STRATEGY_AND_UNIT_ECONOMICS_v1.1.md`):**
  1. **입문 단건 (`SINGLE_29K`)**
     - 상품명: `물딱지검사기 단건 정밀 X-ray 리포트 (오픈 특가)`
     - 정가(취소선): `49,000원` → 판매가: **`29,000원`**
     - 발송 링크: `https://jegaebaltester.vercel.app`
     - 고객 수집 정보(필수 질문 1개): `검사하신 리포트 ID 또는 서울 지번 주소 (예: 영등포구 신길동 113-5)`
  2. **★ 주력 3건 60일 패스 (`PACK3_59K`)**
     - 상품명: `물딱지검사기 임장 후보 3건 60일 패스 (건당 19,667원)`
     - 정가(취소선): `99,000원` → 판매가: **`59,000원`**
     - 발송 링크: `https://jegaebaltester.vercel.app/compare`
     - 고객 수집 정보: 위와 동일
  3. **7일 내 차액 업그레이드 (`UPGRADE_30K`)**
     - 상품명: `물딱지검사기 3건 패스 차액 업그레이드 (2건 추가)`
     - 판매가: **`30,000원`**
     - 발송 링크: `https://jegaebaltester.vercel.app/compare`
- **완료 후 Vercel 환경변수 등록:**
  - 생성된 상품 결제 페이지 URL 3개를 Vercel 프로젝트(`jegaebaltester`)에 등록:
    - `LATPEED_PRODUCT_SINGLE_URL`
    - `LATPEED_PRODUCT_PACK3_URL`
    - `LATPEED_PRODUCT_UPGRADE_URL`
  - *(래피드 Pro 플랜 사용 시)* 웹훅 URL `https://jegaebaltester.vercel.app/api/webhooks/latpeed` 등록 후 시크릿을 `LATPEED_WEBHOOK_SECRET`에 등록. *(주의: `LATPEED_WEBHOOK_SECRET`을 등록하면 테스트용 `DEMO-UNLOCK` 코드는 보안상 자동 비활성화됨.)*

### Task B. 국가법령정보센터(`open.law.go.kr`) OC 연결 (Phase 2 일일 법령 Diff 배치)
- `https://open.law.go.kr`에서 무료 API 신청(가입 이메일 ID가 `OC` 파라미터) → Vercel 환경변수 `NATIONAL_LAW_OC`에 등록.
- 등록 후 `GET https://jegaebaltester.vercel.app/api/cron/law-diff` (`Authorization: Bearer <CRON_SECRET>`) 호출해 10개 법령·서울시 조례 초기 스냅샷이 Supabase `legal_provisions`에 정상 적재되는지 확인.

### Task C. 텔레그램 운영자 경보 봇 연결 (선택)
- 텔레그램 `@BotFather`에서 봇 생성 후 토큰과 채팅 ID 확보.
- Vercel 환경변수 **및** GitHub Actions 시크릿(`gh secret set`) 양쪽에 `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` 등록.

### Task D. 프로덕션 라이브 실전 E2E 검증 (`https://jegaebaltester.vercel.app`)
1. Vercel 재배포(`READY` 확인) 후 라이브 사이트 접속.
2. **실제 서울 주소 조회 검증**:
   - 영등포구 신길동 113-5 (401호) → 브이월드 실제 PNU·지목 + 건축HUB 실제 표제부/전유부 + Supabase `seoul_zones` 조회 확인.
   - 경기도 분당구 주소 → `400 SEOUL_ONLY_SUPPORTED` 차단 배너 확인.
3. **실제 등기부등본 PDF 로컬 마스킹 & Gemini Vision 검증**:
   - `/inspect/new`에서 테스트 PDF 업로드 → 브라우저 Canvas 검정 마스킹 미리보기 확인 → Gemini Vision 취소선 파싱 → 14대 판정 → 결제 게이트(`/report/[id]`) → 래피드 결제 링크 정상 이동 확인.
4. **`/compare` 및 `/admin/sync` 동작 확인**:
   - `/admin/sync`에 운영자 이메일(`ordinaryindividuality@gmail.com`) + `CRON_SECRET` 로그인 → 검증 구역 12곳 정상 표시 확인.

### Task E. 원격 환경과 맥락 동기화 마무리 (필수!)
- 위 작업이 끝나면 반드시:
  1. `docs/WORKLOG_AND_DECISIONS.md` 최상단에 `[YYYY-MM-DD | LOCAL]` 섹션으로 **변경사항, 진행사항, 결정 사유, 주의사항**을 상세 기입.
  2. 이 문서(`docs/HANDOFF_REMOTE_TO_LOCAL.md`)의 체크박스를 최신화.
  3. 비밀키·`.env.local`이 포함되지 않았는지 확인 후 `git commit && git push origin main`.
  4. 이후 사용자가 원격 환경으로 돌아오더라도 원격 에이전트가 `git pull` + `docs/WORKLOG_AND_DECISIONS.md`만 읽고 100% 맥락을 이어받을 수 있게 유지.
