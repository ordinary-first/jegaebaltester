# 원격(REMOTE) → 로컬(LOCAL) 에이전트 인수인계서 (`HANDOFF_REMOTE_TO_LOCAL`)

> **작성 일시:** 2026-12-26  
> **작성 환경:** 원격 클라우드 에이전트 (REMOTE)  
> **대상:** 사용자 로컬 PC에서 실행되는 Antigravity 에이전트 (사용자 브라우저 로그인 세션 활용 가능)  
> **저장소:** `https://github.com/ordinary-first/jegaebaltester` (`main` 브랜치)  
> **라이브 서비스 URL:** `https://jegaebaltester.vercel.app`

---

## 1. 로컬 에이전트 즉시 시작용 킥오프 프롬프트 (복사·붙여넣기용)

로컬 Antigravity를 열고 아래 문장을 그대로 붙여넣으면 맥락 유실 없이 즉시 이어서 작업합니다.

```markdown
GitHub 저장소 `ordinary-first/jegaebaltester`를 최신화(`git pull --rebase origin main`)한 뒤,
먼저 `AGENTS.md`, `docs/HANDOFF_REMOTE_TO_LOCAL.md`, `docs/WORKLOG_AND_DECISIONS.md`를 정독하라.

원격 에이전트가 검색자산(SEO) 자동화 풀패키지를 라이브 배포 완료했다:
- 온사이트 SSG 가이드 10편 (`/guides`, `/guides/[slug]` 10개 + `Article`/`BreadcrumbList` JSON-LD)
- 표준 RSS 2.0 (`/rss.xml`, 61개 항목) & 확장 Sitemap (`/sitemap.xml`, 66개 URL) & `/robots.txt`
- IndexNow 공개 키 파일 + `POST /api/cron/indexnow` + GitHub Actions 자동 색인 연동 + 최초 66개 URL 제출 완료
- `src/app/layout.tsx`에 `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` / `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` 메타 태그 자동 삽입 지원

이제 로컬 브라우저(이미 로그인된 네이버·구글·Vercel 세션)로 아래 3단계를 순서대로 실행하라:
1. **네이버 서치어드바이저 (`https://searchadvisor.naver.com`)**:
   - 웹마스터 도구에 `https://jegaebaltester.vercel.app` 사이트 등록 → HTML 메타 태그(`naver-site-verification`)의 `content` 값 추출.
2. **구글 서치콘솔 (`https://search.google.com/search-console`)**:
   - URL 접두어 방식으로 `https://jegaebaltester.vercel.app` 속성 추가 → HTML 태그(`google-site-verification`)의 `content` 값 추출.
3. **Vercel 환경변수 등록 → 재배포 → 최종 소유 확인 & Sitemap/RSS 제출**:
   - Vercel 프로젝트(`jegaebaltester`)에 `NEXT_PUBLIC_NAVER_SITE_VERIFICATION`과 `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` 등록 후 프로덕션 재배포.
   - 네이버 서치어드바이저 & 구글 서치콘솔에서 소유 확인 완료 클릭 후:
     - 네이버: `sitemap.xml` (`https://jegaebaltester.vercel.app/sitemap.xml`) 및 `rss.xml` (`https://jegaebaltester.vercel.app/rss.xml`) 제출, 주요 페이지(`/`, `/zones`, `/guides`) 웹페이지 수집 요청.
     - 구글: `sitemap.xml` 제출 및 주요 페이지 색인 생성 요청.

완료 후 `docs/WORKLOG_AND_DECISIONS.md` 최상단에 `[YYYY-MM-DD | LOCAL]` 로그를 기록(검증 코드 원문·비밀값 제외, 완료 여부만 기록)하고 `git push origin main` 하라.
모든 응답은 무조건 한국어로만 작성하라.
```

---

## 2. 현재 상태 요약 (어디까지 끝났는가?)

### 완료된 항목 (다시 할 필요 없음)
- [x] 전체 스펙 문서 11종 + 15~30번 패치(모바일 풀스크린 히어로, 중앙 증거 카드, 무료 조회 날짜 대조, 4단계 판정 체계, 푸터 톡로그 실사업자 정보) 전체 라이브 배포 완료
- [x] **마케팅 OS 번들 12종** GitHub `docs/marketing/` (`00`~`05` + `agents/` 6종) 및 SEO 원고 10편(`docs/content/seo_footprint_10_articles/`) 보관 완료
- [x] **검색자산(SEO) 자동화 풀패키지 라이브 배포 완료**:
  - 온사이트 SSG 가이드 10편(`/guides`, `/guides/[slug]` 10개 + `Article`/`BreadcrumbList` JSON-LD)
  - 50개 서울 검증 구역 pSEO (`/zones`, `/zones/[slug]` 50개 + `WebPage`/`FAQPage` JSON-LD)
  - `/rss.xml` (61개 항목 RSS 2.0), `/sitemap.xml` (66개 URL), `/robots.txt`
  - IndexNow 공개 키 + `POST /api/cron/indexnow` + GitHub Actions 정기 동기화 자동 호출
  - `layout.tsx` `WebSite`/`SoftwareApplication` JSON-LD + 네이버/구글 소유권 메타 환경변수 자동 지원
- [x] **Supabase 원격 DB (`swcurvexznsnvtcstdgd`)**: `0001`~`0006_hybrid_zone_db.sql` 전체 원격 적용 완료 — **2-Layer 하이브리드 DB 라이브**(서울플랜+ `OA-22712` PostGIS 폴리곤 **2,776건** 적재, 활성 2,246곳 · `VERIFIED` 50곳 중 43곳 폴리곤 결합, `match_zones_by_point` 10m 경계 버퍼 매칭, `zone_patch_drafts` Layer 2 패치 큐 + `OA-23063` 서울시보 일간 API/PDF 파서 + `/admin/sync` 1클릭 패치·해제 승인 완료)
- [x] **Vercel 프로덕션 배포 완료**: `https://jegaebaltester.vercel.app` (`READY`, 서울 리전 `icn1`, 공개 접속 허용, GitHub `main` 자동 배포 연결)
- [x] **래피드(Latpeed) 결제 및 정산 설정 완료**: 상품 3종(`ppAbJ`, `QRaKk`, `YnnAR`) 카피·Webhook·수동 승인(`/admin/sync`) 완료, 판매자 정보·입금 계좌 등록 접수 완료(24시간 승인 대기), Pro 체험 12/27 자동 종료(카드 미등록·0원 무료 플랜 자동 전환)
- [x] **국가법령정보센터(`open.law.go.kr`) & 텔레그램 경보 봇(`@jegaebaltester_alert_bot`)**: 실연동 및 테스트 검증 완료
- [x] **카카오 공식 주소 검색·선택 모달 & 초보자 UX 일괄 패치 (2027-01-01)**: 카카오 최신 우편번호(`t1.kakaocdn.net`, `kakao.Postcode`) 인라인 모달 연동, 브이월드 `NOT_FOUND` 및 폴백 강제 오매칭 차단, 차세대 인터넷등기소 4단계 비주얼 가이드(`열람 1,100원` 2026.11.23 개정 반영·추가사항 3종·말소사항 포함·토지+건물 분리), 다물권 5초 스토리+과세증명서 3단계 보는 법, `PUBLIC_COMPLEX` 1차 경고, `R15` 제3호·`immediateAction` 분기 완료

- [x] **네이버 서치어드바이저 & 구글 서치콘솔 소유권 인증·사이트맵·RSS 제출 완료 (2027-01-02 브라우저 실사 확인)**: 구글(`2026-12-26` 소유권 인증 + `/sitemap.xml` 66개 페이지 수집 성공 `2027-01-02`) · 네이버(`2026-12-26` 소유권 인증 + `sitemap.xml` + `rss.xml` 제출 완료)
- [x] **성과형 레퍼럴 파트너 실명 리스트(유튜브 18곳·블로그 10곳·특화 카페 6곳) & 고정댓글 아웃리치 키트 완성 (`docs/marketing/PARTNER_REFERRAL_OUTREACH_KIT_2027.md`)**
- [x] **래피드 `Free → Lite(월 0원)` 전환 + 커스텀 쿠폰 활성화 + `0원` 비공개 테스트 상품(`FLxux`) 자전거래 위험 0% E2E 검증 완료 (2027-01-02)**
- [x] **공개 이메일 확보 파트너 10곳+ 1:1 맞춤 제휴 이메일 Gmail(`ordinaryindividuality@gmail.com`) 임시보관함 생성 완료 (최종 발송 승인 대기)**

### 남은 작업 (운영자 실행 중심)
- [ ] **[운영자·첫 매출 돌파]** Gmail 임시보관함 제휴 메일 최종 발송 확정 → 파트너 수락 시 래피드 `Lite` 커스텀 쿠폰(10% 할인 코드) 발급 → 첫 외부 유료 결제 10~30건 검증 *(※ 커스텀 도메인 교체는 시장 초기 반응 검증 이후 진행)*
- [ ] **[선택·서울 열린데이터광장 키]** `OA-23112`~`23115` 전체 메타 보강 및 `OA-23063` 15회차 확장 조회용 `SEOUL_OPEN_DATA_API_KEY`를 GitHub Actions Secrets에 추가 (미등록 상태에서도 SHP 전체 + 최신 5회차 서울시보는 정상 자동 작동)
- [ ] **[선택·콘텐츠 배포]** 네이버 블로그·티스토리·카페에 10편 가이드의 요약·변형본 발행(정본 `/guides/[slug]` 또는 `/`로 링크 연결)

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
