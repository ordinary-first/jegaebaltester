# 작업 이력, 의사결정 기록(ADR) & 주의사항 (`WORKLOG_AND_DECISIONS`)

> **목적:** 원격(REMOTE)과 로컬(LOCAL) 에이전트가 번갈아 작업할 때 **변경사항·진행사항·결정사유·주의사항**을 단일 문서에 누적 기록하여 맥락 유실을 0%로 만든다.  
> **작성 규칙:** 새 작업 로그는 항상 **아래 "누적 작업 로그" 최상단**에 역순(최신이 위)으로 추가한다. **비밀키/토큰 원문은 절대 기입 금지.**

---

## 1. 인프라 & 외부 연동 현황 (단일 기준표 — 값 제외, 상태만 기록)

| 구분 | 서비스 / 식별자 | 현재 상태 | 비고 |
| :--- | :--- | :---: | :--- |
| **GitHub** | `ordinary-first/jegaebaltester` (`main`) | **완료** | Vercel 자동 배포 연결됨 |
| **Vercel 프로덕션** | 프로젝트 `jegaebaltester` (`prj_bbCAmx8gza7cBw6jFntlVEqiIovi`)<br>팀 `ordinaryindividuality-6666s-projects` (`team_oOdGXtnDKQ2tUyWaVTf3sKzJ`) | **라이브 (`READY`)** | URL: `https://jegaebaltester.vercel.app`<br>`ssoProtection: null` (공개 접속 허용 완료) |
| **Supabase DB** | 프로젝트 `swcurvexznsnvtcstdgd` (`eu-west-1`)<br>URL: `https://swcurvexznsnvtcstdgd.supabase.co` | **완료 (0001~0006 적용 · 하이브리드 DB 라이브)** | `0001`~`0006_hybrid_zone_db.sql` 전체 원격 적용 완료<br>`seoul_zones` **활성 2,246곳(검증 `VERIFIED` 50곳 + 서울플랜+ `MASTER_SYNCED` 2,196곳 · 총 폴리곤 2,776건 PostGIS 적재)** + `zone_patch_drafts` 패치 큐 + `match_zones_by_point` RPC 라이브<br>원격 VM에 `SUPABASE_ACCESS_TOKEN` 연동됨(Management API로 DDL 직접 실행 가능) |
| **Vercel 환경변수 (19종 등록됨)** | 기존 18종 + `LATPEED_WEBHOOK_SECRET` | **완료** | 로컬에서는 `npx vercel env pull .env.local`로 즉시 내려받기 가능 |
| **GitHub Actions Secrets (7종 등록됨)** | `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `APP_BASE_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (선택: `SEOUL_OPEN_DATA_API_KEY`) | **완료** | `.github/workflows/seoul-gazette-sync.yml`(Layer 2) + `.github/workflows/seoulplan-master-sync.yml`(Layer 1) 연동됨 |
| **래피드(Latpeed) 결제** | `LATPEED_PRODUCT_SINGLE_URL` (`ppAbJ`), `LATPEED_PRODUCT_PACK3_URL` (`QRaKk`), `LATPEED_PRODUCT_UPGRADE_URL` (`YnnAR`), `LATPEED_WEBHOOK_SECRET` | **완료 (자동+수동 하이브리드 · 카피 동기화 완료)** | 상품 3종 마케팅 OS 카피 패치 반영·공개 노출 검증 완료, Webhook 연동 완료(12/27 Pro 체험까지 자동 해제, 이후 `/admin/sync` 1클릭 수동 승인 전환 가능, `DEMO-UNLOCK` 프로덕션 완전 차단) |
| **국가법령정보센터** | `NATIONAL_LAW_OC` | **완료** | `open.law.go.kr` 가입·OPEN API 자동승인 완료, `/api/cron/law-diff` 10/10 스냅샷 적재 검증 완료 |
| **텔레그램 경보 (선택)** | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (`@jegaebaltester_alert_bot`) | **완료** | Vercel + GitHub Actions Secrets 양쪽 등록 및 테스트 알림 발송 검증 완료 |

---

## 2. 누적 작업 로그 (최신 항목을 맨 위에 추가)

### [2027-01-02 | LOCAL] 래피드 `Lite` 전환 · `0원` E2E 결제 동선 검증 · 파트너 공개 이메일 11곳 수집 및 Gmail 초안 생성

#### 1) 변경사항
- **래피드 `Free → Lite(월 0원)` 전환 및 커스텀 쿠폰 활성화 완료**:
  - 카드 입력 없이 `Lite` 플랜 전환 완료(`판매 수수료 4.6% + PG 2.9%`), `판매 부스터 > 커스텀 쿠폰` 생성 에디터 정상 개방 확인.
- **자전거래 위험 0% `0원` 테스트 상품 E2E 동선 검증 완료**:
  - 링크형 테스트 상품(`[내부테스트] 물딱지검사기 0원 결제동선 점검용`, `FLxux`, `0원`) 생성 → 카드 승인 없이 주문 완료(`merchant_uid=6b38ce9f945ebd78f679207akqXBjg1798885085`, 설문 응답 `TEST-E2E-001`) → 판매 내역·고객 관리 정상 기록 확인 후 `판매 종료` 처리 완료.
- **파트너 공개 이메일 11곳 수집 및 아웃리치 키트 보강 (`docs/marketing/PARTNER_REFERRAL_OUTREACH_KIT_2027.md`, `docs/HANDOFF_REMOTE_TO_LOCAL.md`)**:
  - CAPTCHA가 필요한 버튼 우회 없이 영상 설명란·채널 소개·블로그 프로필 공개 텍스트만으로 유튜브 10곳 + 상위 블로거 1곳 총 11개 공식 비즈니스 이메일 및 대체 연락처 확보.
  - Gmail(`ordinaryindividuality@gmail.com`) 임시보관함에 1:1 초맞춤 제휴 이메일 초안 생성 완료(최종 발송 승인 후 일괄 발송 대기).

#### 2) 진행사항
- **완료**: 래피드 Lite 전환, 커스텀 쿠폰 개방, 0원 E2E 주문 검증, 공개 이메일 11곳 확보 및 Gmail 초안 생성
- **다음 남은 항목**: 대표님 최종 확인 후 Gmail 초안 일괄 발송 → 수락 파트너별 10% 쿠폰 발급 → 첫 외부 유료 매출 및 `/admin/sync` 수동 승인 운영

#### 3) 결정 사유 (Why)
- `gmail` 스킬 안전 정책상 외부 대량 발송 전 수신자·제목·본문 최종 확인을 거치기 위해, 모든 초안을 Gmail 임시보관함에 완성해 두고 1초 승인 후 `send-draft` 일괄 발송하는 무사고 프로세스를 채택했다.

#### 4) 주의사항 (Gotchas)
- Gmail API는 분당 생성/발송 쿼터(`Units per minute per user`)가 있어 약 5건 단위로 1분 간격을 두고 배치 발송해야 403 `RATE_LIMIT_EXCEEDED`를 피할 수 있다.

---

### [2027-01-02 | LOCAL] 검색엔진·래피드 플랜 실사 확인 · 성과형 레퍼럴 파트너 34곳 실명 아웃리치 키트 완성

#### 1) 변경사항
- **성과형 레퍼럴 파트너 실명 리스트 & 아웃리치 실행 키트 신설 (`docs/marketing/PARTNER_REFERRAL_OUTREACH_KIT_2027.md`)**:
  - 유튜브·네이버 공개 검색 라이브 실사를 통해 실제 조회수·URL이 검증된 서울 재개발·모아타운·권리산정기준일 타깃 **유튜브 18곳(Tier S 10곳 + Tier A 8곳)**, **상위 노출 네이버 블로거 10곳**, **재개발 특화 카페 6곳** 총 34곳 실명 리스트업 완료.
  - '신규 영상 제작 요청(고마찰)' 대신 **'이미 유입이 터진 기존 인기 영상·게시글 1분 고정 댓글/링크 삽입'** 중심의 초맞춤 아웃리치 이메일·DM·스터디장 제안서·복붙용 고정 댓글/블로그 템플릿(표시광고법 경제적 이해관계 고지 + 변호사법 안전 표현 준수) 작성.
  - 래피드 `Free(4.5% + VAT)` vs `Lite(월 0원 · 7.5% + VAT · 커스텀 쿠폰 지원)` vs `Pro(월 3만/연 2.4만 · 4.5% + VAT · 웹훅 지원)` 정확한 수수료 손익분기점(월 매출 약 91만 원) 및 파트너 수동 현금 정산·세무(3.3% 원천징수/세금계산서) 절차 정리.
- **인수인계서 최신화 (`docs/HANDOFF_REMOTE_TO_LOCAL.md`)**:
  - 로컬 브라우저 실사로 이미 완료되어 있던 **구글 서치콘솔(2026-12-26 소유권 인증 · `/sitemap.xml` 66페이지 성공 `2027-01-02`)** 및 **네이버 서치어드바이저(2026-12-26 소유권 인증 · `sitemap.xml`·`rss.xml` 제출 완료)** 체크박스를 완료 상태로 동기화.
  - 래피드 대시보드 실사 결과(판매자 `톡로그`·신한은행 계좌 등록 완료, 월 판매 한도 100만 원, 현재 `Free` 플랜, `0원` 비공개 테스트 상품 생성 가능) 반영.

#### 2) 진행사항
- **완료**:
  - 구글 서치콘솔 및 네이버 서치어드바이저 소유권·사이트맵·RSS 개통 상태 브라우저 교차 검증 완료
  - 래피드 Free/Lite/Pro 수수료·기능·승인 한도·0원 테스트 상품 가능 여부 실사 완료
  - 실명 파트너 34곳 리스트 및 고정댓글 레퍼럴 아웃리치 키트 문서화 완료
- **다음 남은 항목**:
  - 운영자: 래피드 `Lite(월 0원)` 전환 후 파트너별 커스텀 쿠폰 발급 준비 + `0원` 비공개 테스트 상품으로 `/admin/sync` 수동 승인 1회 검증
  - 운영자: Tier S 유튜브 10곳·상위 블로거 10곳에 레퍼럴 제안 발송 및 첫 외부 유료 매출 검증

#### 3) 결정 사유 (Why)
- 극단적 저빈도·고신뢰 시장에서 무명 1인 서비스가 소비자에게 직접 광고하는 것보다, 이미 트래픽과 신뢰를 보유한 재개발 유튜버·블로거·특화 카페에 **선불 0원 성과형 레퍼럴(구독자 10% 할인 + 파트너 25~30% 정산)**을 얹는 것이 초기 전환율과 CAC 모두에서 압도적으로 유리하다.
- 래피드 `Lite`는 월 고정비 0원으로 커스텀 쿠폰이 열리고 월 매출 약 91만 원까지는 `Pro`보다 유리하며, 추후 매출이 터질 때 `Pro`로 업그레이드하면 수수료가 다시 4.5%(VAT 별도)로 낮아지고 웹훅 자동 해제도 함께 열리므로 초기 시장 검증 전략과 정확히 맞물린다.

#### 4) 주의사항 (Gotchas)
- **커스텀 도메인 교체 시점(운영자 확정 방침):** 시장 초기 유료 반응 확인 전까지 `https://jegaebaltester.vercel.app`을 유지한다. 이후 에이전트는 시장 검증 전 도메인 교체를 반복 권유하지 말 것.
- **래피드 쿠폰 할인가 × Pro 웹훅 충돌 주의:** 당분간 `Lite` + `/admin/sync` 수동 승인으로 운영하므로 무방하나, 추후 `Pro`로 올려 자동 웹훅을 켤 때는 반드시 `src/lib/payment/latpeed.ts`의 `amountKrw < expectedAmount` 검증 로직을 쿠폰 10% 할인가(`26,100원`/`53,100원`) 허용으로 함께 수정할 것.
- **자전거래(FDS) 주의:** 본인 명의 카드로 소액(100원·1,000원) 결제 후 취소를 반복하면 FDS 자전거래 오인 위험이 있으므로, E2E 흐름 검증은 래피드 `0원` 비공개 테스트 상품을 우선 활용할 것.

---

### [2027-01-02 | REMOTE] 실전 등기부 PDF 2건 패치 (`-- 이 하 여 백 --` 신탁원부 자동 절삭 · 누락 PII 3패턴 마스킹 · 취득일 `접수일` 고정)

#### 1) 변경사항
- **로컬 PDF 마스킹·절삭 강화 ([`src/lib/parsers/maskPiiClient.ts`](file:///home/antigravity/ordinary-first/jegaebaltester/src/lib/parsers/maskPiiClient.ts), [`src/lib/parsers/maskPiiClient.test.ts`](file:///home/antigravity/ordinary-first/jegaebaltester/src/lib/parsers/maskPiiClient.test.ts))**:
  - `detectCoreRegistryPageLimit()` 신설 및 `maskPdfLocallyInBrowser()` 연동: 등기부등본 PDF에서 본문 종료 표식(`-- 이 하 여 백 --`)이 감지된 페이지까지만 렌더링·전송하도록 자동 절삭(건축물대장 PDF에는 미적용). 신탁원부 스캔본이 붙은 22페이지 실전 등기부(시흥동 869-43 301호) 기준 **15p(2.34 MB) → 4p(429 KB, 82.1% 절감)** 및 스캔본 실명 노출·`413` 오류 위험 원천 차단.
  - `isPiiTextItem()` 누락 3패턴 보강: ① 갑구 공유자 `지분 X분의 Y` 직후 성명, ② 등기명의인표시변경 `홍길동의 주소/성명/등기명의인`, ③ 을구 `채무자`/`위탁자`/`수익자`/`임차권자` 성명 마스킹 추가(실전 등기부 기준 PII 적중 `17건 → 23건`). 소유자 일치 해시(`extractNormalizedOwnerNamesForLocalHash`)는 기존 `OWNER_KEYWORDS`만 유지해 부작용 방지.
- **Vision 취득일 `접수일` 고정 ([`src/lib/parsers/registryVision.ts`](file:///home/antigravity/ordinary-first/jegaebaltester/src/lib/parsers/registryVision.ts))**:
  - `REGISTRY_VISION_SYSTEM_PROMPT` 4번·6번 규칙 강화: `currentOwnerAcquiredDate` 및 `preservationRegDate` 추출 시 4번째 열 `등기원인(매매계약일)`이 아닌 **3번째 열 `접수` 일자**를 강제 추출하도록 명시(실전 등기부 기준 `2022-05-16(계약일)` → `2022-06-15(접수일)` 교정 및 Vision 응답 시간 `4.4s → 2.9s` 단축 확인).

#### 2) 진행사항
- **완료**:
  - `npm run verify:legal`: 5대 법령 무결성 가드 PASS
  - `npm run typecheck`: TypeScript strict 0건
  - `npm run test`: Vitest **16/16 파일 · 127/127 PASS** (`maskPiiClient.test.ts` 2건 신규 추가)
  - `npm run build`: Next.js **89/89 SSG 빌드 PASS**
  - 실전 PDF(`금천구 시흥동 869-43 무지개빌 301호`, 22p) E2E 재검증 통과(`4p / 429 KB / PII 23건 / 접수일 2022-06-15`)
- **다음 남은 항목**:
  - 운영자: 래피드 판매자·입금 계좌 승인·월 한도 확인 및 본인 카드 29,000원 실결제 1건 E2E 확인(Pro 무료체험 `2026-12-27` 종료 이후 자동 해제 vs `/admin/sync` 수동 승인 동작 점검)
  - 로컬 브라우저: 네이버 서치어드바이저·구글 서치콘솔 소유권 등록 및 `sitemap.xml`/`rss.xml` 제출

#### 3) 결정 사유 (Why)
- 실제 발급 등기부(신탁원부 스캔본 18장 첨부)를 테스트한 결과, 본문 종료 뒤 스캔본을 불필요하게 전송해 페이로드가 5.6배 커지고 일부 개인 성명(공유자·표시변경·채무자)이 마스킹에서 누락되며, 취득일이 계약일로 1개월 앞당겨 추출되는 실전 결함이 확인되어 유료 판매 개시 전 즉시 차단했다.

#### 4) 주의사항 (Gotchas)
- `detectCoreRegistryPageLimit()`는 `documentKind !== 'BUILDING_LEDGER'`인 등기부등본에만 적용해야 한다(정부24 건축물대장 PDF에는 적용 금지).
- `PII_PREFIX_KEYWORDS`에 `채무자` 등을 추가하더라도 `OWNER_KEYWORDS`와 분리 유지해야 토지·건물 소유자 해시(`R15`) 비교에 채무자 성명이 섞이지 않는다.

---

### [2027-01-02 | LOCAL] 시안 A 전환 최적화 페이월 구현 (공공대장 7건 무료 공개 · 등기부 정밀 8건 결과 서버 잠금 · 구 캐시 `2003.12.30` 잔재 제거)

#### 1) 변경사항
- **시안 A 서버 사이드 페이월 강화 (`src/lib/reports/paywallDto.ts`, `src/lib/reports/paywallDto.test.ts`)**:
  - `LockedRulePreviewItem`에 `category: 'PUBLIC_FREE' | 'REGISTRY_LOCKED' | 'HUMAN_BLIND_SPOT'` 도입 및 `tierCounts` 추가.
  - 공공대장 기본 7건(`R03/R05/R08/R11/R12/R14/R17`)만 무료 `severity` 공개하고, **등기부 정밀 판독 8건(`R01/R02/R04/R09/R10/R13/R15/R16`)과 집주인 사각지대 2건(`R06/R07`)은 서버에서 `severity: 'LOCKED'`로 마스킹**해 F12 개발자 도구로도 통과/탈락 결과가 유출되지 않도록 보안 강화.
- **시안 A 잠금 화면 및 결제 카드 구현 (`src/components/report/LockedReportMosaicView.tsx`, `src/components/PaywallGateCard.tsx`)**:
  - 무료 단계에서 `"16개 이상 없음"` 합격 도장을 미리 찍어 결제 동인을 없애던 구조와 어색한 `"③ 등기부 보존일 날짜 잠금"` 타임라인을 전면 제거.
  - **3칸 클릭 가능 KPI 카드**(`공공대장 무료 확인 7건` / `등기부 정밀 판독 완료 🔒 8건` / `집주인 사각지대 · 방어 🔒 2건`) → 섹션별 스무스 스크롤 연동.
  - **① 공공대장 무료 확인 7건(100% 공개)** → **② 등기부 정밀 판독 8건(항목별 무엇을 대조했는지 1줄 설명 + `🔒 판정 결과 잠금` 배지 + 클릭 가능한 모자이크 버튼)** → **③ 집주인 사각지대 2건 + 계약 현장 방어 도구 4종(전부 클릭 가능)** 순으로 자연스러운 전환 흐름 구축.
  - `PaywallGateCard`를 시안 A 카피(`등기부 8건 최종 판정 + 집주인 방어 키트 즉시 열기`, 단건 29,000원 1순위 기본 선택) 및 모자이크 클릭 연동(미동의 시 강조·동의 체크 포커스, 동의 완료 시 즉시 결제 이동)으로 동기화.
- **구 캐시 `2003.12.30` 문구 잔재 영구 제거 (`src/lib/external/lookupService.ts`)**:
  - 과거 `external_api_cache`(`hub:v2:*`)에 남아 있던 옛 `2003.12.30` 수동 건축물대장 권장 문구를 `executeFreeLookup()`에서 현행 SSOT(`isLegacy2003ConversionRiskWindow`) 기준으로 정제하도록 보강.

#### 2) 진행사항
- **완료**:
  - `npm.cmd run verify:legal`: 5대 법령 무결성 가드 PASS
  - `npm.cmd run typecheck`: TypeScript strict 0건
  - `npm.cmd run test`: Vitest **16/16 파일 · 125/125 PASS** (`paywallDto.test.ts` 시안 A 서버 마스킹 보안 단언 포함)
  - `npm.cmd run build`: Next.js **89/89 SSG 빌드 통과**
- **다음 남은 항목**:
  - Vercel 자동 배포 완료 후 라이브 `/lookup` 및 `/report/[id]`에서 시안 A 실화면 E2E 확인

#### 3) 결정 사유 (Why)
- 기존 구조는 정상 매물(예: 시흥동 869-43 301호)에서 등기부 첨부 직후 무료로 `"16개 이상 없음 · 탈락 0"` 합격 통보를 줘버려 고객의 결제 이유가 소멸하고, 본인이 올린 PDF에 적힌 단순 날짜를 가려놓아 오히려 반감을 유발했다.
- 시안 A로 전환하여 공공대장 무료 영역과 등기부 정밀 판독 유료 영역의 가치를 명확히 분리하고, 서버에서 등기부 8건의 판정 결과 자체를 `'LOCKED'`로 보호함으로써 고객 납득도와 전환율을 동시에 확보했다.

#### 4) 주의사항 (Gotchas)
- `LockedReportMosaicView`에서는 절대 `dto.counts.pass`(예: 16건)를 화면에 출력하지 말 것(시안 A 원칙 위반). 공공 무료 영역은 `PUBLIC_FREE` 7건 기준으로만 집계하고, 등기부 8건·집주인 2건은 반드시 잠금 상태로 유지한다.

---

### [2027-01-02 | LOCAL] 잠금 진단 결과(`/lookup` 인라인·`/report/[id]`) 행동 중심 전환 개편 · 단건 29,000원 1순위 · 모자이크→결제 연동

#### 1) 변경사항
- **잠금 DTO 공개 준공일 확장 (`src/lib/reports/paywallDto.ts`, `src/lib/reports/paywallDto.test.ts`)**:
  - `LockedReportDTO.meta` 및 `UnlockedReportDTO.meta`에 공공 건축물대장 준공일 `buildingApprovalDate` 추가(등기부 추출값·상세 근거·특약·대본은 여전히 0바이트 노출 차단 유지).
- **첨부 모달 인물 질문 제거 및 상단 카드 상태 동기화 (`src/components/Progressive17ChecklistPanel.tsx`, `src/components/FreeLookupResultCard.tsx`)**:
  - 등기부 첨부 모달에서 `BlindSpotQuestions`(Q1~Q3 인물 사각지대 질문)를 제거해 PDF 첨부 마찰을 없애고, 인물 사각지대 대응은 유료 방어 키트의 핵심 가치로 명확히 귀속.
  - 등기부 분석 완료(`onInspectionCompleted`) 시 상단 `cutoff-comparison-summary`의 미첨부 주의 문구와 첨부 버튼을 **"등기부등본 판독이 반영되었습니다 · 진단 결과로 이동"** 배너로 즉시 동기화.
- **잠금 리포트 행동 중심 전면 개편 (`src/components/report/LockedReportMosaicView.tsx`)**:
  - 공급자 용어를 제거하고 매수인이 3초 만에 이해하는 행동 중심 헤드라인으로 교체.
  - 4칸 요약 카드(`탈락 위험`·`현장 확인`·`조건 유의`·`이상 없음`)를 클릭 가능한 버튼으로 변경해 클릭 시 해당 섹션으로 부드럽게 스크롤 + 링 하이라이트.
  - 가짜 `YYYY.MM.DD 충돌 감지` 일러스트(`XrayTimelinePreview`)를 제거하고, 이 집의 실제 `buildingApprovalDate` + `rightsCutoffDate` + `등기부 보존일·취소선 🔒 잠금(클릭 가능)` 3단 실제 타임라인으로 교체.
  - `이상 없음` 항목 16건을 아코디언에 숨기지 않고 **17대 전체 항목의 판정 결과를 무료로 한눈에 펼쳐 노출**, 각 항목의 상세 증거·방어 키트 4종·타임라인 모자이크를 전부 클릭 가능한 버튼으로 연결(하단 무관한 `/sample-report` 링크 제거).
- **결제 카드 단건 29,000원 1순위 기본 선택 & 모자이크 클릭 연동 (`src/components/PaywallGateCard.tsx`)**:
  - 기본 선택 및 1순위를 **`단건 정밀 X-ray 리포트(29,000원)`**로 변경하고 `임장 후보 3건 패스(59,000원)`를 2순위 보조 옵션으로 재배치.
  - `highlightRequest` 연동: 모자이크 클릭 시 면책 동의가 이미 체크돼 있으면 즉시 결제 페이지로 이동하고, 미체크 시 결제 카드로 스무스 스크롤 + 링 강조 + `"방금 선택하신 [항목] 포함 전체 열람 — 아래 면책 동의 체크 후 바로 결제하세요"` 배너·포커스 제공.

#### 2) 진행사항
- **완료**:
  - `npm.cmd run verify:legal`: PASS
  - `npm.cmd run typecheck`: TypeScript strict 0건
  - `npm.cmd run test`: Vitest **16/16 파일 · 125/125 PASS**
  - `npm.cmd run build`: Next.js **89/89 SSG 빌드 통과**
- **다음 남은 항목**:
  - Vercel 자동 배포 후 라이브 `/lookup` 첨부 완료 상태 및 `/report/[id]` 모자이크 클릭 → 결제 카드 연동 확인

#### 3) 결정 사유 (Why)
- 무료 첨부 단계에서 인물 질문을 묻고 통과 항목 16건을 접어두면 사용자가 등기부를 올리고도 17대 결과를 한눈에 보지 못해 허탈감을 느끼고, 가짜 `YYYY.MM.DD 충돌 감지` 타임라인은 신뢰도를 크게 해쳤다.
- 17대 항목별 결과는 무료로 전부 시원하게 보여주되 실제 등기부 판독 증거와 집주인 방어 도구 4종을 클릭 가능한 모자이크로 잠그고, 가장 저항이 낮은 **단건 29,000원**을 1순위로 연결해야 전환율과 신뢰도가 동시에 올라간다.

#### 4) 주의사항 (Gotchas)
- `PaywallGateCard`의 모자이크 클릭 자동 결제(`executeCheckout`)는 반드시 `agreed === true`일 때만 실행하며, 미동의 상태에서는 절대 면책 동의를 우회하지 않고 동의 체크박스 포커스·강조로 안내할 것.

---

### [2027-01-02 | LOCAL] `/lookup` 첨부 UX 정교화 (주의 문구 즉시 첨부 연동 · 중복 버튼/모달 정리 · 중개사 카톡·샘플 링크 제거)

#### 1) 변경사항
- **기준일 주의 문구 박스 즉시 첨부 버튼 연동 (`src/components/FreeLookupResultCard.tsx`, `src/components/Progressive17ChecklistPanel.tsx`)**:
  - `cutoff-comparison-summary` 내부의 주의 문구(`※ 다만 준공 이후 중간에 집을 쪼갠 기록...`) 바로 우측에 `[등기부 PDF 첨부]` 버튼(`data-testid="cutoff-attach-btn"`)을 배치하고, `externalAttachRequest`로 하단 17대 진단표의 첨부 모달을 즉시 열도록 연동.
- **중복 `[발급 방법]` 버튼 제거 및 모달 전용 깔끔 모드 신설 (`src/components/Progressive17ChecklistPanel.tsx`, `src/components/LocalPdfMaskUploader.tsx`)**:
  - 상단 바에서 같은 모달을 열던 중복 `[발급 방법 (1,100원)]` 버튼을 제거하고 `[등기부 PDF 첨부]` 단일 버튼 1개로 통일.
  - `LocalPdfMaskUploader`에 `mode="modal"`을 추가하여, 모달을 열면 불필요한 상단 안내 카드 없이 **최상단에 바로 PDF 드래그·선택 업로더**가 뜨고, 아직 PDF가 없는 분만 하단 단일 접힘 토글(`등기부등본 PDF가 아직 없으신가요? 인터넷등기소 발급 방법 보기`)을 눌러 3가지 핵심 규칙 + 인터넷등기소 새창 열기 + `IrosVisualGuide`를 보도록 정리.
- **실무 부적합·문맥 이탈 버튼 전면 제거 (`src/components/LocalPdfMaskUploader.tsx`)**:
  - 등기부등본은 본인이 인터넷등기소에서 직접 열람(현행 1,100원, 2026.11.23 수수료 규칙 개정 반영)하는 공개 공부이므로 `중개사에게 PDF 요청 카톡 1초 복사` 버튼을 삭제.
  - 자기 물건(`/lookup`) 진단 문맥과 무관한 `등기부 없이 30초 샘플 리포트 먼저 보기` 버튼 삭제.

#### 2) 진행사항
- **완료**:
  - `npm.cmd run verify:legal`: PASS
  - `npm.cmd run typecheck`: TypeScript strict 0건
  - `npm.cmd run test`: Vitest **16/16 파일 · 125/125 PASS**
  - `npm.cmd run build`: Next.js **89/89 SSG 빌드 통과**
- **다음 남은 항목**:
  - Vercel 자동 배포 후 라이브 `/lookup` 모달·버튼 동선 확인

#### 3) 결정 사유 (Why)
- 기준일 주의 문구를 읽은 사용자가 곧바로 등기부를 첨부할 수 있어야 동선이 끊기지 않는다.
- 같은 모달을 여는 2개 버튼과 모달 안의 과도한 사전 안내 카드·중개사 PDF 요청 카톡·무관한 샘플 리포트 링크는 UX 신뢰도와 집중도를 떨어뜨리므로 과감히 제거해 **첨부 1클릭 중심**으로 단순화했다.

#### 4) 주의사항 (Gotchas)
- 인터넷등기소 부동산 등기사항증명서 수수료는 2026.11.23 「등기사항증명서 등 수수료규칙」 개정으로 **열람 1,100원 / 발급 1,400원**이 현행 기준이므로 구 수수료(700원/1,000원)로 되돌리지 말 것.

---

### [2027-01-02 | LOCAL] `/lookup` 1-Screen 진화형 17대 실시간 X-ray 진단표 · 통합 서류 첨부 모달 · 기준일 경고 문구 시각 분리

#### 1) 변경사항
- **1차 공부 15대 실시간 진단표 SSOT 엔진 및 테스트 신설 (`src/lib/reports/preliminary17Checklist.ts`, `src/lib/reports/preliminary17Checklist.test.ts`)**:
  - 주소·구역·공공 건축물대장 데이터만으로 즉시 판정 가능한 항목(`CLEAR`/`WARN`/`DANGER`)과 등기부/건축물대장 첨부가 필요한 항목(`NEEDS_REGISTRY`/`NEEDS_LEDGER_OR_REGISTRY`)을 SSOT 정책(`constants.ts`·`policies.ts`)에 따라 자동 분류.
  - 자동화 불가 인적 사항 2건(`R06` 집주인 다물권자, `R07` 5년 재당첨)은 서류 첨부 전 노출하지 않고 `deferredHumanCount: 2`로 유예했다가 등기부 분석 완료 후 `LockedReportMosaicView` 방어 키트와 함께 제시.
- **1-Screen 진화형 체크리스트 + 통합 서류 첨부/가이드 모달 신설 (`src/components/Progressive17ChecklistPanel.tsx`, `src/components/LocalPdfMaskUploader.tsx`)**:
  - 상단 진행 요약 바(`자동 확인 N건 · 서류 필요 M건` + `[등기부 PDF 첨부]` + `[발급 방법 (1,100원)]`), 3단 그룹(즉시 감지 위험·주의 → 서류 첨부 필요 항목별 인라인 `[등기부 첨부]`/`[건축물대장·등기부 첨부]` 버튼 → 자동 확인 통과 항목) 구성.
  - 어느 첨부 버튼이나 발급 가이드 버튼을 눌러도 페이지 이동 없이 **단일 모달** 안에서 `LocalPdfMaskUploader`(가이드 펼침/접힘 제어 `defaultIrosOpen` 추가) + 선택형 사각지대 질문(`BlindSpotQuestions`)을 실행하고, 분석 완료 즉시 체크리스트 영역 자체가 `LockedReportMosaicView`(17대 판정 + 서버 모자이크 + 인적 사항 방어 키트 4종 + 결제)로 제자리 전환.
- **`/lookup` 결과 카드 정돈 및 구형 중간 패널 제거 (`src/components/FreeLookupResultCard.tsx`, `src/components/InlineLookupInspectionPanel.tsx` 삭제)**:
  - `cutoff-comparison-summary` 내부의 주의 문구(`※ 다만 준공 이후 중간에 집을 쪼갠 기록...`)를 초록 통과 박스 문체와 분리하여 흰색 중립 서브박스 + `AlertTriangle` 경고 아이콘 + `※` + 진한 검정(`#111827`) 텍스트로 시각 분리.
  - 서류 첨부 전 단계의 중간 안내 카드("주소만으로 알 수 없는 위험", 다물권자 선노출 경고, 무료/유료 가격 안내 박스, 중간 열기 버튼)를 제거해 3단계 체감을 완전히 해소.

#### 2) 진행사항
- **완료**:
  - `npm.cmd run verify:legal`: 5대 법령 무결성 가드 PASS
  - `npm.cmd run typecheck`: TypeScript strict 0건
  - `npm.cmd run test`: Vitest **16/16 파일 · 125/125 PASS** (`preliminary17Checklist.test.ts` 4건 신규 추가)
  - `npm.cmd run build`: Next.js **89/89 SSG 빌드 통과**
- **다음 남은 항목**:
  - Vercel 자동 배포 완료 후 라이브 `/lookup?address=서울특별시+금천구+시흥동+869-43` 실화면 확인
  - 기존 로컬 브라우저 작업(네이버 서치어드바이저·구글 서치콘솔 등록, 실제 PDF 5~6건 QA, 래피드 실결제 1건 E2E)

#### 3) 결정 사유 (Why)
- 기존 인라인 패널은 서류 첨부 전에도 가격 안내·다물권자 경고·중간 열기 버튼이 먼저 보여 여전히 "3단계로 쪼개진 느낌"이 강했고, 사용자는 17대 항목 중 무엇이 지금 확인됐고 무엇에 서류가 필요한지 한눈에 보기 어려웠다.
- 주소 조회 즉시 17대 X-ray 진단표를 열고, 서류가 필요한 행 옆에 바로 첨부 버튼을 붙여 단일 모달에서 업로드·발급 가이드를 통합 처리하며, 다물권자 등 인적 사항 안내는 등기부 진단 리포트 완성 직후로 미룸으로써 자연스러운 **1-Screen 진화형 진단 경험**을 완성했다.

#### 4) 주의사항 (Gotchas)
- `preliminary17Checklist.ts`는 `src/lib/rules/` 바깥 파일이므로 날짜 리터럴을 절대 직접 쓰지 말고 `SEOUL_ORDINANCE_DATES`와 `policies.ts` 함수만 사용할 것(`npm run verify:legal`이 자동 검증).
- `LocalPdfMaskUploader`의 `defaultIrosOpen` 기본값은 `true`로 유지해 `/inspect/new` 직접 진입 페이지의 기존 동작과 호환을 보장할 것.

---

### [2027-01-02 | LOCAL] Phase 2: `/lookup` 인라인 서류 업로드 통합 · 17대 항목별 모자이크 페이월 · 인적 사항 방어 키트 미리보기 개편

#### 1) 변경사항
- **서버 사이드 모자이크 페이월 DTO 확장 (`src/lib/reports/paywallDto.ts`, `src/lib/reports/paywallDto.test.ts`)**:
  - `LockedReportDTO`에 `lockedRuleItems: LockedRulePreviewItem[]`(17대 전체 항목의 `ruleId`, `title`, `severity`, `lawRef`, `isHumanBlindSpot`)을 추가하되, 실제 상세 판정 근거(`summary`, `actionGuide`, 날짜·취소선·특약·대본)는 잠금 상태에서 단 1바이트도 클라이언트에 내려주지 않도록 서버 사이드 페이월 보안 단언 유지·강화.
- **17대 항목별 모자이크 티저 + 인적 사항 방어 키트 미리보기 컴포넌트 신설 (`src/components/report/LockedReportMosaicView.tsx`, `src/app/report/[id]/page.tsx`)**:
  - 4칸 종합 요약 + **위험·확인 필요 항목(`RED`/`ORANGE`/`YELLOW`) 전체 즉시 펼침 + 항목별 가짜 더미 텍스트 블러 모자이크 잠금 박스** + **통과 항목(`PASS`) 접힘/펼침 아코디언** 구현.
  - `R06`(집주인 다물권자)·`R07`(5년 재당첨)에 **`자동화 확인 불가 · 인적 사항`** 배지를 명시하고, 하단에 결제 해제 시 열리는 기존 실전 방어 시나리오 4종(중개사 카톡 3톤·거짓말 탐지기, 조합·구청 30초 전화 대본, 계약서 복붙 방어 특약, 매도인 사실확인서 A4 PDF)을 모자이크 미리보기와 함께 `PaywallGateCard`에 연결.
  - `/report/[id]` 영속 잠금 페이지도 `LockedReportMosaicView`로 통합해 `/lookup` 인라인 결과와 100% 일관된 UX 제공.
- **`/lookup` 단일 화면 인라인 서류 추가·확장 통합 (`src/components/InlineLookupInspectionPanel.tsx`, `src/components/FreeLookupResultCard.tsx`, `src/components/LookupPageClient.tsx`)**:
  - 기존 `/lookup` → `/inspect/new` → `/report/[id]` 3단계 페이지 이탈 구조를 단순화하여, `/lookup` 결과 카드 바로 아래에서 **등기부등본 PDF(+필요 시 건축물대장 PDF)**를 인라인 업로드(로컬 PII 마스킹, 일반건축물 토지+건물 2슬롯, 인터넷등기소 1,100원 가이드 포함)하도록 통합.
  - 사각지대 질문(`BlindSpotQuestions` Q1~Q5)은 업로드 전 마찰을 줄이기 위해 선택형 접힘 아코디언(기본 미확인 즉시 실행)으로 배치.
  - 분석 완료 시 페이지 이탈 없이 `/lookup` 화면 아래에 `LockedReportMosaicView`를 즉시 확장·자동 스크롤하며 `/report/[id]` 영속 링크와 결제 흐름을 그대로 연동.

#### 2) 진행사항
- **완료**:
  - `npm.cmd run verify:legal`: 5대 법령 무결성 가드 PASS
  - `npm.cmd run typecheck`: TypeScript strict 0건
  - `npm.cmd run test`: Vitest **15/15 파일 · 121/121 PASS** (`paywallDto.test.ts` 보안 테스트 포함)
  - `npm.cmd run build`: Next.js **89/89 SSG 빌드 통과**
- **다음 남은 항목**:
  - Vercel 배포 후 라이브 `/lookup` 페이지에서 인라인 업로드 → 17대 모자이크 티저 → 결제 박스 E2E 확인
  - 기존 로컬 브라우저 작업(네이버 서치어드바이저·구글 서치콘솔 등록, 실제 PDF 5~6건 QA, 래피드 실결제 1건 E2E)

#### 3) 결정 사유 (Why)
- 무료 1단계 조회(`/lookup`)와 무료 서류 업로드(`/inspect/new`)가 별도 페이지로 분리되어 있어, 사용자가 방금 확인한 구역·기준일·건물 맥락이 끊기고 이탈하는 문제가 있었다.
- 같은 `/lookup` 화면에서 서류를 얹어 17대 항목별 판정을 즉시 확장하고, 항목별 상세 근거는 F12로도 뚫리지 않는 서버 사이드 모자이크로 보여주며, 자동화로 확인 불가한 인적 사항은 솔직히 밝힌 뒤 현장 방어 키트 4종으로 연결하는 구조가 신뢰도와 전환율을 모두 높인다.

#### 4) 주의사항 (Gotchas)
- `LockedReportMosaicView`의 블러 모자이크 텍스트는 반드시 **서버 무관 플레이스홀더**만 사용해야 하며, 절대 `LockedReportDTO`에 실제 `summary`/`actionGuide`/추출 날짜/특약 텍스트를 포함하지 말 것(`paywallDto.test.ts`가 자동 차단).

---

### [2027-01-02 | LOCAL] 1차 법령 원문 적대적 반증 전수 감사(12대 결함 교정) · 단일 SSOT 구축 · 크로스환경 영구 강제 세팅

#### 1) 변경사항
- **1차 법령 원문 기반 추적 매트릭스 및 스펙 정정 (`docs/legal_audit/LEGAL_TRACEABILITY_MATRIX.md`, `docs/02_SEOUL_LEGAL_4TIER_AND_API_ARCHITECTURE.md`)**:
  - 국가법령정보센터(`law.go.kr`) 현행 조문·부칙, 대법원(`scourt.go.kr`), 서울시 고시 원문을 전수 대조해 R01~R17 + X01~X04 총 21개 룰의 1:1 추적표와 적발 결함(C-01~C-12) 전체 기록을 문서화(향후 전문 변호사 1회 감수 제출용).
  - 초기 오류 원인이던 `docs/02`의 `2003-12-30` 다가구→다세대 전환 서술을 현행 서울시 도시정비조례 제36조 제2항 제1호(`권리산정기준일 후`)와 2010.07.16 이전 구 조례 구역 한정 부칙으로 정정.
- **법령 정책 단일 진실 원천(SSOT) 신설 및 엔진·파이프라인 12대 결함 일괄 교정 (`src/lib/rules/policies.ts`, `src/lib/rules/constants.ts`, `src/lib/rules/engine.ts`, `src/lib/external/lookupService.ts`, `src/app/api/inspect/route.ts`, `src/lib/parsers/maskPiiClient.ts`, `src/lib/external/buildingHub.ts`, `src/lib/reports/freeLookupSignals.ts`, `src/lib/reports/reportModel.ts`, `src/components/FreeLookupResultCard.tsx`, `src/components/BlindSpotQuestions.tsx`, `src/app/inspect/new/page.tsx`, `supabase/seed/seoul_zones_seed.json`, `src/lib/external/nationalLaw.ts`, `src/app/api/cron/law-diff/route.ts`)**:
  - `src/lib/rules/policies.ts` 신설: `resolveCutoffComparisonPolicy`, `resolveConversionPolicy`, `isLegacy2003ConversionRiskWindow`, `resolveTransferRestrictionPolicy`, `resolveReWinningPolicy`, `classifyPurposeUsage`, `isRoadLandCategory` 단일 정의 및 엔진 `v2.2.0` 승격.
  - **C-01 (R02·X04·1단계·대장)**: 현행 구역(신통기획·공공재개발·최신 재개발·모아타운·도심복합)에는 `권리산정기준일 후` 전환만 결격 적용, `2003-12-30`은 `isPre20100716OrdinanceZone=true` 구 조례 구역에만 한정.
  - **C-02 (R07)**: 모아타운(`MOA_TOWN`)은 국토부 유권해석상 도시정비법 제72조 제6항 미적용이므로 과잉 `RED` 대신 주택공급규칙 제54조·조합 정관 확인 `ORANGE`로 교정(`NON_REDEV`는 `PASS`).
  - **C-03 (R05)**: 민간 도심복합개발(`PRIVATE_COMPLEX`, 도심복합개발법 제15조 제2항·시행령 제13조 관리처분인가 후 10년·5년 예외) 양도제한 누락(False Negative) 편입.
  - **C-04 (R04)**: 기준일 미고시(`null`) 구역의 `2010-07-15` 강제 폴백 `RED` 오판 제거 → 소급 확인 `ORANGE` 완화.
  - **C-05~C-07 (R03·R08·R11·R15·NON_REDEV)**: 공공주택특별법 제40조의10 제7항(2025.01.31 개정 신설) 원문 요건 정확화, `NON_REDEV` 구역의 조합원 전용 룰 중복 발동 제거, 모아타운·도심복합 조문 번호 동적 분기.
  - **C-08 (시드 50곳 × `lookupService.ts`)**: `seoul_zones_seed.json` 50개 전수에 Layer 2 필수 필드 백필 + `normalizeCompareTarget()`가 2026.10 이전 기존 모아타운을 `PRESERVATION_REG`로 오분류하던 연쇄 버그 수정(14곳 전부 `CONSTRUCTION_START` 정상 복구).
  - **C-09·C-11 (`api/inspect/route.ts`, `maskPiiClient.ts`)**: 건축HUB 장애 시 근생/오피스텔 거짓 `PASS` 차단, 집합건물 호수 미선택 `R08 RED` 오탐 차단, 수동 건축물대장 단순 `증축` 키워드 `R02 RED` 오탐 차단, 분할일 오름차순 정렬, 구역 미지정 `isSpeculativeZone: false`, 일반건축물 공동명의 소유자 전체 정렬 집합 해시 비교로 교정.
  - **C-10 (`freeLookupSignals.ts`, `reportModel.ts`)**: 1단계 기준일 당일 준공(`diffDays===0`) 초록 통과 오표시 → `amber` 교정, `R14 ORANGE` 무단 강등 해제, `R16` 조문 오기(`제20조`→`제33조`) 교정, `R08` 오피스텔 표기·`R01`/`R02` 타임라인 역전 교정.
  - **C-12 (`nationalLaw.ts`, `api/cron/law-diff/route.ts`)**: 감시 법령 10종→14종 확장(도촉법·부동산거래신고법·주택공급규칙·건축법 추가, R01~R17 100% 커버), `CRON_SECRET` fail-closed 보안 적용, `upsert` `onConflict` 명시 및 조회 실패 경보 추가.
- **크로스환경·타 PC 영구 강제 세팅 (`scripts/verify-legal-integrity.mjs`, `scripts/setup-git-hooks.mjs`, `.githooks/pre-commit`, `.githooks/pre-push`, `.gitattributes`, `.github/workflows/ci.yml`, `.github/pull_request_template.md`, `AGENTS.md`, `.agents/skills/legal-zero-defect-audit/SKILL.md`, `package.json`, `src/lib/rules/legalMatrix.test.ts`)**:
  - `npm run verify:legal` 5대 자동 정적 가드(SSOT 날짜 하드코딩 차단·추적 매트릭스 완비·50구역시드 정합성·감시 커버리지·금지어) 구축.
  - `package.json` `prepare` 훅으로 어느 컴퓨터에서 `npm install`해도 `.githooks`(`pre-commit`, `pre-push`)가 자동 활성화되도록 강제.
  - GitHub Actions CI에 `verify:legal → typecheck → test → build` 4단 게이트 및 PR 법령 체크리스트 템플릿 추가.
  - `AGENTS.md` 제3장 및 프로젝트 전용 스킬 `legal-zero-defect-audit` 신설로 모든 AI 에이전트 세션에 1차 원문·적대적 감사 원칙 영구 각인.

#### 2) 진행사항
- **완료**:
  - `npm.cmd run verify:legal`: 5대 법령 무결성 가드 전체 PASS
  - `npm.cmd run typecheck`: TypeScript strict 0건
  - `npm.cmd run test`: **Vitest 15/15 파일 · 121/121 PASS** (`legalMatrix.test.ts` 18/18, `engine.test.ts` 45/45, `freeLookupSignals.test.ts` 14/14 포함)
  - `npm.cmd run build`: **Next.js 89/89 SSG 빌드 통과**
- **다음 남은 항목**:
  - **Phase 2 (사용자 제안 UX 개편)**: 무결점 법령 SSOT 기반으로 `/lookup` 인라인 서류 업로드 + 17대 항목별 모자이크 페이월 통합 설계·구현 (사용자 최종 확인 후 착수)
  - 기존 로컬 브라우저 작업(네이버 서치어드바이저·구글 서치콘솔 등록, 실제 등기부 PDF 5~6건 QA, 래피드 실결제 1건 E2E)

#### 3) 결정 사유 (Why)
- 기존 1~3차 감사가 초기 스펙(`docs/02`)과 블로그 요약에 의존한 확증 편향 루프에 빠져 현행 조례(`제36조 제2항 제1호`)와 모순되는 R02 2003.12.30 오적용 및 연쇄 결함 12건이 잔존해 있었다.
- 정신론 대신 **1차 원문 추적 매트릭스 + 단일 정책 SSOT + 정적 기계 가드(`verify:legal`) + 조합 회귀 매트릭스 + 자동 설치 Git 훅 + GitHub Actions 4단 CI + AGENTS.md/전용 스킬** 6중 장치로 어느 세션·컴퓨터에서도 같은 오류가 구조적으로 통과할 수 없게 봉인했다.

#### 4) 주의사항 (Gotchas)
- `src/lib/rules/` 바깥 파일에 법령 기준일 리터럴(`'2003-12-30'`, `'2021-06-29'` 등)을 직접 적으면 `pre-commit` 훅과 CI의 `verify:legal`이 즉시 커밋/빌드를 차단한다. 반드시 `src/lib/rules/constants.ts` 또는 `policies.ts`를 import해서 사용할 것.
- `.githooks/pre-commit`과 `.githooks/pre-push`는 `.gitattributes`로 LF 줄바꿈이 고정되어 있으며, 절대 `--no-verify`로 우회하지 말 것.

---

### [2027-01-02 | LOCAL] 1단계 조회 결과(`/lookup`) 맥락 연결·정보 위계 재설계·정보몽땅 자동 검색·등기부 확인 가능/불가 분리

#### 1) 변경사항
- **맥락 연결형 1단계 신호·비교 엔진 보강 (`src/lib/reports/freeLookupSignals.ts`, `src/lib/reports/freeLookupSignals.test.ts`)**:
  - `getFriendlyProjectName`: DB 영문 `sub_type` 코드(`SHINTONG`, `PUBLIC_REDEV`, `MOA_INTEGRATED`, `GARO`, `PROMO_ZONE`, `STATION_ACTIVATION` 등)를 일반인 언어 사업 유형명으로 100% 매핑(기존 `SHINTONG`이 `일반 재개발`로 떨어지던 버그 수정).
  - `evaluateCutoffBuildingComparison` & `formatDateGapKorean`: 구역 권리산정기준일과 이 건물의 준공일을 직접 대조해 기간 차이(예: `약 19년 8개월 먼저 준공`)와 1줄 비교 결론(`1차 신축 기준 통과` / `기준일 이후 준공 · 탈락 고위험` / `도심공공복합은 연식과 무관하게 매매 취득일 주의` 등)을 생성.
  - `evaluateTransferStageContext`: 사업 진행 단계를 단순 회색 보조 문구가 아닌 **'지금 매수 시 입주권 승계 가능 여부(관리처분 전/후, 모아타운 조합설립 전/후, 도심공공복합 취득일 제한)'** 핵심 판정 맥락으로 승격.
  - `buildSeoulCleanupSearchUrl` & `extractCleanupSearchKeyword`: 서울시 정비사업 정보몽땅 링크를 메인 홈 대신 해당 사업장이 즉시 검색되는 공식 GET URL(`lscrMainIndx.do?scupBsnsSttus.asscNm=...`, 도심공공복합은 `datasearch/index.do?searchValue=...`)로 직결(DB에 개별 `cleanup_url`이 있으면 최우선 유지).
  - **2003.12.30 전환 경고 법령 정합성 교정 및 초보자 문구 개편**:
    - 2003.12.30 서울시 도시정비조례 부칙은 일반 재개발·촉진지구에만 적용하고 모아타운(`MOA_TOWN`)에서는 제외하도록 교정.
    - 일반 재개발 2000~2006 구축에는 `"구역 기준일(YYYY-MM-DD)과 별개로, 서울 일반 재개발은 서울시 조례에 따라 2003년 12월 30일 이후 다가구→다세대 전환도 입주권이 1개로 묶인다"`는 이유를 명시해 사용자 혼선 제거.
    - 1번 위험 항목의 전문 용어(`소유권보존등기일·지분 쪼개기`)를 `"준공 이후 집을 몰래 쪼갠 기록(지분 쪼개기)이 기준일 뒤에 없는지"` + `"빨간 줄이 그어진 과거 기록(말소사항)"`으로 쉽게 번역.
  - `FreeLookupHiddenRisk`에 `checkSource: 'REGISTRY_PDF' | 'MANUAL_CHECK'` 추가해 **등기부 PDF로 자동 검사 가능한 항목**과 **등기부 PDF를 올려도 알 수 없는 항목(다물권자 여부)**을 데이터 모델부터 엄격 분리.
- **1단계 조회 결과 카드 UI 위계 재편 및 이중 화살표 영구 제거 (`src/components/FreeLookupResultCard.tsx`)**:
  - 최상단 배지(`zone-status-badge`)에 구체적 사업 유형(`신속통합기획 재개발 구역`, `모아타운 구역`, `공공재개발 구역` 등)을 즉시 표시.
  - 기존 기계적 3칸 나열을 **[상단 풀와이드: 구역 기준일 VS 이 건물 준공일·기본 정보 + 1줄 비교 결론 + 정보몽땅 사업장 자동 검색 링크]** → **[하단 2열 핵심 거래 조건: (좌) 입주권 승계 가능 여부·진행 단계 / (우) 실거주 의무·토지거래허가구역 × 이 집 전용면적 맥락]**으로 재설계.
  - [2단] 숨은 위험 섹션을 **그룹 A(`등기부 PDF 올리면 2단계에서 자동 검사`)**와 **그룹 B(`등기부에도 안 나옴 · 계약 전 직접 확인 + 특약 필수`)**로 시각적으로 완전 분리해 다물권자 오해 차단.
  - 호수 선택 `<select>` 2곳을 투명 `opacity-0` `<select>` 오버레이 패턴으로 교체해 Windows/Chromium 환경의 이중 화살표(`▼ ⌄`)를 원천 차단.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck` (TypeScript strict 0건)
  - `npm run test` (**Vitest 14/14 파일 · 102/102 PASS**, `engine.test.ts` 45/45 및 `freeLookupSignals.test.ts` 13/13 포함)
  - `npm run build` (**Next.js 89/89 SSG 빌드 통과**)
- **다음 남은 항목**:
  - Vercel 자동 배포 완료 후 라이브 `/lookup` 페이지(`시흥동 869-43` 등) 시각·링크 최종 검수
  - 기존 로컬 브라우저 작업(네이버 서치어드바이저·구글 서치콘솔 소유권 등록, 실제 PDF 5~6건 업로드 QA, 래피드 실결제 1건 E2E)

#### 3) 결정 사유 (Why)
- 라이브 `/lookup` 실사용 피드백에서 ① `신속통합기획` 등이 뭉뚱그려진 배지, ② 핵심인 `관리처분 전` 정보가 작은 보조 텍스트로 묻힌 위계, ③ 기준일과 건물 준공일이 떨어져 맥락이 끊긴 구조, ④ 정보몽땅 메인 이동의 번거로움, ⑤ 초보자가 이해하기 어려운 등기부 전문 용어 및 2003.12.30 규정 맥락 누락, ⑥ 다물권자를 등기부로 알 수 있는 것처럼 오인시키는 배치, ⑦ 호수 드롭다운 이중 화살표가 확인되었다.
- 모든 항목을 개별 팩트 나열이 아니라 **'기준 ↔ 이 집' 비교 맥락**과 **'등기부 자동 검사 vs 계약 전 직접 확인' 투명 분리** 원칙으로 재구조화하여 이해도와 신뢰도를 동시에 높였다.

#### 4) 주의사항 (Gotchas)
- `cleanup.seoul.go.kr`의 사업장검색 GET 엔드포인트(`lscrMainIndx.do?scupBsnsSttus.asscNm=...`)는 `signguCode`에 5자리 행정코드(`11545`)를 함께 넘기면 결과가 0건이 되므로, `scupBsnsSttus.asscNm` 단일 파라미터만 전달해야 한다.
- Windows 환경에서 PowerShell 실행 정책으로 `npm`이 차단될 경우 `npm.cmd`를 사용하면 정상 실행된다.

---

### [2027-01-01 | LOCAL] 1단계 무료 주소 조회 UX·전용 결과 페이지(`/lookup`)·신호 버그·샘플 포지셔닝 전면 개편

#### 1) 변경사항
- **전용 조회 결과 페이지 신설 및 메인 전환 분리 (`src/app/lookup/page.tsx`, `src/components/LookupPageClient.tsx`, `src/components/AddressSearchForm.tsx`, `src/components/home/HeroSplitSection.tsx`, `src/lib/external/lookupService.ts`)**:
  - 주소 검색·모달 선택·샘플 칩 클릭 시 메인 히어로 아래에 끼워 넣던 방식을 폐기하고 전용 결과 페이지(`/lookup?address=...&unitName=...`, `robots: noindex, follow`)로 이동하도록 전환.
  - `/lookup` 상단에 `[메인으로]` · `[다른 주소 다시 검색하기]`(카카오 주소 검색 모달 즉시 오픈) 바를 배치하고, 메인 랜딩 섹션·딴 동네 샘플 카드·모바일 하단 플로팅 바 간섭을 완전히 차단.
  - `lookupService.ts`: 검증 완료(`VERIFIED`) 구역에 `zoneSlug`를 함께 반환해 권리산정기준일 카드에서 내부 구역 상세 페이지(`/zones/[slug]`)로 직결.
- **1단계 결과 카드 초보자 눈높이 3단 재편 (`src/components/FreeLookupResultCard.tsx`)**:
  - **최상단 1초 상태 판정 헤더**: 구역 포함·후보지·모아타운·도심공공복합·비정비사업·구역 미지정을 일반인 언어 배지+1줄 요약으로 즉시 판별 가능하게 개편하고, 법률명(`도시정비법` 등)·19자리 `PNU`·정상 지목(`지목: 대`)을 1단계 화면에서 완전 제거(도로/임야 등 특수 위험 지목일 때만 쉬운 경고 배지 노출).
  - **권리산정기준일 카드 보강**: 사업 유형별 기준일 의미 1줄 번역 + `sourceNoticeNo` 고시 근거 + `서울시 정비사업 정보몽땅 확인 ↗` 외부 공식 링크(`cleanupUrl` 폴백 포함) + `/zones/[slug]` 내부 구역 상세 링크 추가.
  - **단계 불일치 배너 제거**: 2000~2006 구축 건축물대장 PDF 추가 업로드 권장 배너를 1단계 상단에서 제거(`/inspect/new` 실제 업로드 단계에서만 노출).
  - **3단 논리 흐름 구축**: `[1단] 주소로 확정된 사실(중복 노란 토허제·전환 박스 제거)` → `[2단] 주소만으로는 절대 알 수 없는 위험(이 집 맞춤 체크리스트 2~3개)` → `[3단] 무료(1분 위험 건수 요약) vs 유료 정밀 리포트(29,000원 / 3건 패스 59,000원) 투명 비교 + 단일 메인 CTA + 유료 예시·3건 패스 보조 링크`.
  - `카톡·가족 공유` 버튼이 해당 물건의 전용 `/lookup?address=...` URL을 공유하도록 연결.
- **신호 엔진 버그 수정 및 회귀 테스트 보강 (`src/lib/reports/freeLookupSignals.ts`, `src/lib/reports/freeLookupSignals.test.ts`)**:
  - **토허제 범위 모순 수정**: `toheojeScope === 'ROAD_ONLY'`(예: 사당동 모아타운)일 때 `실거주 2년 필수`로 오표기되던 버그를 수정(`isFullToheoje` vs `isRoadOnlyToheoje` 엄격 분리).
  - **준공연도 조건 정교화**: 1972년·1991년 구축 등에 무분별하게 뜨던 2003.12.30 전환 부칙 경고를 제거하고, 실제 `2000~2006`년 전환 집중 구간일 때만 `hiddenRisks` 체크리스트에 정확히 반영.
- **샘플 진단서 포지셔닝 명확화 & 라이브 실측 UI 버그 3건 수정 (`src/components/xray/XrayReportMockCard.tsx`, `src/components/AddressSearchForm.tsx`, `src/components/FreeLookupResultCard.tsx`, `.gitattributes`)**:
  - `XrayReportMockCard.tsx` 및 모바일 미리보기 헤더에 무료 1단계 예시가 아닌 **`유료 정밀 X-ray 리포트 (29,000원) · 실제 예시`**(등기부 취소선·17대 대조·방어 특약·구청 전화 대본 포함)임을 명시.
  - 주소 입력칸 placeholder를 `서울 도로명·지번 주소 검색하기`로 축약해 데스크톱·모바일 잘림 해소.
  - `사당동 모아타운` 샘플 칩의 기본 호수를 실제 건물에 존재하는 `201호`로 교정(기존 `101호` 불일치 해소).
  - 호수 선택 `<select>` 2곳에 명시적 `appearance: none` + `backgroundImage: 'none'` 적용해 이중 드롭다운 화살표 해소.
  - `.gitattributes` 추가(`*.mjs text eol=lf`)로 Windows 체크아웃 시 `scripts/*.mjs` shebang CRLF로 인한 `hybridSync.test.ts` 파싱 오류 예방.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck` (TypeScript strict 0건)
  - `npm run test` (**Vitest 14/14 파일 · 99/99 PASS**, `engine.test.ts` 45/45 및 `freeLookupSignals.test.ts` 10/10 포함)
  - `npm run build` (**Next.js 89/89 SSG 빌드 통과**, `/lookup` 포함)
- **다음 남은 항목**:
  - Vercel 자동 배포 후 프로덕션 `/lookup` 화면 및 모바일 흐름 최종 확인
  - 기존 로컬 브라우저 작업(네이버 서치어드바이저·구글 서치콘솔 등록, 실제 PDF 5~6건 업로드 QA, 래피드 실결제 1건 E2E)

#### 3) 결정 사유 (Why)
- 라이브 사이트 브라우저 검수 결과, 메인 랜딩 하단에 1단계 결과가 끼어들고 바로 아래 딴 동네 샘플(`계약 보류 권고`)과 모바일 플로팅 바가 이어져 사용자 몰입과 신뢰가 깨지고 있었으며, `도시정비법`·`지목: 대`·`PNU` 같은 전문 용어와 `사당동 모아타운` 토허제 모순이 초보자 이탈을 유발했다.
- 결과 화면을 전용 `/lookup`으로 분리하고 **[확정 사실 → 주소로 못 보는 위험 → 무료/유료 경계 투명화]** 3단 흐름으로 재설계함으로써, 정보 신뢰도와 2단계 정밀 X-ray 전환 동기를 동시에 끌어올렸다.

#### 4) 주의사항 (Gotchas)
- Windows 환경에서 `git pull` 시 `scripts/*.mjs`가 CRLF로 변환되면 Vitest가 `#!/usr/bin/env node\r\n`을 파싱하지 못해 `hybridSync.test.ts`가 실패한다. `.gitattributes`의 `*.mjs text eol=lf` 규칙을 유지할 것.
- `FreeLookupResultCard.tsx`의 `isUnitLocked` 잠금 로직(집합건물 호수 미선택 시 대표 호수 fallback 금지)은 그대로 유지되었으므로 향후 수정 시 절대 해제하지 말 것.

---

### [2027-01-01 | REMOTE] 카카오 공식 주소 검색·선택 UI, 브이월드 오매칭 차단, 인터넷등기소 비주얼 가이드(1,100원 개정 반영), 초보자 다물권·공공복합 UX 일괄 패치

#### 1) 변경사항
- **주소 검색·선택 모달 및 없는 지번 오매칭 완전 차단 (`src/components/KakaoAddressSearchModal.tsx`, `src/components/AddressSearchForm.tsx`, `src/app/inspect/new/page.tsx`, `src/lib/external/vworld.ts`, `src/lib/external/lookupService.ts`)**:
  - 카카오 공식 최신 우편번호 서비스(`https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js`, `window.kakao.Postcode`) 인라인 레이어 모달(`embed`) 신설 — 메인 1차 조회와 `/inspect/new` 모두 주소 입력칸을 `readOnly` 선택 전용으로 전환해 **입력칸 클릭 시 무조건 주소 검색 모달이 열리고 실존 서울 도로명/지번을 목록에서 클릭 선택**하도록 강제(직접 오타 입력 경로 차단, 서울 외 지역 선택 시 즉시 차단, 선택 즉시 정규 지번으로 1차 조회 자동 실행).
  - `vworld.ts`: 브이월드 API 정상 응답(`status === 'NOT_FOUND'`) 시 `SEOUL_FALLBACK`으로 폴백하지 않고 `ADDRESS_NOT_FOUND`(422) 반환하도록 수정.
  - `lookupService.ts`: 좌표 미확보(`lon === null`) 폴백 시 `scoreZoneMatch >= 60` 명시 지번 일치가 아니면 엉뚱한 같은 동 타 구역 `INSIDE` 강제 매칭 원천 차단(`zone: null`).
  - `AddressSearchForm.tsx`: PostGIS 도입 후 구역 외가 된 샘플 칩(`사당동 1044-1`)을 라이브 실측 완료된 실존 구역 3종(`상도15구역 구축`, `신길15구역 도심공공복합`, `사당동 모아타운`)으로 갱신.
- **인터넷등기소 초보자 비주얼 가이드(실제 화면 이미지 11장) & 업로드 UI 전면 개편 & 2026.11.23 대법원 수수료 개정 반영 (`public/images/iros-guide/pc-step-1..6.png`, `public/images/iros-guide/mobile-step-1..5.png`, `src/components/IrosVisualGuide.tsx`, `src/components/LocalPdfMaskUploader.tsx`, `src/components/home/LandingInteractiveSections.tsx`)**:
  - 실제 최신 `www.iros.go.kr`(미래등기시스템) 접속 검증 및 사용자 제공 실제 화면 기준으로 **PC 6단계 + 모바일 앱 5단계 = 총 11장의 고해상도(2x Retina) 빨간 테두리·번호·취소선 안내 이미지**를 제작·탑재함.
  - `LocalPdfMaskUploader.tsx`: 숨겨져 있던 접힘 아코디언 구조를 전면 개편 — ① 업로드 드롭존 바로 위에 **3대 필수 규칙 카드**(`인터넷등기소 새창 열기 ↗`, `발급 1,400원 ❌ → 열람 1,100원 ✅ PDF 저장 가능`, `말소사항 포함 ✅ · 추가사항 3종 미체크`) 상시 노출, ② 정부24 건축물대장 슬롯에도 무료 발급 새창 링크 추가, ③ `IrosVisualGuide`를 **기본 펼침(`true`)**으로 전환하고 PDF 업로드 완료 시 자동 접힘 처리.
  - `IrosVisualGuide.tsx`: 접속 기기별 PC/모바일 자동 선택, 1단계씩 크게 넘겨보기 스텝퍼 + 전체 단계 한 번에 쭉 보기 토글 + 이미지 클릭 확대 라이트박스 + 안드로이드/iOS 공식 앱 바로가기 제공.
  - 2026년 11월 23일 개정·시행된 「등기사항증명서 등 수수료규칙」(인터넷 열람 `1,100원` / 인터넷 발급 `1,400원`)을 코드 전역에 반영해 구버전 `700원` 문구 전수 교정.
- **초보자 다물권 1입주권 원리 설명 & 4대 제품 결함 패치 (`src/components/MultiOwnerStoryCard.tsx`, `src/components/BlindSpotQuestions.tsx`, `src/lib/rules/engine.ts`, `src/lib/reports/freeLookupSignals.ts`, `src/lib/reports/reportModel.ts`, `src/components/report/PrecisionXrayReport.tsx`)**:
  - 고아 상태이던 `MultiOwnerStoryCard`에 **'등기부 PDF로 못 찾는 이유'**와 **'지방세 세목별 과세증명서(재산세) 10초 확인 3단계'**를 추가해 `/inspect/new` Q1, 리포트 `R06` 카드, 공부 결격 0건 카드에 연결 및 리포트 카톡 탭 하단에도 과세증명서 확인 3단계 가이드 추가.
  - `engine.ts` `evaluateR06`: `MULTI`/`UNKNOWN`/`CONFIRMED_SINGLE` 문구를 법률 직역체에서 초보자용 "1인 1입주권 원리 우선" 구조로 개편(판정 `severity`·`outcomeType` 불변).
  - `freeLookupSignals.ts`: `PUBLIC_COMPLEX`(도심 공공주택 복합사업) 구역 내 구축 빌라도 1차 무료 조회 상단에 우선공급기준일 현금청산 빨간 경고 배너(`public-complex-zone`) 표시.
  - `reportModel.ts`: `R15` 법조문 오기(`제2호` → `제3호`) 교정 및 `HOLD_CONTRACT` 시 `immediateAction`이 최우선 탈락 원인(`NON_REDEV` / `R03` / `R06` / `R08` / `R01`)별로 맞춤 분기되도록 수정.
- **회귀 테스트 추가 (`src/lib/external/lookup.test.ts`, `src/lib/reports/freeLookupSignals.test.ts`)**: 폴백 임의 지번 오매칭 차단 테스트 및 `PUBLIC_COMPLEX` 구축 1차 경고 테스트 추가.

#### 2) 진행사항
- **완료**: `npm run typecheck` 0건 / Vitest 14파일 **97/97 PASS** (`engine.test.ts` 45/45 포함) / `npm run build` 통과 / GitHub Push 및 Vercel 라이브 배포 검증 완료.
- **다음 남은 항목**:
  - 사용자 실제 등기부등본 PDF(열람용 1,100원 · 말소사항 포함) 5~6곳 업로드 E2E 실전 테스트
  - 로컬 브라우저 작업(구글 서치콘솔·네이버 서치어드바이저 등록, 래피드 실결제 1건 E2E)

#### 3) 결정 사유 (Why)
- 2026년 5월 12일 카카오 우편번호 레거시 도메인(`daumcdn.net`) 종료 및 `t1.kakaocdn.net` / `kakao.Postcode` 전환 공지를 실시간 검증해 공식 최신 엔드포인트로 적용했으며, 모바일 인앱 웹뷰 팝업 차단을 피하기 위해 `embed` 레이어 모달 방식을 채택함.
- 2026년 11월 23일 시행 대법원 수수료 개정(열람 1,100원 / 발급 1,400원)으로 구버전 `700원` 안내가 사용자 불신을 유발하고 있었고, `발급(출력) 1,400원`은 가상 PDF 프린터가 막히는 사례가 많아 `열람 1,100원` + `말소사항 포함` + `추가사항 3종 미체크 기본` 화면 모형 가이드를 직접 제공함.

#### 4) 주의사항 (Gotchas)
- `vworld.ts`에서 `ADDRESS_NOT_FOUND`는 브이월드 HTTP 200 응답의 `status === 'NOT_FOUND'`일 때만 반환한다. `VWORLD_API_KEY` 미설정 로컬 테스트나 브이월드 서버 장애 시에는 기존 `resolveSeoulFallbackAddress`가 유지된다.
- 인터넷등기소 수수료는 대법원규칙 개정에 따라 변동될 수 있으므로 향후 변경 시 `IrosVisualGuide.tsx`, `LocalPdfMaskUploader.tsx`, `LandingInteractiveSections.tsx` 3곳을 함께 갱신할 것.

---

### [2026-12-30 | REMOTE] 2-Layer 하이브리드 구역 DB(PostGIS 2,776 폴리곤) + 5대 법률·NON_REDEV 엔진 + OA-23063 Layer 2 패치 큐(Phase A+B) 완수

#### 1) 변경사항
- **하이브리드 DB 스키마 마이그레이션 및 실운영 DB 원격 적용 (`supabase/migrations/0006_hybrid_zone_db.sql`)**:
  - `seoul_zones`: `project_law`에 `NON_REDEV`(비정비사업 1차 필터) 추가, `verified_status`에 `MASTER_SYNCED`(Layer 1 공간 마스터 전용 · pSEO 미노출) 추가, Layer 1 컬럼(`external_source_key`, `external_source_dataset`, `source_sclas_code`, `source_propel_code`, `cleanup_url`, `boundary_source`, `boundary_updated_at`, `master_synced_at`) 및 Layer 2 컬럼(`base_date_compare_target`, `has_construction_start_exception`, `exception_clause_text`, `toheoje_area_threshold_m2`, `patch_updated_at`, `zone_lifecycle_status`) 추가 및 기존 50개 `VERIFIED` 구역 정합성 백필 완료.
  - `zone_patch_drafts` 테이블 신설(`CREATE_ZONE` · `UPDATE_META` · `CANCEL_ZONE` 이벤트 패치 승인 큐, `dedup_key` 멱등성 보장, RLS 활성화) 및 `admin_sync_logs` 제약 확장(`MOLIT_NOTICE`, `TOHEOJE_SYNC`, `LAYER1_MASTER_SYNC`, `ZONE_PATCH_DRAFT`, `ZONE_CANCEL_DRAFT`, `SYNC_ERROR`).
  - PostGIS RPC 2종 배포: `match_zones_by_point(p_lon, p_lat, p_buffer_meters)` (`ST_Covers` `INSIDE` > `ST_DWithin(10m)` `BORDER_TOUCH` + 개별 구역 > 촉진지구 전체 경계 `BZ401` > 비정비 > 도시재생활성화 `BZ604` + `VERIFIED` 우선 + 최소 면적 우선) 및 `upsert_seoul_zone_layer1(...)` (기존 `VERIFIED`의 Layer 2 판정 메타 절대 보호).
- **법률 판정 엔진·타입·좌표 보존·PostGIS 공간 매칭 개편 (`src/lib/rules/constants.ts`, `src/lib/rules/types.ts`, `src/lib/rules/engine.ts`, `src/lib/external/vworld.ts`, `src/lib/external/lookupService.ts`, `src/app/api/inspect/route.ts`, `src/lib/reports/freeLookupSignals.ts`, `src/lib/reports/reportModel.ts`, `src/components/FreeLookupResultCard.tsx`, `src/lib/seo/zones.ts`)**:
  - `vworld.ts`: `getCoord` 응답의 WGS84 `(lon, lat)` 보존 및 `vworld:v2:` 캐시 키 갱신.
  - `lookupService.ts`: `parcel_zone_map` → `match_zones_by_point` PostGIS 1순위 공간 매칭 전환. 폴리곤 외부 일반 빌라를 같은 법정동의 타 구역 `INSIDE`로 강제 오매칭하던 구조 영구 폐기(`boundary_geom IS NULL` 미반영 구역은 지번 정확 일치 시에만 매칭, 그 외 `unmappedDongCandidates` 안내).
  - `engine.ts`: `resolveCutoffComparisonRule`을 Layer 2 컬럼(`hasConstructionStartException`, `baseDateCompareTarget`)에 직결, `evaluateR01`에 `PRIVATE_COMPLEX`(도심복합개발법 제28조) 편입 및 `NON_REDEV` 분리, `evaluateR14` 법령 표기를 폐지된 `국계법 제118조` → **「부동산 거래신고 등에 관한 법률」 제10조·제11조**로 교정 및 대지지분 기준면적(`toheojeAreaThresholdM2` 6㎡/15㎡) 이하 시 `ORANGE` 확인 분기 추가, `evaluateR17`에 `NON_REDEV` `RED` 1차 차단 및 `MASTER_SYNCED` Layer 2 미검수 경고(`ORANGE`) 추가.
- **Layer 1 서울플랜+ 마스터 & 폴리곤 Bulk Sync 구축·실행 (`scripts/sync-seoulplan-master.mjs`, `scripts/sync-seoulplan-master.d.mts`, `.github/workflows/seoulplan-master-sync.yml`, `package.json`)**:
  - `OA-22712` SHP(`.zip`, `EPSG:5174` → `WGS84` `proj4` 변환, PostGIS PROJ 대비 오차 4cm 검증) + 선택적 `OA-23112`~`23115`(`vnBsnsNmtn`, `vnBsnsSmalNmtn`, `vnBsnsRrgnPrmt`, `vnBsnsSttAr`) 결합 스크립트 작성 및 실운영 Supabase 적재 완료(**2,776/2,776건 성공 · 실패 0건 · 기존 `VERIFIED` 50곳 중 43곳 공간 폴리곤 자동 결합 · 준공 완료 537건 `COMPLETED` 격리**).
- **Layer 2 이벤트 고시 패치 파이프라인 & `/admin/sync` 1클릭 승인 UI/API (`scripts/sync-seoul-gazette.mjs`, `scripts/sync-seoul-gazette.d.mts`, `.github/workflows/seoul-gazette-sync.yml`, `src/app/api/admin/sync/route.ts`, `src/app/admin/sync/page.tsx`)**:
  - 죽은 `event.seoul.go.kr`(`HTTP 404`) 크롤링 폐기 → **`OA-23063`(`seoulCnMst`) 서울시보 일간 Open API + 공식 PDF `pdfjs-dist` 목차 사전필터 파싱 + 국토부 도심공공복합 공고 + 서울시 토허제 현황(`land.seoul.go.kr`)** 3원화 수집기 + `gemini-3.5-flash-lite` 구조화 패치 추출(`CREATE_ZONE` · `UPDATE_META` · `CANCEL_ZONE`)로 전면 교체. 침묵 실패 제거(오류 시 `admin_sync_logs(SYNC_ERROR)` + 텔레그램 경보 + 전체 실패 시 non-zero 종료).
  - `/admin/sync`에 **고시 패치·해제 승인 탭**과 상단 하이브리드 DB 현황(검증 발행 · 공간 폴리곤 · 대기 패치 수) 추가, `APPLY_PATCH_DRAFT` / `DISMISS_PATCH_DRAFT` 1클릭 승인·해제 반영 구현.
- **회귀 테스트 확장 (`src/lib/rules/engine.test.ts`, `src/lib/external/lookup.test.ts`, `src/lib/reports/freeLookupSignals.test.ts`, `src/lib/external/hybridSync.test.ts`)**: `H-T01~H-T05`, PostGIS 선택기, `NON_REDEV`/`BORDER_TOUCH`/`MASTER_SYNCED` 신호, 서울플랜+ 코드·서울시보 PDF 파싱 테스트 등 11건 추가.

#### 2) 진행사항
- **완료**:
  - 실운영 Supabase DB(`swcurvexznsnvtcstdgd`)에 `0006_hybrid_zone_db.sql` 적용 및 Layer 1 2,776 폴리곤 적재 완료
  - 실운영 PostGIS 매칭 검증 통과: 동일 영등포구 신길동 내 `신길15구역(PUBLIC_COMPLEX)`·`신길16-2구역(URBAN_REDEV)` 정확 분리, `사당17구역`·`사당동 모아타운` 정확 분리, `서빙고역/삼각지역/왕십리역B(NON_REDEV)` 정확 매칭, `강남 테헤란로` 구역 외 `0건` 확인
  - 실운영 Layer 2 `sync-seoul-gazette.mjs` 실행 검증 통과(`OA-23063` 3개 최신 서울시보 PDF 스캔 + 국토부 + 토허제 정상 완료)
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 14파일 95/95 PASS (`engine.test.ts` 45/45 포함) / Next.js 88/88 SSG 빌드 통과(pSEO 50구역 슬림 유지)**
- **다음 남은 항목**:
  - (선택) 서울 열린데이터광장 인증키 발급 시 GitHub Actions Secrets에 `SEOUL_OPEN_DATA_API_KEY` 등록(미등록 시에도 `OA-22712` SHP 전체 다운로드 및 `OA-23063` `sample` 키 최신 5회차 일간 스캔은 무중단 정상 작동)
  - 기존 로컬 브라우저 작업(네이버 서치어드바이저·구글 서치콘솔 소유권 등록 및 래피드 실결제 1건 E2E) 유지

#### 3) 결정 사유 (Why)
- 2026년 12월 기준 공공데이터 팩트체크 결과 `OA-2253`은 `2025.11.12` 영구 종료되었고, 서울플랜+ 현황은 `OA-23112`~`23115` 4종으로 분리되어 있으며, `OA-22712` SHP(`.prj` = `EPSG:5174`)에 `BZ502`(도심공공복합 34곳)와 비정비사업(`BZ302`/`BZ303`/`BZ306`/`BZ604`) 및 준공 완료 구역까지 모두 들어 있음을 확인했다.
- `MASTER_SYNCED` 상태를 `VERIFIED`와 분리해 2,776개 폴리곤을 PostGIS 매칭에는 즉시 투입하되, pSEO(`/zones`, `/sitemap.xml`)는 Layer 2 검증이 끝난 50개+ 구역만 노출함으로써 얇은 페이지 양산에 따른 SEO 페널티를 방지했다.
- `OA-23063`(`seoulCnMst`) 공식 일간 API가 `2026.08.31` 신규 개방된 것을 확인해 깨진 HTML 크롤링을 공식 PDF 파싱으로 전면 대체했다.

#### 4) 주의사항 (Gotchas)
- `OA-22712` SHP 좌표계는 `EPSG:5179`가 아니라 **`EPSG:5174`(Bessel 1841, 중부원점 보정 `127.0028902777778`)**이다. `proj4` 문자열의 `+towgs84=-115.80,474.99,674.11,1.16,-2.31,-1.63,6.43`을 임의 변경하면 약 300m 위치 오차가 발생하므로 절대 수정하지 말 것.
- `seoul_zones`의 `BZ401`(재정비촉진지구 전체 경계)과 `BZ604`(도시재생활성화지역)는 개별 구역 폴리곤을 감싸는 광역 래퍼이므로 `match_zones_by_point`의 Tier 0~3 우선순위 정렬을 유지해야 한다.
- `scripts/sync-seoul-gazette.mjs`는 프로젝트 표준 Gemini 모델(`process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'`)을 사용한다(`gemini-2.5-flash`는 신규 사용자 대상 종료로 404 반환됨).
- `VERIFIED` 50곳 중 7곳(최근 신규 후보지 등)은 `2026.09` 반기 `OA-22712` SHP에 아직 미반영(`boundary_geom IS NULL`)이므로, `lookupService.ts`의 `unmappedDongCandidates` + exact jibun(`score >= 60`) 보완 로직을 유지해야 한다.

---

### [2026-12-27 | LOCAL] 17대 법령·조례·판례 3차 전수 교차 감사 및 8대 핵심 결함 통합 수정

#### 1) 변경사항
- **법령 오적용 수정 (`src/lib/rules/engine.ts`, `src/lib/rules/types.ts`, `src/components/BlindSpotQuestions.tsx`, `src/app/inspect/new/page.tsx`)**:
  - **`R05` 모아타운 양도제한 예외 요건 교정**: 소규모주택정비법 제24조 제2항·시행령 제22조 기준(**1세대 1주택 5년 소유·3년 거주**)을 적용하도록 수정(기존 도시정비법 10년·5년 오적용으로 인한 모아타운 정상 매물 `RED` 오판 제거). `BlindSpotQuestions.tsx` Q4 안내도 사업 유형별(모아타운 5년·3년 / 일반 재개발 10년·5년)로 동적 분기. 다물권자(`MULTI`)는 1세대 1주택 미충족으로 예외 배제, `2018.01.24` 부칙은 재개발(`!isMoa`)에만 적용.
  - **`R02` 모아타운 다가구→다세대 전환 기준 교정**: 모아타운(`MOA_TOWN`)은 서울시 도시정비조례 2003.12.30 부칙이 아닌 **서울시 빈집 및 소규모주택 정비에 관한 조례 제37조 제2항 제1호(구역 권리산정기준일 후 전환)**를 적용하도록 분기. 일반 재개발의 `2003-12-30` 당일 전환은 부칙 원문("이 조례 시행 전")에 따라 `ORANGE` 경계 확인으로 정밀화.
  - **`R03` 도심공공주택복합사업 2025.08.01 개정 시행 반영**: 공공주택 특별법 제40조의10 개정('기준일 이전 계속 소유자로부터 매수 + 매수인 자연인 무주택 + 1회 승계 한정') 반영 및 현 소유자 취득일(`currentOwnerAcquiredDate > cutoff`) 대조로 이미 1회 거래된 2회차 물건의 승계 불가 위험을 명확히 경고.
  - **`R06`·`R07`·`R10`·`R15`·`R16` 법령 정교화**: `R06` 조합설립인가 전/후 법리 구분, `R07` 모아타운 근거(주택공급에 관한 규칙 제54조) 병기, `R10` 대법원 2025.8.14 선고 2022다228230 판결 및 모아타운 5년·3년 예외 분기, `R15` 기준일 이전 기존 분리 소유 예외 안내, `R16` 2008.07.30 기준을 건축허가일(`permitDate`) 1순위로 판정 및 최신 권리산정기준일 고시 촉진구역의 과잉 `RED` 방지.
- **런타임 파이프라인 결함(False Negative / Dead Rule) 수정 (`src/app/api/inspect/route.ts`, `src/lib/rules/engine.ts`)**:
  - `api/inspect/route.ts`의 가짜 기본값(`exclusiveAreaM2 ?? 36.5`, `landShareM2 ?? 24.8`, `exclusiveUsage ?? 'RESIDENTIAL_VILLA'`) 제거 → 나대지(토지 단독)가 가짜 36.5㎡ 빌라로 둔갑해 `R08`·`R09`를 통과하던 치명적 False Negative 원천 차단. 단독·나대지 토지면적은 `parcel.totalLandAreaM2` 실데이터로 연결하고, 면적 미확인(`<= 0`) 시 `R09 ORANGE` 경고.
  - `buildingLedgerUnavailable` 플래그 신설 및 `api/inspect/route.ts` 실연결 → 건축물대장 자동 조회 실패 시 `R11`이 "허가 건축물" 거짓 `PASS`를 반환하던 Dead Rule 결함을 `ORANGE` 확인 경고로 교정.
- **사용자 노출 금지 코드 누출 3건 제거**: `R12` `(RED)`, `R08` `R09`, `R16` `도촉법` 문자열을 순수 한국어 표현으로 정화.
- **회귀 테스트 8종 추가 (`src/lib/rules/engine.test.ts` `L-T01~L-T08`)**: 17대 룰 전체 사용자 노출 문구의 금지어 0건 자동 검증(`L-T08`) 포함.

#### 2) 진행사항
- **완료**:
  - 1차 법령(도시정비법·소규모주택정비법·공공주택특별법·도시재정비촉진법·서울시 도시정비조례·서울시 빈집조례·주택공급규칙·2025.10.16 서울 전역 투기과열지구/아파트 토허제 지정) 및 50개 구역 시드 전수 교차 검증 완료
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 13파일 84/84 PASS (`engine.test.ts` 40/40 PASS) / Next.js 88/88 SSG 빌드 통과**
- **다음 남은 항목**:
  - 향후 실제 운영 시 `parcel_zone_map` 정밀 필지-구역 매핑 확장(현재 PNU 미매핑 필지는 법정동 기준 후보 매칭 폴백이므로 추후 연속지적도·구역계 폴리곤 기반 정밀화 권장)

#### 3) 결정 사유 (Why)
- 물딱지(현금청산·합산분양) 판정은 서비스의 본질이므로, 일반 재개발(도시정비법) 규칙을 모아타운(소규모주택정비법)에 그대로 적용해 정상 매물을 물딱지로 오판하는 False Positive(`R02`, `R05`, `R16`)와, 가짜 기본 면적·하드코딩 `false` 때문에 실제 나대지 과소필지·무허가건축물을 정상으로 통과시키는 False Negative(`R09`, `R11`)를 동시에 제거해야 했다.

#### 4) 주의사항 (Gotchas)
- `src/app/api/inspect/route.ts`에서는 절대 `exclusiveAreaM2`나 `landShareM2`에 임의의 양수 기본값(`36.5`, `24.8` 등)을 넣지 말 것. 값이 없으면 `0`으로 전달해 `engine.ts`가 정직하게 `ORANGE`(공부 확인 필요)로 경고하게 해야 한다.
- 2025.10.16 대책으로 서울 25개구 전역이 투기과열지구(`is_speculative_zone: true`)로 유지 중이나, 서울 전역 토지거래허가구역은 아파트 중심(비아파트 빌라 제외, 단 서울시 개별 정비구역 토허제 지정 구역은 빌라 포함)이므로 구역별 `toheoje_scope`(`ALL` vs `ROAD_ONLY`)를 임의로 전역 `ALL`로 덮어쓰지 말 것.

---

### [2026-12-27 | LOCAL] 사업 유형·고시 시점별 권리산정기준일 3분화(`R01`) + 타임라인 역전 버그 수정 + 32번 라이브 QA 완료

#### 1) 변경사항
- **법령·서울시 고시·모아통합기획(2026.10) 기준 단일 진실 원천 구축 (`src/lib/rules/constants.ts`, `src/lib/rules/types.ts`, `src/lib/rules/engine.ts`, `src/app/api/inspect/route.ts`)**:
  - `SEOUL_ORDINANCE_DATES.MOA_REFORM_2026_10 = '2026-10-01'` 상수 및 `CutoffTriggerType`(`'PRESERVATION_REG' | 'CONSTRUCTION_START_EXEMPTION' | 'APPROVAL_OR_PRESERVATION'`) 타입 추가, `api/inspect/route.ts`에서 `zone.cutoffTriggerType`을 `RuleInput`에 실연결.
  - `resolveCutoffComparisonRule` 순수 함수를 신설해 사업 유형·시점별 법정 비교 시점을 3분화:
    1. **일반 재개발 · 신속통합기획 · 재정비촉진지구**: **소유권보존등기일(구분소유 확보)** 기준 — 기준일 전 착공·준공이더라도 보존등기가 기준일 다음 날 이후면 원칙적 `RED` 차단(기준일 전 사용승인 완료 시 대법원 구분소유 성립 법리·구청 서면 확인 안내 병기).
    2. **기존 모아타운 (2026.10 개편 이전 지정 구역)**: **착공신고일(고시문 단서 예외)** 기준 — 착공 > 기준일이면 `RED`, 기준일까지 건축허가·착공신고 완료 후 준공·보존등기된 경우 기존 일괄 `RED` 오판을 바로잡아 `ORANGE`(고시문 단서 예외 및 조합설립인가 전 소유권 확보 조건 확인)로 분기.
    3. **신규 모아타운 (2026.10 모아통합기획 개편 · 2026.11.02 공모 접수 개시 이후)**: 착공신고 예외 배제, **소유권보존등기 접수일** 기준으로 통합 강화(`RED`).
- **리포트 타임라인 역전 버그 수정 및 UI 정합성 통일 (`src/lib/reports/reportModel.ts`, `src/lib/reports/freeLookupSignals.ts`, `src/lib/reports/sampleReportData.ts`, `src/components/xray/XrayReportMockCard.tsx`)**:
  - `buildTimelineForRule`과 `buildComparisonRowsForRule`이 `resolveCutoffComparisonRule`을 공유하도록 개편해, 신통기획 기준일 전 착공·후 보존등기 물건에서 엔진은 `RED`인데 타임라인은 착공일 기준 '기준일 이전'으로 그려지던 역전 버그를 원천 해소.
  - 상도15구역(신통기획) 샘플 리포트 및 메인 목업 카드의 법정 기준 시점을 `착공신고일` → `소유권보존등기일 (법정 기준)`으로 교정.
  - 무료 1차 조회 경고 배너(`freeLookupSignals.ts`)도 기존 모아타운(착공 예외) vs 신규 모아타운·재개발·신통기획(소유권보존등기 기준)으로 안내 문구 분기.
- **신규 단위 테스트 5종 추가 (`src/lib/rules/engine.test.ts` `B-T01~B-T04`, `src/lib/reports/freeLookupSignals.test.ts`)**.
- **래피드 상품 3종(`ppAbJ`, `QRaKk`, `YnnAR`) 운영 보정 완료**: 구매자 설문 문구에서 헷갈리는 `리포트 ID` 제거(`방금 검사하신 서울 지번 주소`), 상품명·상세 설명 `14대 → 17대` 및 내부 코드 정리 완료.

#### 2) 진행사항
- **완료**:
  - 로컬 PC 개발 환경(Git · Node.js LTS · 저장소 클론 · `npm install`) 구축 완료
  - 32번 통합 패치(`d6b1413`) 라이브 프로덕션(`https://jegaebaltester.vercel.app`) 브라우저 DoD 5/5 전부 PASS 검증(스캔 PDF 차단 + `/api/inspect` 0건, `상도동 279-20` 건축물대장 슬롯, 일반건축물 `종로구 가회동 1-1` 2슬롯, `/sample-report` 교차 대조표 및 금지어 0건)
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 13파일 76/76 PASS (`engine.test.ts` 32/32 포함) / Next.js 88/88 SSG 빌드 통과**
- **다음 남은 항목**:
  - Vercel 자동 배포 완료 후 `/sample-report` 및 메인 목업의 `소유권보존등기일 (법정 기준)` 반영 확인
  - (선택) 래피드 단건 상품(`ppAbJ`) 썸네일 이미지 내 `14대` 이미지 텍스트 → `17대` 교체 및 본인 카드 실결제 1건 E2E 최종 테스트

#### 3) 결정 사유 (Why)
- **도시정비법 제77조 제1항 제4호**, **소규모주택정비법 제24조·제28조의2**, **상도15구역 1심 판결(서울시 착공 구제 처분 취소)**, **서울시 2026년 10월 모아통합기획 개편(2026.11.02 접수 개시 · 신규 공모 구역 보존등기 접수일 강화)** 원문을 직접 교차 확인한 결과, 기존 `evaluateR01`의 4시점 일괄 `RED`는 기존 모아타운의 고시 단서 예외를 과도하게 `RED` 오판하고, 반대로 `reportModel.ts`는 신통기획 물건에 착공일을 1순위로 찍어 엔진과 타임라인이 서로 모순되는 구조적 결함이 있었다.
- 엔진(`engine.ts`)·리포트 모델(`reportModel.ts`)·무료 조회(`freeLookupSignals.ts`)가 모두 단일 함수 `resolveCutoffComparisonRule`을 참조하도록 통합해 추후 법령·조례 변경 시 한 곳만 수정해도 전체 화면이 동기화되게 했다.

#### 4) 주의사항 (Gotchas)
- `seoul_zones.cutoff_trigger_type` 기본값은 `'APPROVAL_OR_PRESERVATION'`이므로, `resolveCutoffComparisonRule`은 이 기본값을 만났을 때 무조건 `PRESERVATION_REG`로 덮어쓰지 않고 `projectLaw === 'MOA_TOWN'` + `rightsCutoffDate < '2026-10-01'` 조건으로 기존 모아타운 예외를 자동 판별한다. 추후 2026.10 이전 구역이라도 개별 고시에서 보존등기 기준을 명시했다면 DB의 `cutoff_trigger_type`을 `'PRESERVATION_REG'`로 명시하면 즉시 오버라이드된다.
- `src/lib/reports/reportModel.ts`의 `buildTimelineForRule`은 엔진이 `RED`일 때 1순위 날짜가 기준일 이하인 경우 실제 초과 날짜를 자동 탐색해 타임라인 역전 모순을 막도록 방어되어 있으므로, 이 가드를 제거하지 말 것.

---

### [2026-12-27 | REMOTE] 32번 명세 — 보안 가드 · 법원×구청 교차 검증(X01~X04) · 업로드 슬롯 · 크레딧 보호 통합 패치 완료

#### 1) 변경사항
- **명세 보관**: `docs/32_SECURITY_CROSSCHECK_AND_UPLOAD_PATCH.md` 추가.
- **[P0-1] 스캔·사진 PDF 100% 원천 차단 + 말소사항 포함 0.1초 검증 (`src/lib/parsers/maskPiiClient.ts`, `src/components/LocalPdfMaskUploader.tsx`, `src/lib/parsers/maskPiiClient.test.ts`)**:
  - 모든 페이지 `page.getTextContent()`의 공백 제거 총 글자수(`totalTextChars`)를 Canvas 렌더링·전송 전에 사전 집계해 `< 30`이면 `SCAN_PDF_BLOCKED`를 즉시 throw해 스캔·사진 PDF의 서버 전송을 원천 차단.
  - `isCancellationIncluded`(`말소사항` 포함 여부), `pdfSha256`(브라우저 `crypto.subtle` SHA-256), `ownerNamesSha256`(실명 미전송 단방향 해시), `registryPurposeHint` 및 정부24 건축물대장 PDF 비식별 추출(`extractManualBuildingLedgerFromTexts`) 추가.
  - 현재 유효사항 전용 등기부 감지 시 주의 배너 및 인지 체크박스 미체크 상태에서 검사 실행 버튼 비활성화.
- **[P0-2] `/inspect/new` 건축물대장 PDF 스마트 업로드 슬롯 + 일반건축물 2슬롯 자동 분기 + 집합건물 호수 피커 (`src/app/inspect/new/page.tsx`, `src/components/LocalPdfMaskUploader.tsx`, `src/lib/external/buildingHub.ts`)**:
  - `requiresManualBuildingLedger === true`일 때 유령 안내 배너 대신 실제 `정부24 건축물대장 PDF 업로드 (선택 권장)` 파일 슬롯 노출.
  - 일반건축물(`isCollectiveBuilding === false`) 조회 시 동·호수 입력창 자동 숨김 + `토지 등기부등본 PDF` + `건물 등기부등본 PDF` 2슬롯 자동 분기 및 브라우저 로컬 소유자 해시 비교(`ownerNameHashMatch === false` 시 `R15` 분리 취득 자동 트리거).
  - 집합건물(`isCollectiveBuilding === true`) 호수 미입력/표기 불일치(`unitMatchStatus: 'MANUAL_SELECT_REQUIRED'`) 시 `/inspect/new`에도 실제 건축물대장 동·호수 드롭다운 피커 노출.
- **[P0-3] 법원(등기부) × 구청(건축물대장) 교차 검증 엔진(`X01~X04`) + 대조표 UI + `X-T01~X-T05` (`src/lib/rules/types.ts`, `src/lib/rules/engine.ts`, `src/lib/reports/reportModel.ts`, `src/lib/reports/sampleReportData.ts`, `src/components/report/PrecisionXrayReport.tsx`, `src/lib/rules/engine.test.ts`)**:
  - `evaluateCrossChecks`: `X01`(등기부 주거 vs 대장 비주거 → `RED`, 구청 우선), `X02`(대장 위반건축물 → `ORANGE`), `X03`(전유면적 3% 이상 오차 → `ORANGE`), `X04`(2000~2006년 구축 다세대 `API_ONLY` → `ORANGE`) 구현 및 `overallGrade` 반영.
  - `/sample-report` 및 모든 `/report/[id]` 상단(핵심 해부 바로 아래)에 `법원 등기부 vs 구청 건축물대장 교차 대조표` 4행 렌더링(영문 코드 `RED`·`ORANGE`·`PASS`·`X01~X04` 미노출).
  - `engine.test.ts`에 `X-T01~X-T05` 5종 추가해 총 **28/28 PASS** 달성.
- **[P0-4] 중복 업로드 Idempotency + 원자적 크레딧 차감 + `'PASS'` 역변환 제거 (`src/lib/store/reportStore.ts`, `src/app/api/inspect/route.ts`)**:
  - 동일 `guest_session_hash` + `pnu` + `unit_name` + `pdfSha256` 최근 24시간 중복 업로드 시 기존 `reportId`(해제 상태 포함) 재반환(`findRecentDuplicateAuditReport`).
  - `consumeRedeemOrderCredit`에 `.eq('remaining_credits', expectedCurrent).gt('remaining_credits', 0).select('order_id')` 원자적 조건 적용해 동시 클릭 레이스 컨디션 차단.
  - `saveAuditReport`에서 `'PROPERTY_CLEAR'` → `'PASS'` 역변환 코드 완전 삭제.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 13파일 71/71 PASS (`engine.test.ts` 28/28 포함) / Next.js 88/88 SSG 빌드 통과**
  - 기존 결제 10분 운영자 확인 안내·푸터 `통신판매업` 미노출·전역 `도시정비법`/`㎡`/`인식 오류` 정책 100% 보존
- **다음 남은 항목**:
  - Vercel 프로덕션 배포 후 브라우저 라이브 QA (스캔 PDF 차단 + `/api/inspect` 0건 검증, `상도동 279-20` 건축물대장 슬롯, 일반건축물 2슬롯, `/sample-report` 교차 대조표 검증)

#### 3) 결정 사유 (Why)
- 브라우저 텍스트 레이어가 없는 스캔·사진 PDF가 서버로 전송될 경우 PII 마스킹 누락 위험이 생기므로, Canvas 렌더링 자체보다 앞선 1차 패스에서 `totalTextChars < 30`이면 즉시 차단하도록 설계했다.
- 교차 검증(`X01~X04`)은 `evaluateCrossChecks`로 순수 함수 분리 후 `overallGrade`와 `buildPrecisionReportData`에 연결함으로써, 기존 17대 점검표 계약(`T01~T23`)을 100% 유지하면서도 기존/신규 모든 리포트에 4행 교차 대조표를 즉시 렌더링할 수 있게 했다.

#### 4) 주의사항 (Gotchas)
- `LocalPdfMaskUploader.tsx`의 `ownerNamesSha256` 비교는 브라우저 메모리 내에서만 해싱해 boolean 일치 여부만 전송한다. 향후 일반건축물 확장 시에도 원문 성명 문자열을 서버 페이로드에 절대 포함하지 않는다.
- Idempotency 중복 조회는 `normalized_input` JSONB의 `pdfSha256` 값을 활용하므로 별도 DB 스키마 변경 없이 즉시 동작한다.

---

### [2026-12-26 | REMOTE] 31번 명세 — 20년 실전 전문가 기준 무결점 검수 및 정합성 5대 패치 완료

#### 1) 변경사항
- **명세 보관**: `docs/31_EXPERT_AUDIT_AND_CONSISTENCY_PATCH.md` 추가.
- **[패치 #1] 대표 호수 fallback 전면 금지 + 집합건물 실제 동·호수 드롭다운 (`src/lib/external/buildingHub.ts`, `src/lib/reports/freeLookupSignals.ts`, `src/components/FreeLookupResultCard.tsx`, `src/components/AddressSearchForm.tsx`, `src/components/home/HeroSplitSection.tsx`)**:
  - `buildingHub.ts`에서 국토부 건축HUB API의 `pageNo=1&numOfRows=100` 누락으로 전유부가 1건(`1609`)만 반환되던 근본 원인을 수정하고, 최대 10페이지 병렬 페이지네이션으로 전체 동·호수 및 전유부 용도·면적을 수집(`hub:v2:${pnu}` 지번 스냅샷 캐시).
  - 동·호수 미입력 시 `exposList[0]` 대표 호수 fallback 로직을 전면 삭제하고 건물 유형으로 분기:
    - **일반건축물(단독·다가구·단독 근생)**: 호수 선택 없이 건물 표제부 기준 주용도·연면적·위반 표기 즉시 완료 출력.
    - **집합건축물(빌라·다세대·아파트·근생복합)**: 지번만 깔끔히 표시하고 전유부 용도·전용면적·호수별 위반 표기 칸을 `호수 선택 시 즉시 확인` 상태로 잠금 처리. 건물 내 근생 혼재 감지 시 `이 건물 내 근린생활시설 혼재 감지 · 내 호수 선택 필수` 주의 배지 노출. 잠금 항목 바로 위에 동→층→호수 오름차순 정렬된 실제 호수 드롭다운 배치(목록 미제공 지번은 인라인 호수 입력창 자동 전환). 호수 탭 한 번으로 해당 호수 전유부 용도(근생 경보 포함)·전용면적 즉시 해제.
- **[패치 #2] `/sample-report` 및 `/zones` 상도15구역 2026.12 실제 현황 100% 통일 (`src/lib/reports/sampleReportData.ts`, `src/lib/reports/reportModel.ts`, `src/components/report/PrecisionXrayReport.tsx`, `src/lib/seo/zones.ts`, `src/app/zones/page.tsx`, `src/app/zones/[slug]/page.tsx`)**:
  - 상도15구역 전체(헤더·요약·17대 점검표·전화 대본·특약·`/zones`)를 `사업시행계획인가(공람) 단계 (신탁방식 · 관리처분인가 이전)`으로 통일(2025.04.03 정비구역 지정 · 2025.12.18 사업시행자 지정 · 2026.11.26 공람 기준).
  - 신탁방식 실무 명칭(`동작구청 주거정비과 / 사업시행자(신탁사)`)으로 교정하고, 핵심 해부 카드 하단에 2022.01.28 소급 기준일 예외·행정소송 리스크 실무 주석(`expertNote`) 추가.
  - `/zones` 및 `/sample-report`에서 `후보지`, `조합설립·신탁지정 단계`, `조합 사무실` 잔존 문자열 0건 달성.
- **[패치 #3] 토지거래허가구역 임의 만료일(`2027-06-30`) 전면 제거 (`supabase/seed/seoul_zones_seed.json`, 원격 Supabase `seoul_zones` DB, `src/lib/seo/zones.ts`, `src/lib/reports/reportModel.ts`)**:
  - 상도15구역은 실제 검증 고시 만료일 `2027-01-28`로 교정하고, 임의 일괄 입력되어 있던 나머지 45개 구역의 `toheoje_until: "2027-06-30"`을 시드 JSON과 원격 Supabase 프로덕션 DB 모두 `null`로 정화. 미확인 구역은 `지정 구역 · 만료일 최신 고시 확인 필요`로 표기.
- **[패치 #4] 푸터 및 사업자 정보 모달 `통신판매업` 코드·필드 완전 삭제 (`src/components/FooterLegalLinks.tsx`)**:
  - 미신고 상태인 통신판매업 신고번호 상수 및 조건부 행을 완전히 제거해 전역 DOM 내 `통신판매업` 0건 유지.
- **[패치 #5] 전역 면적 단위 `㎡` 및 법률명 `도시정비법` 통일**:
  - `src/` 전역(`engine.ts`, `reportModel.ts`, `defenseKit.ts`, `PrecisionXrayReport.tsx`, 홈·리포트 UI 컴포넌트 등) 및 가이드 마크다운의 `도정법` 40건을 `도시정비법`으로 통일(`m²` 0건 확인).

#### 2) 진행사항
- **완료**:
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 12파일 62/62 PASS / Next.js 88/88 SSG 빌드 통과**
  - 전역 `도정법`, `m²`, `통신판매업` 0건 및 시드·원격 Supabase DB 45개 임의 `2027-06-30` 정화 완료
  - 결제 후 10분 운영자 확인 문구 및 기존 결제 흐름 무변경 유지 확인
- **다음 남은 항목**:
  - Vercel 프로덕션 배포 완료 후 라이브 브라우저 QA (`사당동 1044-1` 호수 미입력 드롭다운 → `101호` 근생 / `1609호` 공동주택 전환, `/sample-report`, `/zones` 실검증)
  - 운영자 직접 실행: 실제 등기부등본 PDF 5건 `/inspect/new` 실전 QA 통과 후 외부 부동산 블로거·카페 협업 착수

#### 3) 결정 사유 (Why)
- 외부 재개발 블로거·카페 협업 전, 실무 고수들이 3초 만에 "AI 더미"로 판정하는 3대 결함(대표 호수 오판, 상도15구역 구버전 사업단계 충돌, 일괄 하드코딩된 토허제 만료일)을 근본 API·DB·UI 레벨에서 완전히 제거했다.
- 특히 `buildingHub.ts`에서 `pageNo` 누락을 고쳐 지번별 전체 호수 스냅샷(`hub:v2:${pnu}`)을 한 번에 받아오게 함으로써, 사용자가 드롭다운에서 호수를 바꾸는 즉시 추가 지연 없이 101호(근생)와 1609호(공동주택)의 차이를 실시간 체감할 수 있게 설계했다.

#### 4) 주의사항 (Gotchas)
- 국토부 건축HUB API는 `pageNo` 파라미터가 빠지면 `numOfRows`를 무시하고 `1`건만 반환하므로, 향후 건축HUB 호출 함수 추가 시 반드시 `pageNo`와 `numOfRows`를 함께 전달해야 한다.
- `external_api_cache`의 구버전 `hub:${pnu}:...` 캐시와 충돌하지 않도록 캐시 키 접두사를 `hub:v2:${pnu}`로 분리했다.

---

### [2026-12-26 | REMOTE] 검색자산(SEO) 자동화 풀패키지 구축 — SSG 가이드 10편 · RSS 2.0 · 66 URL Sitemap · IndexNow 자동 색인

#### 1) 변경사항
- **온사이트 SSG 가이드 허브 및 상세 10편 자동 발행 (`src/lib/seo/guides.ts`, `src/lib/seo/guides.test.ts`, `src/app/guides/page.tsx`, `src/app/guides/[slug]/page.tsx`)**:
  - `docs/content/seo_footprint_10_articles/01`~`10` 마크다운 원고 10편을 빌드 타임에 파싱해 정적 페이지(`/guides` + `/guides/[slug]` 10개)로 자동 생성(`generateStaticParams`, `dynamicParams = false`).
  - 각 상세 페이지에 `Article` + `BreadcrumbList` JSON-LD, `canonical`, 핵심 키워드 메타데이터, 본문 전환 CTA(무료 주소 조회 · 샘플 리포트), 관련 가이드 3편 내부 링크를 자동 배치.
- **네이버·글로벌 검색엔진 자동 수집 인프라 (`src/app/rss.xml/route.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/layout.tsx`)**:
  - `/rss.xml` (표준 RSS 2.0, 61개 항목: 샘플 리포트 1 + 가이드 10 + 검증 완료 50개 구역) 신설 — 네이버 서치어드바이저 빠른 색인 대응.
  - `/sitemap.xml`을 총 **66개 URL**(핵심 5 + 가이드 11 + 50개 구역)로 확장, `/robots.txt`에서 `/guides/`, `/sample-report`, `/rss.xml` 크롤링 허용 명시.
  - `src/app/layout.tsx`에 `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` / `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` 자동 메타태그 삽입, `WebSite` + `SoftwareApplication` JSON-LD, RSS `<link rel="alternate">`, 푸터 크롤링 링크(`/zones`, `/guides`, `/sample-report`, `/rss.xml`) 추가.
- **IndexNow 실시간 색인 자동화 (`public/4f9c2a8e7b1d4c6a9e3f5b2d8a1c7e4f.txt`, `src/app/api/cron/indexnow/route.ts`, `.github/workflows/seoul-gazette-sync.yml`)**:
  - 공개 키 파일 호스팅 및 `CRON_SECRET` 인증 기반 `POST /api/cron/indexnow` 엔드포인트 신설(`api.indexnow.org` 및 `searchadvisor.naver.com/indexnow`로 전체 66개 URL 동시 제출).
  - 주간·평일 서울시보 동기화 GitHub Actions 워크플로에 IndexNow 자동 호출 단계 연결.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 12파일 59/59 PASS / Next.js 88/88 정적 빌드 통과**
  - 신규 가이드/SEO 파일 금지어(`오파싱`, `PASS`, `R01~R17`, `—`, `판독하기`) 0건 확인
- **다음 남은 항목 (로컬 브라우저 로그인 필요)**:
  - 네이버 서치어드바이저 & 구글 서치콘솔에 `https://jegaebaltester.vercel.app` 소유권 등록(`NEXT_PUBLIC_NAVER_SITE_VERIFICATION`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` Vercel 환경변수 추가) 후 `sitemap.xml` 및 `rss.xml` 최초 제출
  - 네이버 블로그·티스토리·카페에 10편 가이드의 요약·변형본 발행(정본 `/guides/[slug]` 또는 `/zones`로 내부 연결)

#### 3) 결정 사유 (Why)
- 1인 자동화 부업 전략(고정비 0원 + 3주 킬 스위치: 외부 유입 500명 / 유료 결제 5건)에 맞춰 유료 광고 대신 **검색 자산(SEO) 오가닉 파이프라인**을 최우선으로 깔았다.
- 마크다운 원고가 저장소에만 머물지 않고 공식 도메인 내부 정적 페이지(`/guides/[slug]`)·RSS·Sitemap·IndexNow로 자동 유통되도록 만들어, 구역 DB가 늘어날 때마다 손대지 않아도 네이버·빙·구글 색인이 자동 갱신되게 설계했다.

#### 4) 주의사항 (Gotchas)
- 네이버 블로그·티스토리에 글을 올릴 때 `/guides/[slug]` 본문을 100% 그대로 복사-붙여넣기 하면 유사문서 판정을 받을 수 있으므로, 반드시 도입부·사례 관점을 바꾼 요약본으로 발행하고 정본 링크(`/guides/[slug]` 또는 `/`)로 유도한다.
- 소유권 메타 코드(`NEXT_PUBLIC_NAVER_SITE_VERIFICATION`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`)는 Vercel 환경변수 등록 후 1회 재배포해야 `<head>`에 반영된다.

---

### [2026-12-26 | REMOTE] 푸터 사업자 정보(톡로그) 실반영 · 통신판매업 항목 제외 · 래피드 0원 무료 플랜 수동 승인 안내 보강

#### 1) 변경사항
- **푸터 공개 사업자 정보 반영 및 통신판매업 제외 (`src/components/FooterLegalLinks.tsx`)**:
  - 상호(`톡로그`), 대표자(`문영조`), 사업자등록번호(`822-65-00845`), 사업장 소재지(`경기도 안산시 상록구 석삼말로 143, 4층 401호(이동)`)를 푸터 하단 직접 표기 및 `사업자 정보` 모달에 반영(`NEXT_PUBLIC_BIZ_*` 환경변수로 언제든 덮어쓰기 가능).
  - 미등록 상태인 `통신판매업 신고번호` 항목은 `NEXT_PUBLIC_BIZ_ECOMMERCE_NO`가 설정되지 않은 경우 화면에서 완전 제외하도록 조건부 처리.
  - 기존 `'사업자 등록 정보 업데이트 예정'` 임시 문구 전부 제거.
- **래피드 0원 무료 플랜(수동 승인) 전환 안내 보강 (`src/components/PaywallGateCard.tsx`)**:
  - 결제 버튼 바로 아래에 `결제 완료 후 운영자 확인을 거쳐 10분 내 리포트 열람이 활성화됩니다 (리딤 코드 입력 시 즉시 열람)` 1줄 안내 추가.
  - 잔여 `위험 적발 시` 문구를 `탈락 사유 적발 시`로 신 판정 언어와 통일.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 11파일 57/57 PASS / Next.js 75/75 SSG 빌드 통과**
  - 민감 개인정보(주민등록번호·발급번호 등) 미포함 확인, GitHub `main` 푸시 및 Vercel 프로덕션 라이브 푸터 반영 확인
- **다음 남은 항목 (운영자 직접 실행)**:
  - 래피드 스페이스 설정에서 Pro 체험 해지(0원 무료 플랜 전환), 입금 계좌·판매자 정보 등록 및 월 판매 한도 상향
  - 네이버 서치어드바이저·구글 서치콘솔에 `sitemap.xml` 제출 및 `docs/content/seo_footprint_10_articles/` 원고 10편 발행

#### 3) 결정 사유 (Why)
- `톡로그_사업자등록증.pdf`의 공개 법정 표시 항목만 추출해 푸터에 직접 노출함으로써 결제 직전 `'업데이트 예정'` 임시 문구로 인한 신뢰 이탈을 즉시 제거했다.
- 래피드 Pro 체험 만료(12/27)에 맞춰 0원 무료 플랜 + `/admin/sync` 1클릭 수동 승인 체계로 전환하더라도 고객이 결제 직후 혼선 없이 기다릴 수 있도록 10분 활성화 안내를 선제 반영했다.

#### 4) 주의사항 (Gotchas)
- 사업자등록증상 **일반과세자**이므로 유료 거래가 본격화되기 전 정부24에서 통신판매업 신고를 완료한 뒤, Vercel 환경변수 `NEXT_PUBLIC_BIZ_ECOMMERCE_NO`만 등록하면 코드 수정 없이 푸터 사업자 정보 모달에 자동 표시된다.

---

### [2026-12-22 | REMOTE] 30번 명세 — 모바일 첫 화면 중앙 증거 카드 · 전 섹션 실전 공포 후킹(DR) 개편 완료

#### 1) 변경사항
- **명세 보관**: `docs/30_MOBILE_HERO_AND_SCROLL_DR_HOOKS_SPEC.md` 추가.
- **[화면 1] 첫 화면 히어로 중앙 공백 제거 + 비가역성 후킹 (`src/components/home/HeroSplitSection.tsx`, `src/components/AddressSearchForm.tsx`)**:
  - 3줄 비가역성 H1(`“입주권 무조건 나와요”` / `확인 없이 도장 찍는 순간,` / **`수억 원과 5년 세월이 잠깁니다`** `#DC2626`) 및 2줄 직격 서브카피(`신통기획·모아타운·재개발마다 기준이 다 다릅니다. 3년 뒤 청산 통보서 받으면 소송해도 못 뒤집습니다.`).
  - **중앙 1초 시각 증거 카드 신설**: 순백 카드(`1px #E2E8F0`, 상단 연빨강 `#FEF2F2` 헤더 스트립 `등기부는 멀쩡했던 서울 현금청산 사례`, 하단 다크 바 없음)에 서울 3대 사례(`상도15구역 신축 빌라 · 소급 기준일 돌파 · 87가구 위기`, `후암·상도동 근생빌라 · 상가 무단 주거 · 입주권 박탈`, `집주인 숨은 다물권 · 등기부 미표기 · 강제 현금청산`) 배치.
  - 검색창 직상단 행동 후킹(`이체 버튼 누르면 되돌릴 수 없습니다. 지금 10초만 확인하세요.`) 및 조회 버튼 문구(`내 집 물딱지 여부 무료 검증`) 개편, `375px` 모바일에서도 1줄 유지되도록 너비 최적화.
- **[화면 2] 섹션 01~02 & 중간 구간 섹션 03~04 (`src/app/page.tsx`, `src/components/home/LandingInteractiveSections.tsx`)**:
  - **섹션 01**: `3년 뒤 ‘현금청산 통보서’로 모든 게 멈춥니다` + 모바일에서도 나란히 유지되는 **2열 좌/우 대비 카드**(`정상 입주권` vs `현금청산 · 물딱지` 연빨강 `#FEF2F2` / `#FCA5A5`) + 하단 슬림 전환 바(`지금 보고 계신 빌라, 3년 뒤에도 안전할까요?` → `내 집 물딱지 여부 무료 검증 ↑`).
  - **섹션 02**: `등기부가 깨끗해도 입주권은 날아갑니다` + 책임 공백 본문 + 2개 스택 화이트 카드(`1단계 · 집 17대 법령·공부 1분 검증`, `2단계 · 집주인 숨은 다물권 현장 봉쇄`).
  - **섹션 03·비교표·섹션 04**: `“다 구제된다” “문제없다”던 말만 믿었다가 실제 현금청산 위기에 몰린 사례들`, `왜 중개사 말이나 무료 검색만으로는 내 돈을 못 지킬까요?`, `중개사 앞에서 할 말 못 하고 도장 찍으실 건가요? 그대로 복사해 쓰는 4가지 방어 무기` 등 전 섹션 DR 후킹 카피 강화.
- **[화면 3] 섹션 05 요금제 & 최하단 다크 CTA (`src/app/page.tsx`, `src/components/home/LandingInteractiveSections.tsx`)**:
  - **섹션 05 (순백 `#FFFFFF`)**: `29,000원 아끼려다 수억 원과 5년 세월을 걸고 도박하시겠습니까?` + **3건 패스 최상단 강조**(`가장 많이 선택`, `59,000원 (건당 19,667원)`, 내부 1줄 후킹 박스, 풀와이드 다크 버튼 `3건 패스로 안전하게 검증하기`) + **단건 컴팩트 배치**(`29,000원` + 우측 아웃라인 버튼 `단건 검증`) + 하단 한계 선공개·환불 안내 유지.
  - **최하단 다크 CTA (`#0B1120`)**: `5년 뒤에 후회할지, 지금 10초 확인할지. 가계약금 보내기 전에만 고를 수 있습니다.` + 순백 풀와이드 버튼(`내 집 물딱지 여부 지금 바로 검증하기`).

#### 2) 진행사항
- **완료**:
  - 금지어(`PASS`, `14대`, `R01~R17`, `오파싱`, `—`, `판독하기`) 스캔 **0건**
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 11파일 57/57 PASS / Next.js 75/75 SSG 빌드 통과**
  - GitHub `main` 푸시 및 Vercel 프로덕션 배포 `READY` + 모바일(`390×844` · `375×667`)·데스크톱(`1280×800`) 실측 라이브 검수 완료
- **다음 남은 항목 (운영자 직접 실행)**:
  - `docs/content/seo_footprint_10_articles/` 원고 10편 순차 발행 및 서치어드바이저·서치콘솔 사이트맵 제출
  - 사업자등록번호·통신판매업신고번호 푸터 실입력

#### 3) 결정 사유 (Why)
- 섹션 01의 기존 대형 비교표를 **모바일에서도 나란히 2열로 보이는 좌/우 대비 카드(`grid-cols-2`)**로 압축해 스캔 속도를 높이고, 섹션 05를 좌우 2단 대신 **3건 패스 최상단 + 단건 하단 컴팩트 스택**으로 재편해 모바일·데스크톱 모두에서 주력 상품으로의 시선 집중도를 높였다.
- 섹션 배경은 모바일·데스크톱 모두에서 섹션 05가 순백(`#FFFFFF`)을 유지하면서 인접 섹션과 겹치지 않도록 `비교표(#FFFFFF) → 섹션 04(#F8FAFC) → 섹션 05(#FFFFFF) → 섹션 06(#F8FAFC) → FAQ(#FFFFFF) → 최하단 다크 CTA(#0B1120)`로 정렬했다.

#### 4) 주의사항 (Gotchas)
- `AddressSearchForm` 버튼 문구가 `내 집 물딱지 여부 무료 검증`으로 길어졌으므로 `375px` 모바일에서 줄바꿈이 일어나지 않도록 `w-24 sm:w-28`(동·호수 입력칸) 및 `text-[13px] sm:text-sm whitespace-nowrap` 클래스를 유지해야 한다.

---

### [2026-12-22 | REMOTE] 29번 명세 — 모바일(`768px` 미만) 1페이지 풀스크린 히어로(`100dvh`) · 사업별 기준 경고 강화 · 조회 자동 스크롤 완료

#### 1) 변경사항
- **명세 보관**: `docs/29_MOBILE_FULLSCREEN_HERO_SPEC.md` 추가.
- **모바일 1페이지 풀스크린 CSS (`src/app/globals.css`)**:
  - `@media (max-width: 767px)` 전용 `.mobile-hero-fullscreen` 추가 (`min-height: calc(100vh - 57px)` / `100svh - 57px` / `100dvh - 57px`). 고정 `height` 대신 `min-height`를 적용해 아이폰 SE(`375×667`)에서도 겹침·잘림을 방어하고 데스크톱(`768px` 이상) 레이아웃은 100% 유지.
- **모바일 2존 배치 · 경각심 본문 · 스크롤 힌트 · 자동 스크롤 (`src/components/home/HeroSplitSection.tsx`)**:
  - 상단~중앙 **경고·공감 존**: 상태 배지(`서울시보 반영 · 2026.12.21`) + `29~31px` 대형 H1 + 강화된 경고 본문(`현금청산(물딱지)`·`입주권 기준일과 따져야 할 시점이 제각각` 2개 핵심 구절만 볼드 강조).
  - 하단 **엄지 행동 존**: 주소 검색창 + `무료 1차 조회` 버튼 + 샘플 칩 2개 + 1줄 보안 안내 + 최하단 초경량 스크롤 힌트(`아래로 내려 샘플 진단서 미리보기 ↓`, 클릭 시 `#mobile-sample-preview-band`로 부드럽게 스크롤).
  - **조회 결과 자동 스크롤**: 무료 1차 조회 또는 샘플 칩 클릭 시 `lookupSeq` 증가 및 `requestAnimationFrame`으로 결과 카드 상단(`sticky header 68px 오프셋`)으로 `smooth` 자동 스크롤. 초기 상태에서는 결과 카드 영역이 비어 있어 첫 화면이 정확히 히어로 1장으로 완결.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 11파일 57/57 PASS / Next.js 75/75 SSG 빌드 통과**
  - GitHub `main` 푸시 및 Vercel 프로덕션 배포 `READY` + 모바일(`390×844` · `430×932` · `375×667`)·데스크톱(`1280×800`) 멀티 뷰포트 및 조회 자동 스크롤 라이브 검수 완료
- **다음 남은 항목 (운영자 직접 실행)**:
  - `docs/content/seo_footprint_10_articles/` 원고 10편 순차 발행 및 서치어드바이저·서치콘솔 사이트맵 제출
  - 사업자등록번호·통신판매업신고번호 푸터 실입력

#### 3) 결정 사유 (Why)
- `flex-col justify-between`을 히어로 최외곽이 아니라 좌측 7컬럼 래퍼(`flex-1 flex flex-col justify-between gap-6 md:block`)에 적용해야 모바일에서는 상단 경고 존과 하단 엄지 행동 존이 `100dvh - 57px` 화면에 위아래로 정확히 배치되면서도, 데스크톱(`md`/`lg`)에서는 기존 2컬럼 그리드 간격에 일절 간섭하지 않는다.

#### 4) 주의사항 (Gotchas)
- 상단 고정 헤더 높이가 `h-14` (`56px`) + `border-b` (`1px`) = `57px`이므로, 향후 헤더 높이를 변경할 경우 `src/app/globals.css`의 `.mobile-hero-fullscreen` (`57px`)과 `HeroSplitSection.tsx`의 스크롤 오프셋(`STICKY_HEADER_OFFSET_PX`)을 함께 동기화해야 한다.

---

### [2026-12-22 | REMOTE] 28번 명세 — 무료 1차 조회 날짜 비교 버그 수정 · 이중 전환 페이월 · 미세 마감 4건 완료

#### 1) 변경사항
- **명세 보관**: `docs/28_FREE_LOOKUP_SIGNAL_AND_PAYWALL_PATCH.md` 추가.
- **[P0] 무료 1차 조회 `준공일 > 권리산정기준일` 자동 감지 및 초록색 착시 제거**:
  - `src/lib/reports/freeLookupSignals.ts`, `src/lib/reports/freeLookupSignals.test.ts` (신규):
    - UTC 기반 정확한 일수 차이 계산(`calcUtcDaysDiff`) 및 날짜 정규화(`normalizeIsoDate`: `YYYY-MM-DD`, `YYYY.MM.DD`, `YYYYMMDD` 지원).
    - `준공일 > 권리산정기준일` 포착 시 최상단 빨간 경고 배너(`입주권 탈락 사유 의심: 구역 권리산정기준일(YYYY-MM-DD)보다 +N일 늦은 준공 이력이 포착되었습니다. 다만 착공신고일·예외 구제 여부와 등기부 숨은 함정 16개는 2단계 등기부 정밀 X-ray로 대조해야 최종 판단할 수 있습니다.`) 자동 생성.
    - 근린생활시설(`제2종근린생활시설` 등) 감지 시 실제 건축물대장 용도명을 포함한 빨간 경고 배너를 최상단 노출.
  - `src/components/FreeLookupResultCard.tsx`:
    - 빨간 이상 신호(`준공일 > 기준일` · `근생 감지` · `사도`)를 카드 최상단(`border-[#FCA5A5] bg-[#FEF2F2]`, 빨간 점 6px)에 즉시 표시.
    - `건축HUB 자동 조회` 영역의 `위반표기 없음`을 초록색에서 중립 회색(`#64748B`)으로 변경해 안전 착시 제거, `준공일 > 기준일` 시 준공일 옆에 **`기준일 이후 준공`** 빨간 태그 추가.
- **[P0] 빨간 신호 포착 시 ‘단건 확인 + 3건 60일 패스’ 이중 전환 CTA 연결**:
  - `src/components/FreeLookupResultCard.tsx`, `src/app/page.tsx`:
    - 빨간 신호 1건 이상 감지 시 하단 전환 영역을 이중 전환 구조(`2단계 정밀 X-ray로 최종 확인하세요` + 다크 네이비 주 버튼 `이 집 등기부로 예외 가능성·17대 함정 확인하기 (1분)` + 보조 이탈 방지 전환 `3건 60일 패스 보기 (건당 19,667원)` → `/#pricing`)로 교체하고, 메인 페이지 요금제 섹션(Section 05)에 `id="pricing"` 앵커 부여.
- **[P1] 잔여 미세 마감 4건 완료**:
  - `/` (`src/app/page.tsx`): 모바일 섹션 경계 `히어로(#FFFFFF) → 샘플 밴드(#F1F5F9) → 섹션 01(#FFFFFF)` 교차 대비 확인 및 `#pricing` 앵커 연결.
  - `/compare` (`src/app/compare/page.tsx`): 1번 후보(샘플 및 실데이터 렌더링 모두)의 구역명을 **`북신길 신통기획 (신길동 113-5 일대)`**로 앞배치해 지번 2개 혼동 해소.
  - `/inspect/new` (`src/app/inspect/new/page.tsx`): 제출 하단 안내 문구를 **`검사 실행 및 입주권 탈락 사유·현장 확인 요약 보기까지는 무료입니다.`**로 통일.
  - `/zones` (`src/app/zones/page.tsx`): 3번째 KPI 라벨을 **`미지정·소급 확인 필요 구역`**으로 통일.

#### 2) 진행사항
- **완료**:
  - 단위 테스트 4건 추가 (`freeLookupSignals.test.ts`: 사당동 1044-1 `+740일` 초과 감지, 신길동 116-1 `제2종근린생활시설` 근생 감지, 기준일 이전 정상 매물, 다중 날짜 포맷 정규화)
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 11파일 57/57 PASS / Next.js 75/75 SSG 빌드 통과**
  - GitHub `main` 푸시 및 Vercel 프로덕션 배포 `READY` + 라이브 페이지·실조회 검증 완료
- **다음 남은 항목 (운영자 직접 실행)**:
  - `docs/content/seo_footprint_10_articles/` 원고 10편 순차 발행 및 서치어드바이저·서치콘솔 사이트맵 제출
  - 사업자등록번호·통신판매업신고번호 푸터 실입력

#### 3) 결정 사유 (Why)
- 날짜 비교 로직을 컴포넌트 내부 인라인 계산 대신 순수 함수 모듈(`src/lib/reports/freeLookupSignals.ts`)로 분리해 `Date.UTC` 기준의 정확한 일수 계산과 4가지 경계 케이스(기준일 초과, 근생 감지, 정상 매물, 다양한 날짜 표기)를 Vitest 단위 테스트로 고정했다.
- `/compare`의 `북신길 신통기획 (신길동 113-5 일대)` 표기 정리는 샘플 후보뿐 아니라 실제 저장된 리포트가 로드될 때도 동일하게 적용되도록 렌더링 계층에도 보정을 추가했다(DB 구역 키·기존 테스트 무결성 유지).

#### 4) 주의사항 (Gotchas)
- `FreeLookupResultCard`에서 `준공일 > 권리산정기준일`인 경우 무료 1차 단계에서는 "물딱지 확정"이 아닌 **"입주권 탈락 사유 의심 (+N일 늦은 준공 이력)"**으로 표기하고 착공신고일·예외 구제 여부와 나머지 16개 등기부 함정은 2단계 정밀 X-ray 확인 대상으로 안내하는 페이월·법적 안전 원칙을 유지해야 한다.

---

### [2026-12-21 | REMOTE] 26번 명세 — 모바일 첫 화면 다이어트 · 사업유형별 법정 기준 시점 정확화 · 4단계 행동 판정 전면 개편

#### 1) 변경사항
- **명세 보관**: `docs/26_MOBILE_AND_VERDICT_CLARITY_SPEC.md` 추가.
- **[P0] 4단계 행동 판정 체계 및 3대 종합 판정 전면 통일 (전 페이지 공통)**:
  - `src/lib/reports/reportModel.ts`, `src/lib/reports/sampleReportData.ts`:
    - `PrecisionReportStatus`를 4단계(`DISQUALIFIED`: **입주권 탈락 사유**, `FIELD_VERIFY`: **현장 확인 필수**, `CONDITION_NOTE`: **매수 조건 유의**, `CLEAR`: **공부 결격 없음**)로 개편하고 `OVERALL_VERDICT_META` 및 `resolveOverallVerdict()`로 3대 종합 판정(**계약 보류 권고** / **확인 후 진행 가능** / **조건 충족 시 진행**)과 확정 1줄 결론을 단일화.
  - `src/components/report/PrecisionXrayReport.tsx`, `src/app/report/[id]/page.tsx`, `src/components/PaywallGateCard.tsx`, `src/components/FreeLookupResultCard.tsx`, `src/app/compare/page.tsx`, `src/app/zones/[slug]/page.tsx`, `src/components/RuleResultAccordion.tsx`, `src/app/opengraph-image.tsx`:
    - 전 페이지에서 모호한 `위험`, `주의`, `1단계 미검출`, `현금청산 고위험`을 완전 제거(전수 스캔 0건).
    - 17대 전수 점검표 필터 탭을 5종(`전체 17` / `탈락 사유 N` / `현장 확인 N` / `조건 유의 N` / `공부 결격 없음 N`)으로 확장하고, 표 하단과 잠금 리포트에 2단계 집주인 다물권 확인 법적 안전선 문구를 유지(`PASS`·`입주권 100% 확정` UI 표기 0건).
    - A4 2장 인쇄용 레이아웃(1페이지 요약·17대 표)도 4단계 판정 언어로 동기화.
- **[P0] 사업유형별 법정 기준 시점 정확화 (샘플 카드 · 리포트 · OG 이미지)**:
  - `src/lib/reports/reportModel.ts`, `src/lib/reports/sampleReportData.ts`, `src/components/xray/XrayReportMockCard.tsx`, `src/app/opengraph-image.tsx`:
    - `신축 준공일` 단일 표기를 폐기하고 사업·패턴별 실제 법정 기준 시점(`착공신고일`, `다세대 전환일`, `토지 분할일`, `소유권 취득일`, `조합설립인가일/관리처분인가일`)을 대조·표기하도록 개편.
    - 히어로 샘플 카드·`/sample-report`·OG 이미지에 `사업유형별 법정 기준 시점(착공·전환·분할) 자동 대조`, `이 집 법정 기준 시점 (착공일) 2022.02.18`, 보조 1줄 `착공 +21일 · 준공 2022.07.15 (+168일)` 반영.
- **[P0] 모바일(`390px`) 첫 화면 다이어트 및 섹션 교차 밴드 재설계**:
  - `src/app/layout.tsx`: 모바일(`md` 미만) 헤더에서 로고와 중복되는 `무료 조회` 메뉴를 숨겨 3개 핵심 메뉴(`구역 기준일`, `정밀 검사`, `3건 비교`)의 가로 여백을 확보하고, 푸터에 `대조 기준` 출처 1줄 추가.
  - `src/components/AddressSearchForm.tsx`, `src/components/home/LandingInteractiveSections.tsx`: 히어로 검색창 하단의 `대조 기준` 네모 박스를 제거해 섹션 04 `17대 법령 근거 표` 상단으로 이동하고, Zero-PII 보안 캡션을 1줄(`로그인 없이 10초 조회 · 개인정보 서버 미저장`)로 경량화.
  - `src/components/home/HeroSplitSection.tsx`, `src/app/page.tsx`: 모바일 동기화 배지(`서울시보 반영 · 2026.12.21`)·서브카피 1~2줄 압축, 모바일 전용 샘플 진단서 카드 `#F1F5F9` 밴드 분리(`lg:hidden`), 전 랜딩 섹션에 모바일·데스크톱 양쪽 모두 인접 섹션 배경이 겹치지 않는 교차 톤(`#FFFFFF` ↔ `#F8FAFC`) + `py-12 lg:py-8` 여백 적용.

#### 2) 진행사항
- **완료**:
  - 레거시 판정 문구(`1단계 미검출`, `현금청산 고위험`, `정밀 확인 필요`, `위험 ·`, `주의 ·`, `신축 준공일`, `입주권 100% 확정`) 및 UI `PASS` 전수 스캔 **0건** 확인
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 10파일 53/53 PASS / Next.js 75/75 SSG 빌드 통과**
  - GitHub `main` 푸시 및 Vercel 프로덕션 배포 `READY` + 라이브 페이지 확인
- **다음 남은 항목 (운영자 직접 실행)**:
  - `docs/content/seo_footprint_10_articles/` 원고 10편 순차 발행 및 서치어드바이저·서치콘솔 사이트맵 제출
  - 사업자등록번호·통신판매업신고번호 푸터 실입력

#### 3) 결정 사유 (Why)
- 모바일(`lg` 미만)에서는 히어로(`#FFFFFF`) 바로 아래에 샘플 진단서 카드가 별도의 연쿨그레이 밴드(`#F1F5F9`)로 분리되어 섹션 01이 `#FFFFFF`로 시작해야 맺고 끊음이 선명한 반면, 데스크톱(`lg` 이상)에서는 샘플 카드가 히어로 우측 컬럼에 병렬 배치되므로 섹션 01이 `#F8FAFC`로 시작해야 히어로(`#FFFFFF`)와 대비가 살아난다. 이에 섹션 01~FAQ에 `bg-[#FFFFFF] lg:bg-[#F8FAFC]` / `bg-[#F8FAFC] lg:bg-[#FFFFFF]` 반응형 교차 패턴을 적용해 모바일과 데스크톱 양쪽 모두에서 인접 섹션 배경 중복을 0건으로 통제했다.

#### 4) 주의사항 (Gotchas)
- `RuleInput.landSplitDates`는 단수(`landSplitDate`)가 아닌 문자열 배열(`string[]`)이므로 `reportModel.ts`에서 R04(토지 분할) 기준 시점 추출 시 항상 배열 길이 확인 후 정렬·가드(`if (!latestSplit)`)를 유지해야 한다.
- `PrecisionReportStatus` 4단계(`DISQUALIFIED | FIELD_VERIFY | CONDITION_NOTE | CLEAR`)가 리포트 화면·A4 인쇄·잠금 요약·샘플 데이터에 공유되므로, 새 판정 표시 추가 시 반드시 `STATUS_META`와 `OVERALL_VERDICT_META`를 단일 진실 원천으로 참조한다.

---

### [2026-12-21 | REMOTE] 서울 정비구역 DB 2·3단계 확장 (`26곳 → 50곳`, 24개 자치구 96%) 및 오프사이트 검색 발자국 10편 완성 원고 구축

#### 1) 변경사항
- **서울 핵심 정비구역 DB 2·3단계 확장 완료 (`26곳 → 50곳`, 서울 25개 자치구 중 24개 커버)**:
  - `supabase/seed/seoul_zones_seed.json`, `src/lib/seo/zones.ts`, `src/lib/external/vworld.ts`, 원격 Supabase `seoul_zones`:
  - 1차 공공 원천(서울시고시·서울시보·국토부 보도자료·자치구 공고·정보몽땅)으로 교차 검증된 **24개 구역** 추가 편입:
    - **모아타운 관리지역·사도 토허제 11곳**: 면목동 86-3(중랑), 망우본동 354-2(중랑), 시흥3동 1005(금천), 공항동 55-327(강서), 화곡1동 1087(강서), 목4동 724-1(양천), 송정동 97-3(성동), 양재2동 374(서초), 자양1동 226-1(광진), 성현동 1021(관악 봉천동), 수유동 52-1(강북).
    - **공공재개발·재정비촉진지구·신통기획 13곳**: 전농9구역(동대문), 장위8구역(성북), 장위9구역(성북), 흑석2구역(동작), 양평13구역(영등포), 아현1구역(마포), 공덕7구역(마포), 신당10구역(중구), 방화2구역(강서), 상계5구역(노원), 창신동 23·숭인동 56(종로), 마장동 382(성동), 쌍문동 724(도봉).
  - `src/lib/external/vworld.ts`, `src/lib/external/lookupService.ts`: 법정동 매핑 51개 엔트리로 확장하고 `N가`(1가·2가 등) 포함/제외 동명을 모두 매칭(`.in('dong_name', dongCandidates)`)하도록 보강해 VWorld 실API에서도 `양평동2가 33-20`·`청파동1가 89-18`이 정확 매칭되도록 수정.
  - 5대 정비사업 법령(`URBAN_REDEV`, `MOA_TOWN`, `PUBLIC_COMPLEX`, `PRIVATE_COMPLEX`, `PROMOTION_DISTRICT`) 전면 커버 및 총 모아타운 14곳, 재정비촉진지구 5곳 확보.
- **오프사이트 검색 발자국 10편 완성 원고 + 마스터 가이드 구축 (`docs/content/seo_footprint_10_articles/`)**:
  - `README.md` + `01_brand_story_and_17_rules.md` ~ `10_shintong_toheoje_live_in_check.md` (10편 전수 완성).
  - 정보 85% : 서비스 연결 15% 원칙 준수, 금지어(`오파싱`, `R01~R17`, `—`) 0건, 전 원고 하단 법적 고지 1줄 고정, `?utm_source=naver_blog` 링크를 심어 `/admin/sync` 8대 전환 퍼널 대시보드에서 유입 채널별 성과를 바로 추적 가능.

#### 2) 진행사항
- **완료**:
  - 단위 테스트 확장 (`zones.test.ts` 50개 구역 무결성, `lookup.test.ts` 공항동 모아타운·양평13 공공재개발·방화2 재정비촉진 매칭)
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 10파일 53/53 PASS / Next.js 75/75 SSG 빌드 통과 (`/zones/[slug]` 50개 경로 전체 정적 생성)**
  - 원고 10편 금지어 0건 · 법적 고지 10/10 · 비밀키 스캔 0건 확인
  - 원격 Supabase `seoul_zones` 50개 구역(`gu_count: 24`, `moa_count: 14`, `promo_count: 5`) 동기화 완료
- **다음 남은 항목 (운영자 직접 실행)**:
  - `docs/content/seo_footprint_10_articles/` 원고 10편을 네이버 블로그·브런치·티스토리에 순차 발행
  - 네이버 서치어드바이저 및 구글 서치콘솔에 `https://jegaebaltester.vercel.app/sitemap.xml` (50개 구역 + `/sample-report` 포함) 제출
  - 사업자등록번호·통신판매업신고번호 푸터 실입력

#### 3) 결정 사유 (Why)
- 1차 공공 원천에서 날짜가 100% 확정되지 않은 후보지 대신, 강북구청 공식 표·서울시고시·서울시보·국토부 발표로 권리산정기준일이 일자 단위까지 명확히 확인된 구역만 엄선해 50곳을 채웠다(추측 0% 가드레일 엄수).
- 모든 오프사이트 원고에 `?utm_source=naver_blog` 쿼리를 기본 부착해 두어, 발행 즉시 기존에 구축한 `funnel_events` → `/admin/sync` 전환 퍼널 탭의 `상위 유입 채널`에 자동 집계되도록 연결했다.

#### 4) 주의사항 (Gotchas)
- `src/lib/external/vworld.ts`에서 `N가`로 끝나는 법정동(`청파동1가`, `양평동2가` 등)은 `replace(/[0-9]+가$/, '')`로 정규화되므로, 향후 `seoul_zones` 및 시드 JSON 추가 시 `dong_name`을 기본 동명(`청파동`, `양평동` 등)으로 통일해 두어야 VWorld 폴백·라이브 조회와 일관되게 매칭된다.

---

### [2026-12-21 | REMOTE] 25번(원본 24번) 0→50건 도약 성장 플레이북 실행 — 서울 구역 DB 26곳 확장 · 미등록 전환/SEO · 8대 퍼널 계측 완료

#### 1) 변경사항
- **문서 보관 (`docs/25_GROWTH_AND_DB_EXPANSION_PLAYBOOK.md`)**: 0→50건 도약을 위한 3대 핵심 성장 실행 플레이북 GitHub 동기화.
- **[핵심 방향 1] 서울 핵심 정비구역 DB 1단계 확장 (`12곳 → 26곳`, 15개 자치구)**:
  - `supabase/seed/seoul_zones_seed.json`, `src/lib/seo/zones.ts`, `src/lib/external/vworld.ts`, 원격 Supabase `seoul_zones`:
  - 1차 공공 고시(서울시고시·자치구 공고·정보몽땅)로 팩트 검증된 14개 핵심 구역 편입: **상도15구역(동작)**, **자양4동A구역(광진)**, **서계통합구역(용산)**, **마천5구역(송파)**, **면목7구역(중랑)**, **중화1동 4-30 모아타운(중랑)**, **신림5구역(관악)**, **가리봉1구역(구로)**, **하월곡1구역(성북)**, **미아동 791-2882(강북)**, **번동 441-3(강북)**, **홍은15구역(서대문)**, **산새마을구역(은평 신사동 237)**, **대림1구역(영등포)**.
  - `src/lib/seo/zones.ts`의 `getVerifiedZones()`에서 기존 PK 오타(`id` → `zone_id`)를 바로잡아 원격 Supabase `seoul_zones`가 실제 SSOT로 정상 조회되도록 수정.
  - `src/lib/external/vworld.ts` 법정동 매핑을 30개 법정동으로 확장하고, 동명 중복(`은평구 신사동` vs `강남구 신사동`)을 주소 내 자치구 기준으로 정확히 구분하도록 `resolveSeoulFallbackAddress` 개선.
- **[핵심 방향 1-보강] 미등록 구역 이탈 방어 및 구역 SEO·사이트맵 고도화 (§2.3)**:
  - `src/lib/external/lookupService.ts`, `src/components/FreeLookupResultCard.tsx`: 미등록 구역 안내를 `현재 DB 미등록 초기 구역이거나 구역 외 매물입니다. 등기부 PDF를 올리시면 건물 하자·근생·임차권·가상 기준일 시뮬레이션 17대 항목은 지금 바로 검사할 수 있습니다.`로 강화하고 경고 배너 내부에 `/inspect/new` 직결 CTA 버튼 배치. `INDIVIDUAL_NOTICE` 라벨 보강.
  - `src/app/zones/[slug]/page.tsx`, `src/lib/seo/zones.ts`: 메타 제목·H1·WebPage JSON-LD 제목을 `${zone.zone_name} 권리산정기준일 · 토허제 · 현금청산 확인` 표준으로 통일.
  - `src/app/sitemap.ts`: `/sample-report` (priority `0.9`) 추가 및 26개 검수 구역 자동 색인 반영.
- **[핵심 방향 3] Zero-PII 8대 전환 퍼널 이벤트 계측 및 어드민 요약 대시보드 (§4.1)**:
  - DB 마이그레이션: `supabase/migrations/0005_funnel_events.sql` 작성 및 원격 Supabase `funnel_events` 테이블·RLS 정책 적용 완료.
  - 계측 모듈: `src/lib/analytics/funnelSchema.ts` (Zod 화이트리스트 + Zero-PII `sanitizeFunnelMeta`), `src/lib/analytics/funnelClient.ts` (`sendBeacon`/non-blocking fetch + GA4 `window.gtag` 브리지), `src/lib/analytics/funnelServer.ts` (서버 기록 및 7일/30일 집계), `src/app/api/analytics/event/route.ts`, `src/components/analytics/PageEventTracker.tsx` (0px 레이아웃 무영향).
  - 8대 이벤트 전수 연동:
    1. `landing_view` (`src/app/page.tsx`)
    2. `free_lookup_submit` (`src/components/AddressSearchForm.tsx` — `direct` vs `sample_chip` 구분)
    3. `sample_report_view` (`src/app/sample-report/page.tsx`)
    4. `inspect_start_view` (`src/app/inspect/new/page.tsx`)
    5. `pdf_upload_masked` (`src/components/LocalPdfMaskUploader.tsx`)
    6. `checkout_click` (`src/components/PaywallGateCard.tsx` — `SINGLE_29K` vs `PACK3_59K` 구분)
    7. `payment_complete` (`src/lib/payment/webhookHandler.ts`, `src/app/api/webhooks/portone/route.ts`, `src/app/api/redeem/route.ts`, `src/app/api/admin/sync/route.ts`)
    8. `report_pdf_print_or_copy` (`src/components/report/PrecisionXrayReport.tsx` — 인쇄 PDF / 방어 키트 복사)
  - 어드민 대시보드: `src/app/api/admin/sync/route.ts` 및 `src/app/admin/sync/page.tsx`에 **`전환 퍼널 (8대 지표)`** 탭(최근 7일/30일, 핵심 전환율 4칸, 8대 지표 표, 조회 방식/플랜 선택/상위 유입 채널 비중) 추가.

#### 2) 진행사항
- **완료**:
  - 단위 테스트 보강 (`zones.test.ts` 26개 구역·`withKoreanParticle`, `lookup.test.ts` 상도15·은평/강남 신사동·미등록 문구, `funnel.test.ts` 8대 스키마·Zero-PII 정화)
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 10파일 52/52 PASS / Next.js 51/51 SSG 빌드 통과**
  - 시크릿 스캔 0건 확인 및 원격 Supabase `seoul_zones`(26건)·`funnel_events` 적용 완료
- **다음 남은 항목**:
  - 2주차~4주차: 서울 정비구역 DB 2·3단계 확장 (`26곳 → 40곳 → 50곳+`), 오프사이트 검색 발자국 10편 발행, 네이버 서치어드바이저·구글 서치콘솔 `sitemap.xml` 제출, 사업자등록번호·통신판매업신고번호 푸터 실입력

#### 3) 결정 사유 (Why)
- `src/lib/analytics/`를 순수 스키마(`funnelSchema.ts`), 클라이언트(`funnelClient.ts`), 서버(`funnelServer.ts`) 3파일로 엄격히 분리해 Server Component/Client Component 번들 경계 충돌을 원천 방지했다.
- GA4 연동 여부와 무관하게 자체 Supabase `funnel_events` 테이블에 1차 데이터를 Zero-PII로 누적하면서 `window.gtag`가 있으면 동시에 브리지 전송해, 즉시 `/admin/sync`에서 0→50건 Stage 1 전환율을 확인할 수 있게 했다.
- `getVerifiedZones()`의 `id` → `zone_id` 수정으로 인해 앞으로 `/admin/sync`에서 `AI_DRAFT`를 1클릭 승인(`VERIFIED`)하면 재배포 없이도 ISR 1시간 주기로 `/zones`와 `sitemap.xml`에 즉시 반영된다.

#### 4) 주의사항 (Gotchas)
- `seoul_zones` 테이블의 기본키는 `id`가 아니라 `zone_id`다. Supabase 쿼리 작성 시 반드시 `zone_id`를 사용할 것.
- `funnel_events`는 RLS `DENY ALL`이므로 클라이언트에서 Supabase로 직접 쓰지 말고 항상 `/api/analytics/event` 또는 서버 헬퍼(`recordServerFunnelEvent`)를 경유하며, `meta_json`에 이메일·주소·성명·주민번호 등 PII를 절대 넣지 말 것.

---

### [2026-12-21 | REMOTE] 24번(원본 23번) 정식 런칭 전 최종 핫픽스 6건 완료

#### 1) 변경사항
- **문서 보관 (`docs/24_FINAL_HOTFIX_SPEC.md`)**: 정식 런칭 전 최종 핫픽스 명세서 GitHub 동기화.
- **[P0] 환불 정책 4곳 단일화 및 `오파싱` 전수 제거**:
  - `src/app/page.tsx`, `src/components/FooterLegalLinks.tsx`, `src/components/home/LandingInteractiveSections.tsx`, `src/components/PaywallGateCard.tsx`, `src/app/inspect/new/page.tsx`:
  - 랜딩 섹션 05 요금제 하단 안내(`결제 후 열람 전 7일 이내 환불 가능 · 기준일 및 공부 인식·대조 오류 시 무료 재검사 또는 100% 환불`), 푸터 버튼명(`고객 문의 · 오류 환불 접수`), `이용약관` 3항 및 `고객 문의` 모달 제목·본문을 디지털 콘텐츠 기본 환불 기준으로 100% 단일화.
  - 사용자 노출 텍스트 전체에서 `오파싱` → `인식 오류` / `인식·대조 오류`로 전수 치환 (노출 0건).
- **[P0] 히어로 샘플 체험 칩과 실제 무료 조회 결과 일치 (`src/components/AddressSearchForm.tsx`)**:
  - 첫 번째 칩을 DB 정식 등록·검증 완료 구역인 `사당17구역 소급 사례` (`서울특별시 동작구 사당동 1044-1 101호`, 기준일 `2022-01-28`, 준공 `2024-02-07`)로 교체해 클릭 시 공식 구역·기준일이 정확히 매칭되도록 수정.
- **[P1] `/zones/[slug]` 전 12개 구역 상세 내부 코드 및 한국어 조사 오타 일괄 수정 (`src/lib/seo/zones.ts`)**:
  - `buildZoneFaqs` 답변의 `현금청산 위험(R01·R04)` → `현금청산 위험`으로 수정해 전 구역 상세 페이지 내부 룰 코드 노출 0건.
  - 받침 판별 헬퍼 `withKoreanParticle(word, '은/는' | '이/가')` 추가해 `천호동 모아타운 관리지역 일대은` → `천호동 모아타운 관리지역 일대는` 등 전 구역명 조사를 정확히 자동 보정.
- **[P1] `/sample-report` 최종 3건 마감 (`src/lib/reports/sampleReportData.ts`, `src/lib/reports/reportModel.ts`, `src/components/report/PrecisionXrayReport.tsx`)**:
  - 2단 첫 카드 근거 대조표 최상단에 `건축허가일` 행(`2022.02.04` | `2022.01.28 이전 허가` | `+7일 초과`) 추가해 4시점 4행 완성.
  - 4단 중개사 카톡 `표준` 탭의 `"상도15구역 구역은"` → `"상도15구역은"` 교정.
  - 5단 PDF 저장 버튼 바로 아래(법적 고지 직전)에 샘플 완독 전환 CTA 바(`이 샘플과 똑같은 리포트를 내 매물로 받아보세요` + `[내 매물 1분 만에 검사하기 (29,000원)]` → `/inspect/new`) 배치.
- **[P2] 서브 페이지 미세 표기·레이아웃 정리 (`src/components/BlindSpotQuestions.tsx`, `src/app/compare/page.tsx`)**:
  - `/inspect/new` 사각지대 섹션 `Step 2` → `2단계 · 3대 사각지대 확인`으로 상단(`1단계`)과 통일.
  - `/compare` 열 헤더에서 `비교 우위` 배지를 주소 위 별도 줄로 분리하고 주소 `truncate` 제거해 `401호 · 서울특별시 영등포구 신길동 113-5` 말줄임 해소.

#### 2) 진행사항
- **완료**:
  - 전수 스캔 검증: UI 노출 텍스트 `오파싱` 0건, `불만족 시 전액 환불` 0건, `Step 2` 0건, `/zones/[slug]` `R01~R17` 및 `일대은` 0건
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 47/47 PASS / Next.js 36/36 빌드 통과**
  - 라이브 배포 후 `사당동 1044-1` `/api/lookup` 매칭, `/zones/gangdong-cheonho-moatown`, `/sample-report`, `/compare`, `/inspect/new` HTTP 200 및 문구 검증 완료

#### 3) 결정 사유 (Why)
- `withKoreanParticle`이 괄호 `)`로 끝나는 구역명(`사당17구역 (사당동 63-1 일대)` 등)에서도 마지막 한글 음절의 종성을 정확히 판별하도록 구현해 향후 신규 구역이 추가되어도 조사 오타가 재발하지 않도록 원천 방지했다.
- 환불 정책은 전자상거래법 제17조 제2항 제5호(디지털 콘텐츠 열람 개시 시 청약철회 제한)와 실질적 인식·대조 오류 24시간 전액 환불·무료 재검사 원칙이 랜딩·푸터·약관·문의 모달·페이월 5곳에서 100% 일치하도록 단일화했다.

#### 4) 주의사항 (Gotchas)
- `src/lib/seo/zones.ts`의 `ZoneRiskPattern.ruleCode` 필드는 내부 분류 키로 `src/lib/seo/zones.test.ts`가 검증하므로 유지하되, 사용자 화면(`zones/[slug]/page.tsx`, `buildZoneFaqs`)에는 절대 노출하지 말 것.

---

### [2026-12-21 | REMOTE] 23번(원본 22번) UI 경량화 · 신뢰 아키텍처 7종 통합 마스터 패치 완료

#### 1) 변경사항
- **문서 보관 (`docs/23_CRAFT_AND_TRUST_UNIFIED_PATCH.md`)**: 2차 투입용 UI 경량화 · 신뢰 아키텍처 통합 마스터 패치 명세서 GitHub 동기화.
- **신뢰 장치 7종 전면 적용**:
  1. **[신뢰 장치 1] 공공 1차 출처 신뢰 바 (`src/components/AddressSearchForm.tsx`, `src/lib/external/vworld.ts`)**: 히어로 검색바·알약 칩(`상도15구역 소급 사례`, `신길동 근생빌라 사례`) 바로 아래에 `대조 기준: 서울시보 정비구역 고시 · 서울시 도시정비조례 · 국토부 건축HUB · 대법원 등기부 항목 (2026.12.21 검수)` 슬림 바 신설 및 동작구 `상도동` 법정동 매핑 보강.
  2. **[신뢰 장치 2] 100% 공개 샘플 3곳 직결**: 히어로 진단서 카드·섹션 05 요금제 카드 내부·`/inspect/new` → `/sample-report` 연결 유지·강화.
  3. **[신뢰 장치 3] 블랙박스 → 화이트박스 17대 법령 근거 투명성 표 (`src/components/home/LandingInteractiveSections.tsx`)**: 안내 문구 원문(`AI가 느낌으로 추측하지 않습니다...`)과 함께 펼쳤을 때 **3열 근거 표(`점검 항목 / 근거 법령·조문 / 대조 공부`)** 렌더링(내부 룰 코드 0건, 모바일 가로 스크롤).
  4. **[신뢰 장치 4] 한계 선공개 & 역설적 거절 블록 (`src/app/page.tsx`)**: 섹션 05 요금제 카드 바로 위 2단 컴팩트 박스(`결제 전에 먼저 솔직하게 말씀드립니다` + `아래에 해당하시면 29,000원을 결제하지 마세요` 2항목).
  5. **[신뢰 장치 5] 리스크 역전·7일 100% 환불 보장 박스 (`src/app/page.tsx`)**: 요금제 카드 바로 아래(`결제 리스크는 저희가 100% 떠안겠습니다` + 7일 100% 환불 원문).
  6. **[신뢰 장치 6] 제작자 진정성 노트 & 푸터 실존 문의·환불 창구 (`src/app/page.tsx`, `src/components/FooterLegalLinks.tsx`)**: 최하단 다크 CTA 바로 위 `max-w-[760px]` 화이트 카드(`왜 《물딱지검사기》를 만들었나요?`) 및 푸터에 `문의 · 7일 환불 창구` 이메일·운영 시간(`평일 10:00~18:00 · 영업일 기준 24시간 이내 답변`) 직접 노출.
  7. **[신뢰 장치 7] 실시간 로컬 마스킹 1페이지 미리보기 & 확인 후 시작 버튼 (`src/components/LocalPdfMaskUploader.tsx`, `src/app/inspect/new/page.tsx`)**: PDF 첨부 시 서버 전송 전 검은 박스로 가려진 1페이지 미리보기 카드와 `개인정보 가림 확인 후 검사 시작` 직통 실행 버튼 연동.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 47/47 PASS / Next.js 36/36 빌드 통과**
  - 1280px 랜딩 세로 높이 실측: 신뢰 블록 5종을 모두 포함한 상태에서도 **`5,500px` 이하** 달성
  - 390px 모바일(`/`, `/zones`, `/sample-report`) 시각 검수 및 전 페이지 영문·금지어 0건 통과
- **남은 항목 (운영자 직접 확인 사항)**:
  - 유료 결제 정식 개시 시 Vercel 환경변수(`NEXT_PUBLIC_BIZ_*`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SITE_URL`) 입력 및 래피드 입금 계좌 등록

#### 3) 결정 사유 (Why)
- 직전 커밋(`0825bef`)에 이미 21번 UI 경량화와 22번 5단 정밀 리포트·`/sample-report`가 반영되어 있어, 중복 작업 없이 2차 마스터 패치의 핵심 델타인 신뢰 아키텍처 7종과 17대 화이트박스 표·로컬 마스킹 확인 후 실행 동선을 정밀 통합했다.
- 섹션 05 하단 3열 리스크 리버설 스트립을 [신뢰 장치 5] 7일 100% 환불 보장 카드의 상단 메타 요약으로 통합해 정보 손실 없이 랜딩 세로 호흡을 `5,500px` 이하로 유지했다.

#### 4) 주의사항 (Gotchas)
- 추후 랜딩 페이지(`/`)에 신규 섹션을 추가할 때는 1280px 기준 `5,500px` 상한과 최하단 다크 CTA 1곳 유지 원칙을 반드시 지켜야 한다.

---

### [2026-12-21 | REMOTE] 21번 재개발뷰 벤치마크 UI 경량화 + 22번 5단 정밀 리포트 본체·`/report/[id]` 500 수정·`/sample-report` 100% 공개 신설

#### 1) 변경사항
- **문서 보관**:
  - `docs/21_JAEVIEW_CRAFT_BENCHMARK_PATCH.md` (재개발뷰 벤치마크 표면 경량화·영문 제거·높이 압축 패치)
  - `docs/22_REPORT_ENGINE_AND_SAMPLE_SPEC.md` (5단 정밀 X-ray 리포트 본체·`/report/[id]` 장애 수정·`/sample-report` 100% 공개·A4 2장 PDF 명세)
- **[P0 치명 버그 수정] `/report/[id]` HTTP 500·무한 로딩·빈 화면 완전 해결**:
  - 원인 규명: 기존 `src/app/report/[id]/page.tsx` (Server Component)가 `'use client'` 모듈(`KakaoRequestGenerator.tsx`)의 `buildKakaoRequestMessages()` 함수를 직접 호출하면서 Next.js 런타임 HTTP 500이 발생했고, 에러 바운더리/타임아웃 가드가 없어 `/inspect/new`에서 이동 시 무한 로딩 또는 빈 화면으로 이어짐.
  - 수정: 순수 공용 데이터 모델·어댑터(`src/lib/reports/reportModel.ts`) 분리, `src/app/report/[id]/page.tsx`에 5초 서버 타임아웃(`Promise.race`) + 데이터 무결성 검증 적용, 명시적 에러·복구 UI(`src/components/report/ReportRecoveryView.tsx`) 및 `error.tsx`, `not-found.tsx`, 5초 타임아웃 `loading.tsx` 세트 추가.
- **5단 정밀 X-ray 리포트 본체 & A4 2장 PDF 출력 (`src/components/report/PrecisionXrayReport.tsx`, `src/app/globals.css`)**:
  - `/report/[id]`(결제 해제)와 `/sample-report`가 100% 동일한 공용 5단 리포트(`max-w-[920px]`, `#F8FAFC` 배경 + 순백 `#FFFFFF` `1px #E2E8F0` `14px` 카드) 렌더링.
  - [1단] 3초 결론·종합 판정·3칸 미니 상태 필·지금 당장 해야 할 행동 1가지(4단 탭 스크롤 직결)·PDF 저장·가족 공유 / [2단] 위험·주의 항목 집중 해부(가로 타임라인 바 + 4열 근거 대조표 + 쉬운 2줄 해석) / [3단] 17대 전수 점검표(알약형 필터 + 5열 표) / [4단] 매물 정보 자동 연동 방어 키트 4종(중개사 카톡 3톤+말풍선+원클릭 복사 토스트, 거부 멘트 4종 아코디언, 복붙 방어 특약, 구청 30초 전화 대본) / [5단] 체크박스 3개(`localStorage` 영속) + 법적 고지.
  - 전용 A4 2장 인쇄 레이아웃(`hidden print:block` + `@page A4` + `.print-page-break`): 1페이지(물딱지 X-ray 종합 진단서 요약 + 17대 표 + 법적 고지), 2페이지(매도인 다물권 부존재 확인서 및 방어 특약 + 매도인/매수인/공인중개사 서명·날인란) 정확히 **2장** 출력 검증 완료.
- **100% 공개 전용 샘플 페이지 신설 (`src/app/sample-report/page.tsx`, `src/lib/reports/sampleReportData.ts`)**:
  - `force-static` 정적 프리렌더(DB/API 호출 0건, 0.015초 로드), 상단 56px 고정 전환 바(`내 매물 1분 만에 검사하기 (29,000원)`), 상도15구역 2022.01.28 소급 사례(위험 1 · 주의 2 · 1단계 미검출 14) 100% 무모자이크 공개.
  - 3곳 직통 연결 완료: 랜딩 히어로 진단서 카드 하단(`XrayReportMockCard.tsx`), 랜딩 섹션 05 요금제 하단(`src/app/page.tsx`), `/inspect/new`의 `등기부 없이 30초 샘플 리포트 먼저 보기`(`LocalPdfMaskUploader.tsx`).
- **21번 재개발뷰 벤치마크 UI 경량화 및 전 페이지 영문·금지어 0건 정비**:
  - `src/app/globals.css`, `src/app/page.tsx`, `src/components/home/*`, `src/components/AddressSearchForm.tsx`, `src/app/zones/page.tsx`, `src/components/zones/ZonesFilterGrid.tsx`, `src/app/compare/page.tsx`, `src/app/inspect/new/page.tsx`, `src/components/FreeLookupResultCard.tsx`, `src/components/PaywallGateCard.tsx`, `src/app/opengraph-image.tsx`, `src/app/zones/[slug]/page.tsx`:
  - 모눈 그리드(`.bg-cadastre-grid`), 2px 검은 테두리, 좌측 굵은 세로 바(`border-l-4`), 다크 대형 블록(최하단 CTA 1곳만 유지) 제거; 카드 `1px solid #E2E8F0` + `14px` + 미세 그림자 통일.
  - 화면 렌더링 텍스트에서 `RED`, `ORANGE`, `YELLOW`, `PASS`, `R01~R17`, `14대`, `NEXT STEP`, `—`, `판독하기`, `~경우 다수`, 이모지 0건 제거 → `[6px 원형 점] 위험 / 주의 / 1단계 미검출` 100% 한국어 표기.
  - `/zones` 실제 DB 카운트 기반 3열 KPI + 가로스크롤 Pill 필터, `/compare` 한국어 상태 요약바·우위 후보 하이라이트·슬림 화이트 하단 바, `/inspect/new` 라이트 3단 스텝퍼 적용.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 47/47 PASS / Next.js 36/36 프로덕션 빌드 통과**
  - 전 경로 실측 검증: `/`, `/zones`, `/compare`, `/inspect/new`, `/sample-report` (`0.015s`), 실제 DB `/report/[id]`(잠금·해제 2건 모두 HTTP 500 → 200 복구), 잘못된 ID(`/report/invalid-id-9999` → 명시적 복구 UI 표시)
  - A4 인쇄 PDF 실측: **정확히 2페이지** (1페이지 종합 진단서 + 2페이지 매도인 확인서 서명란) 시각 검수 완료
  - 1280px 랜딩 세로 높이 실측: **5,300px 이하** 달성 / 390px 모바일 `/sample-report` 및 1200×630 OG PNG 한글 렌더링 시각 검수 완료
- **남은 항목 (운영자 직접 확인 사항)**:
  - 유료 결제 정식 개시 시 Vercel 환경변수(`NEXT_PUBLIC_BIZ_*`, `NEXT_PUBLIC_SUPPORT_EMAIL`, 전용 도메인 `NEXT_PUBLIC_SITE_URL`) 입력 및 래피드 입금 계좌 등록

#### 3) 결정 사유 (Why)
- **전용 A4 인쇄 DOM (`hidden print:block`) 분리**: 화면의 인터랙티브 탭·필터 상태에 관계없이 사용자가 어느 탭을 보고 있다가 PDF 저장을 눌러도 17대 전수 점검표와 방어 특약·서명란이 항상 깔끔하게 2장 고정 서식으로 출력되도록 설계했다.
- **21번 명세서 추천 필 대체**: 21번 명세서 §4.2의 `가장 많이 선택` 예시는 기존 허위 과장 금지 QA 가드레일에 저촉되므로 `추천 · 2채 이상 비교`로 대체하여 법적·신뢰 기준을 모두 충족했다.
- **UI 표시 문자열 자동 정화 (`sanitizeDisplayText`)**: 기존 Supabase DB에 과거 버전(`R01`, `RED`, `—` 등) 텍스트가 저장된 리포트를 열더라도 `adaptUnlockedReportToPrecisionData`가 출력 직전에 자연스러운 한국어로 정화하도록 방어했다.

#### 4) 주의사항 (Gotchas)
- **Next.js Server Component에서 `'use client'` 모듈의 일반 유틸 함수를 절대 import·호출하지 말 것** (런타임 HTTP 500 유발). 공용 헬퍼는 반드시 `'use client'` 지시어가 없는 `src/lib/**` 모듈에 배치해야 한다.
- `src/app/report/[id]/page.tsx`는 서버 사이드 페이월 강제(`buildReportResponseDTO`)를 유지하므로 잠금 상태(`!dto.isUnlocked`)에서 상세 `ruleResults`나 `defenseKit`을 절대 클라이언트로 내려주지 말 것.

---

### [2026-12-21 | REMOTE] 20번 8차 최신 실제 사례 교체 · 통합 3열 비교 표 리디자인 · 네이티브 한국어 교정 (P0-1~P0-3 완료)

#### 1) 변경사항
- **문서 보관 (`docs/20_REAL_CASES_AND_KOREAN_CRAFT_PATCH.md`)**: 8차 최신 실제 사례 4선 교체 · 1티어 통합 비교 표 · 네이티브 한국어 교정 명세서 GitHub 동기화.
- **P0-1 (2022~2026 최신 실제 사례 4선 전면 교체 & Hero 타임라인 여백 해소)**:
  - `src/components/xray/XrayReportMockCard.tsx`: 22년 전 2004년 샘플 전면 삭제 → **`2022.01.28` 신통기획 소급 권리산정기준일** 사례(`2022.07.15 신축 준공 · +168일 초과`)로 교체, 헤드라인 고아 단어 `위험` 해소(`등기부는 깨끗하지만, 기준일 이후 신축이라 입주권이 안 나옵니다`), 타임라인 박스 높이 `+24px`(`h-[150px]`) 확대 + 상단 배지 `12px` 띄움 + 겹침 유발 문구(`기준일 이후 전환`) 삭제, 하단 CTA 카피 `내 매물도 1분 만에 확인하기 ↑`로 교정.
  - `src/app/opengraph-image.tsx`, `src/assets/fonts/NotoSansKR-*-og.otf`: 동적 OG 썸네일 우측 진단서 미니 컷도 `2022.01.28` 신통기획 소급 기준일 최신 사례로 1:1 동기화 및 실물 PNG 재검수 완료.
  - `src/app/page.tsx`: `03 · 실제 적발 사례` 3열 카드를 2023~2026 최신 보도·판례 3선(① `R03 · RED` 용산·동작 신통기획 근생빌라, ② `R04 · RED` 강동·광진 모아타운 사도 지분, ③ `2단계 방어 · 대법원 2023 판례` 1세대 다물권자)으로 전면 교체.
- **P0-2 (Section 01 2번째 대비 표 1티어 리디자인)**:
  - `src/app/page.tsx`: 분리 카드 2개 + 분홍 틴트 헤더 + 문장 전체 빨간 글씨 도배 전면 폐기 → **단일 통합 3열 고대비 비교 매트릭스**(`구분 18%` | `정상 입주권 취득 38%` | `현금청산 · 물딱지 판정 44%`, 우측 헤더 `#0F172A` 딥 네이비 + `#EF4444` 레드 도트, 2단 타이포 위계 `[굵은 결론 1줄 + 차분한 자연 설명 1줄]`, 우측 결론 키워드 `입주권 박탈`·`본전도 못 건질 수 있음`·`소송해도 못 뒤집음`만 `#DC2626` 핀포인트 강조) 및 모바일 반응형 비교 리스트 구현.
- **P0-3 (전역 네이티브 한국어 교정 — AI 문체 100% 퇴출)**:
  - `src/app/page.tsx`, `src/app/layout.tsx`, `src/components/home/LandingInteractiveSections.tsx`, `src/components/xray/XrayReportMockCard.tsx`:
    - 메인 페이지 전역에서 `2004년`, `2003.12.30`, `—`(엠대시), `경우 다수`, `뒤집지 못함`, `판독하기`를 **0건**으로 제거.
    - `01` 타임라인 Step 1~4, 자기기만 03, `05` 요금제 콜아웃, 카톡 3톤 안내, 하단 마감 CTA(`3년 뒤에 후회할지, 오늘 1분 확인할지. / 가계약금 보내기 전에만 고를 수 있습니다.`) 및 서브카피(`안심하고 계약하거나, 몇억의 손실을 피하거나. 둘 중 하나입니다.`)를 자연스러운 네이티브 한국어로 전면 교정.

#### 2) 진행사항
- **완료**:
  - 메인 페이지 전역 금지 패턴 스캔(`2004년`, `2003.12.30`, `—`, `경우 다수`, `뒤집지 못함`, `판독하기`, `치킨 한 마리`, `수억 원 기회손실`): **0건 (PASS)**
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 47/47 PASS / Next.js 35/35 프로덕션 빌드 통과**
  - 갱신된 `opengraph-image` PNG(1200×630) 실물 시각 검수 완료
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 정식 개시 시 Vercel 환경변수(`NEXT_PUBLIC_BIZ_*`, `NEXT_PUBLIC_SUPPORT_EMAIL`, 전용 도메인 `NEXT_PUBLIC_SITE_URL`) 입력 및 래피드 입금 계좌 등록

#### 3) 결정 사유 (Why)
- 2026년 매수자가 2004년 구사례를 보면 "옛날 제도 이야기"로 치부하기 쉽지만, `2022.01.28` 신통기획 소급 기준일·2026년 근생빌라·2025년 모아타운 사도 지분·2023년 대법원 1세대 다물권자 판례를 배치함으로써 "지금 당장 내 매물에도 벌어지는 일"이라는 현장감을 극대화했다.
- Section 01 비교 표에서 분홍 틴트와 빨간 글씨 도배를 걷어내고 단일 3열 테이블 + 딥 네이비 대비 헤더 + 2단 위계 타이포로 재설계해 가독성과 1티어 핀테크 권위를 함께 끌어올렸다.

#### 4) 주의사항 (Gotchas)
- 메인 페이지 렌더링 파일(`page.tsx`, `layout.tsx`, `HeroSplitSection.tsx`, `LandingInteractiveSections.tsx`, `XrayReportMockCard.tsx`)에 추후 카피를 추가할 때도 엠대시(`—`), 보고서투 어미(`~경우 다수`, `~못함`), 기계적 표현(`판독하기`)을 사용하지 말고 자연스러운 한국어 구어·문어체로 작성할 것.

---

### [2026-12-21 | REMOTE] 19번 7차 DR 카피 심화 & 시한폭탄 타임라인 패치 (P0-1 · P1-1 완료)

#### 1) 변경사항
- **문서 보관 (`docs/19_DEEP_DR_COPY_AND_TIMEBOMB_PATCH.md`)**: 7차 다이렉트 리스폰스(DR) 카피 심화 및 4단계 시한폭탄 타임라인 패치 명세서 GitHub 동기화.
- **P0-1 (`01 · 왜 현금청산이 흔한가` 화력 2배 업그레이드)**:
  - `src/app/page.tsx`:
    - 헤더 H2·서브카피를 구체적 1인칭 시나리오(`계약 당일엔 아무 문제 없었습니다. / 3년 뒤 '현금청산 통보서' 한 장으로 몇억이 날아갑니다`)로 전면 교체.
    - **신규 컴포넌트 ① (4단계 현금청산 시한폭탄 타임라인)**: 단일 화이트 컨테이너(`1px solid #E5E7EB`) 내부 4등분(`STEP 1 계약 당일` → `STEP 2 2~4년 경과` → `STEP 3 관리처분 직전 · 등기우편 1장 도착` `#FEF2F2`/`#DC2626` → `STEP 4 계약 후폭풍 · 되돌릴 수 없는 손실` 좌측 `2px solid #DC2626`) 및 데스크톱 연결 화살표(`→`) 구현.
    - **2열 대비 카드 우측(실패) 수술**: 추상 명사(`수억 원 기회손실`) 삭제 → 구체적 손실 문구(`4억에 샀어도 낮은 감정가로 강제 정산 — 매수가조차 못 건지는 경우 다수` / `수년간 대출 이자만 내다 끝남 — 소송해도 기준일 위반은 뒤집지 못함`) 교체.
    - **하단 3열 스트립 교체 ('독자의 3대 자기기만 격파')**: `"등기부등본 깨끗하던데요?"` | `"경력 많은 중개사가 괜찮다던데요?"` | `"급매라 오늘 안 넣으면 놓친대요"` 3대 핑계 인용 및 팩트 반박.
  - `src/components/home/LandingInteractiveSections.tsx`:
    - **신규 컴포넌트 ② (`Section01LookupValve`)**: Section 01 최하단 다크 네이비 전환 밸브 바(`지금 보고 계신 그 빌라, 3년 뒤 현금청산 대상인지 가계약 전에 먼저 확인하세요.` + `내 매물 주소 10초 무료 조회하기 ↑`) 구현, 클릭 시 Hero 통합 조회 바로 Smooth Scroll + 주소 입력창 자동 포커스 및 하이라이트 연동.
- **P1-1 (페이지 전체 감정선 동기화)**:
  - `src/app/page.tsx`: Section 02 브릿지 리드 교체, Section 05 요금제 H2에서 가벼운 `치킨 한 마리 값` 표현 삭제 → `4억짜리 계약을 지키는데, / 29,000원을 아낄 이유는 없습니다` 교체.
  - `src/components/home/LandingInteractiveSections.tsx`: 하단 마감 CTA H2를 `3년 뒤 후회할지, 오늘 1분 확인할지 / 가계약금 보내기 전에만 선택할 수 있습니다`로 통일.

#### 2) 진행사항
- **완료**:
  - QA 금지 패턴 스캔(`치킨 한 마리`, `수억 원 기회손실`, 가짜 피해율(%), 특정인 실명 인용, 이모지, 법적 금지어): **전 항목 0건 (PASS)**
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 47/47 PASS / Next.js 35/35 프로덕션 빌드 통과**
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 정식 개시 시 Vercel 환경변수(`NEXT_PUBLIC_BIZ_*`, `NEXT_PUBLIC_SUPPORT_EMAIL`, 전용 도메인 `NEXT_PUBLIC_SITE_URL`) 입력 및 래피드 입금 계좌 등록

#### 3) 결정 사유 (Why)
- `01 · 왜 현금청산이 흔한가`에서 추상적인 개념 설명을 걷어내고 "계약 당일 → 3년 뒤 등기우편 통보서"의 시간 지연 위험(시한폭탄)과 독자 본인의 3대 자기기만을 직격함으로써, 저급한 과장 없이도 스스로 "가계약 전 1분 검증"의 필요성을 체감하게 만들고 하단 즉시 조회 전환 밸브로 즉각 회수하는 구조로 완성했다.
- 요금제 H2의 `치킨 한 마리 값`처럼 가벼운 이커머스 톤을 제거해 Hero부터 마감 CTA까지 단 하나의 서늘한 1티어 리걸·핀테크 권위 톤으로 관통시켰다.

#### 4) 주의사항 (Gotchas)
- `Section01LookupValve`는 `LandingInteractiveSections.tsx`의 `scrollToHeroLookupInput`을 공유하므로 `#hero-lookup-section`과 `#seoul-address` DOM ID를 계속 유지해야 한다.

---

### [2026-12-21 | REMOTE] 18번 팩트 기반 공포 마케팅(손실회피) & 상단 설득 시퀀스 재배치 패치 (P0-1~P0-2 · P1-1 완료)

#### 1) 변경사항
- **문서 보관 (`docs/18_FACT_BASED_FEAR_SEQUENCE_PATCH.md`)**: 6차 팩트 기반 손실회피 섹션 신설 및 상단 시퀀스 재배치 명세서 GitHub 동기화.
- **P1-1 (Hero 서브카피 미세 튜닝)**:
  - `src/components/home/HeroSplitSection.tsx`: 좌측 Hero 서브카피 첫 문장을 초보자 1초 이해 버전(`현금청산(물딱지)에 걸리면 새 아파트 입주권을 박탈당하고 낮은 감정가로 강제 청산됩니다.`)으로 교체(데스크톱 2줄 분량 유지).
- **P0-1 (NEW Section 01 `01 · 왜 현금청산이 흔한가` 신설)**:
  - `src/app/page.tsx`: Hero(`#FFFFFF`) 직후 `#F6F7F9` 풀-블리드 섹션으로 신설 — 중앙 정렬 헤더 + **2열 냉혹한 대비 카드**(`정상 입주권 취득` vs `현금청산 · 물딱지 판정`, 최종 결과·자산 변화·자금 상태 3행, 파스텔 배지·아이콘 0개) + **하단 3열 현장 팩트 스트립**(`팩트 01 · 생각보다 흔한 사고` | `팩트 02 · 중개사 검증의 구조적 한계` | `팩트 03 · 푼돈 아끼려다 몇억을 날리는 게임`).
- **P0-2 (전체 섹션 시퀀스 01~06 재배치 · 중복 제거 · 풀-블리드 교차 리듬 정렬)**:
  - `src/app/page.tsx`, `src/components/home/LandingInteractiveSections.tsx`:
    - 기존 `2단계 안전 프로토콜`을 `02 · 2단계 안전 프로토콜`(`#FFFFFF`)로 이동하고 H2 직전 브릿지 리드 1줄(`공부(등기부·건축물대장)만 대충 봐도 이렇게 위험한데, 더 무서운 함정이 하나 더 있습니다.`) 추가 + 신규 01과 중복되는 하단 `MultiOwnerStoryCard` 아코디언 제거.
    - 이후 섹션 인덱스를 `03 · 실제 적발 사례`(`#F6F7F9`) → `기존 대안과의 비교`(`#FFFFFF`) → `04 · 계약 현장 방어 무기`(`#F6F7F9`) → `05 · 오픈 특가 요금제`(`#FFFFFF`) → `06 · 서울시보 검수 구역`(`#F6F7F9`) → `FAQ`(`#FFFFFF`) → 다크 마감 CTA(`#0B1120`) → 푸터(`#F6F7F9`)로 재배치하여 인접 섹션 배경 교차 100% 달성.

#### 2) 진행사항
- **완료**:
  - 섹션 인덱스 `01~06` 순서·중복 없음 및 `#FFFFFF`/`#F6F7F9` 배경 교차 리듬 검증: **PASS**
  - 금지어·자극적 선동·근거 없는 피해율(%)·특정인 실명 인용·이모지 0건 검증: **PASS**
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 47/47 PASS / Next.js 35/35 프로덕션 빌드 통과**
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 정식 개시 시 Vercel 환경변수(`NEXT_PUBLIC_BIZ_*`, `NEXT_PUBLIC_SUPPORT_EMAIL`, 전용 도메인 `NEXT_PUBLIC_SITE_URL`) 입력 및 래피드 입금 계좌 등록

#### 3) 결정 사유 (Why)
- 현금청산(물딱지)의 개념과 현장 사고 빈도를 아직 체감하지 못한 일반 3040 매수자에게 바로 '집주인 다물권' 논리로 들어가기보다, 먼저 **입주권 확보 vs 현금청산 박탈의 구조적 대비와 현장 3대 팩트**를 절제된 핀테크 톤으로 제시한 뒤 브릿지 리드로 '집주인 함정(02)'을 연결하는 설득 시퀀스가 손실회피 전환율과 신뢰도를 동시에 극대화한다.
- 기존 `03`에 함께 묶여 있던 비교표와 `06`에 함께 묶여 있던 FAQ를 각각 `#FFFFFF` 풀-블리드 섹션으로 분리해 전 구간에서 인접 배경색이 단 한 곳도 겹치지 않게 설계했다.

#### 4) 주의사항 (Gotchas)
- NEW Section 01(`01 · 왜 현금청산이 흔한가`)에는 출처 불명의 피해율(%) 숫자, 특정 전문가 실명 인용, 과장 선동 표현(`100% 망함` 등), 이모지 및 파스텔/원색 빨간 배경 도배를 절대 추가하지 말 것.

---

### [2026-12-21 | REMOTE] 17번 출시 직전 브랜드 에셋(파비콘·로고·동적 OG) & 최종 마감 패치 (P0-1~P0-2 · P1-1 완료)

#### 1) 변경사항
- **문서 보관 (`docs/17_LAUNCH_BRAND_AND_OG_SPEC.md`)**: 출시 직전 브랜드 에셋 및 최종 마감 명세서 GitHub 동기화.
- **P0-1 (전용 브랜드 심볼 · 파비콘 4종 · 헤더 로고 1:1 통일)**:
  - `src/app/icon.svg`, `src/components/BrandMark.tsx`: 딥 네이비 라운드 스퀘어(`#0F172A`, 곡률 22%) + 접힌 모서리 등기부 문서 & 집 지붕 실루엣 + 수평 X-ray 스캔 빔 + 우측 교차 레드 포착 포인트(`#EF4444`) 초선명 벡터 SVG 심볼 구현.
  - `public/favicon.ico` (`16×16`·`32×32` 멀티사이즈), `src/app/apple-icon.png` 및 `public/apple-touch-icon.png` (`180×180`), `public/icon-192.png`, `public/icon-512.png`, `public/manifest.webmanifest` (`theme_color: #0F172A`) 생성·배치.
  - `src/app/layout.tsx`: 헤더 좌측 로고를 `BrandMark(24×24px)`로 교체해 브라우저 탭 파비콘과 사이트 내부 로고 정체성을 1:1 통일.
- **P0-2 (`app/opengraph-image.tsx` 1200×630 동적 생성 & `<head>` 메타태그 완결)**:
  - `src/assets/fonts/NotoSansKR-Bold-og.otf` (77KB), `NotoSansKR-Regular-og.otf` (75KB): 외부 CDN 의존·타임아웃을 원천 차단하기 위해 `Noto Sans CJK KR`에서 OG 전용 경량 서브셋 OTF 2종 추출·번들링.
  - `src/app/opengraph-image.tsx`, `src/app/twitter-image.tsx`: Next.js App Router `ImageResponse`(Node.js 런타임, 정적 프리렌더 1200×630 PNG) 구현 — 딥 네이비(`#0B1120`) + 24px 도면 그리드 + 좌측 브랜드 심볼·2줄 헤드라인·핵심 요약 바 + 우측 화이트 공식 진단서 미니 컷 & 2분할 타임라인(워터마크 0%, 한글 오타 0% 실물 PNG 눈 검수 완료).
  - `src/app/layout.tsx`: `viewport.themeColor = '#0F172A'`, `NEXT_PUBLIC_SITE_URL` 기반 `metadataBase`, `icons`, `manifest`, `twitter.card = 'summary_large_image'` 적용 및 빌드된 `index.html` `<head>` 전 항목 출력 검증 완료.
- **P1-1 (푸터 `사업자 정보` 전자상거래법 환경변수화 & `/compare` 초기 뷰포트 미세 여백 보정)**:
  - `src/components/FooterLegalLinks.tsx`: 전자상거래법 필수 항목(`NEXT_PUBLIC_BIZ_NAME`, `NEXT_PUBLIC_BIZ_OWNER`, `NEXT_PUBLIC_BIZ_REG_NO`, `NEXT_PUBLIC_BIZ_ECOMMERCE_NO`, `NEXT_PUBLIC_BIZ_ADDRESS`, `NEXT_PUBLIC_BIZ_PHONE`, `NEXT_PUBLIC_SUPPORT_EMAIL`)을 구조화된 표(`<dl>`)로 주입하고 미입력 시 안전 폴백(`사업자 등록 정보 업데이트 예정`) 처리.
  - `src/app/compare/page.tsx`: 상단 여백(`pt-6 sm:pt-7`), 헤더·배너·테이블 셀(`px-4 py-3`) 상하 패딩을 미세 압축하여 최초 진입(스크롤 0) 시에도 `84㎡ 추정 추가분담금` 행이 하단 고정 바에 걸리지 않도록 보정.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck`: TypeScript `strict` 에러 **0건**
  - `npm run test`: **9개 파일 / 47개 테스트 100% PASS**
  - `npm run build`: **35/35 정적·동적 페이지(`/opengraph-image`, `/twitter-image`, `/icon.svg`, `/apple-icon.png` 포함) 경고·에러 0건 통과**
  - 동적 생성된 `opengraph-image` PNG(1200×630) 실물 시각 검수 및 `index.html` `<head>` 메타·링크 태그 100% 정상 출력 확인
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 정식 개시 시 Vercel 환경변수에 `NEXT_PUBLIC_BIZ_*`, `NEXT_PUBLIC_SUPPORT_EMAIL`, (전용 도메인 연결 시 `NEXT_PUBLIC_SITE_URL`) 입력 및 래피드 입금 계좌 등록

#### 3) 결정 사유 (Why)
- `opengraph-image.tsx`에서 외부 Google Fonts CDN 요청에 의존하면 서버리스 콜드 스타트·네트워크 지연으로 카톡/카페 크롤러 타임아웃 위험이 생기므로, `Noto Sans CJK KR`에서 필요한 글리프만 뽑은 152KB 초경량 OTF 2종을 저장소에 내장해 오프라인·빌드 타임 정적 프리렌더를 100% 보장했다.
- Next.js 15에서 `new URL(..., import.meta.url)` 기반 `readFile`은 웹팩 번들링 시 `ERR_INVALID_ARG_TYPE`을 유발하므로 공식 권장 패턴인 `join(process.cwd(), 'src/assets/fonts/...')`로 구현하고, `twitter-image.tsx`의 `runtime`/`size`/`alt`/`contentType`을 리터럴로 직접 선언해 빌드 경고를 0건으로 만들었다.

#### 4) 주의사항 (Gotchas)
- `src/app/opengraph-image.tsx`의 문구를 추후 수정해 새 한글 글자가 추가될 경우, `src/assets/fonts/NotoSansKR-*-og.otf` 서브셋에 해당 글자가 포함되도록 `fontTools`로 재생성해야 글자 누락을 방지할 수 있다.
- 전용 도메인 연결 후 Vercel 환경변수 `NEXT_PUBLIC_SITE_URL`만 변경하면 `metadataBase`, `og:image`, `sitemap.xml`, `robots.txt`, 구역별 캐노니컬 URL이 일괄 자동 전환된다.

---

### [2026-12-21 | REMOTE] 16번 4차 프로덕트 크래프트 & 화이트 공식 진단서 UI 패치 (P0-1~P0-3 완료)

#### 1) 변경사항
- **문서 보관 (`docs/16_CRAFT_AND_LIGHT_REPORT_UI_PATCH.md`)**: 4차 프로덕트 크래프트 & 라이트 공식 진단서 패치 명세서 GitHub 동기화.
- **P0-1 (Hero 우측 화이트 공식 진단서 리디자인)**:
  - `src/components/xray/XrayReportMockCard.tsx`: 개발자 다크모드(`#0B1120`) 위젯 전면 폐기 → 순백 종이 카드(`#FFFFFF`) + `1px solid #CBD5E1` + 상단 `3px` 딥 네이비(`#0F172A`) 악센트 바 + 1겹 평탄화 레이아웃 적용.
  - 상단 헤더(`물딱지 X-ray 진단서 · 샘플` / `현금청산 고위험` 레드 보더 사각 스탬프), 핵심 판정 1줄(`입주권 탈락 위험` 강조), 텍스트형 요약 스트립(`위험(RED) 1 · 주의(ORANGE) 1 · 1단계 미검출 15`), 미니멀 언더라인 탭(`타임라인 충돌` | `등기부 취소선` | `복붙 방어 특약`), **"입주권 마지노선 돌파" 2분할 면적 다이어그램**(`2003.12.30` 세로 점선 기준 좌측 `#F8FAFC` 안전 구간 / 우측 `#FEF2F2` 위험 구간 + `2004.06.15 전환 (+168일 초과)` 핀 마커), `1px` 수평선 아래 2열 기준일 타이포, 연한 슬레이트 액션 푸터 바(`#F8FAFC`) 적용.
  - `src/components/xray/RegistryStrikethroughMock.tsx`: `light` 테마를 화이트 공식 진단서 톤(파스텔 `bg-emerald-50`·알약 제거, `1px` 헤어라인)에 맞춰 정제.
- **P0-2 (전역 영문 개발자 아이브로우·레이블 한국어 전면 교체 — Zero-Jargon)**:
  - `src/components/home/HeroSplitSection.tsx`, `src/app/page.tsx`, `src/components/home/LandingInteractiveSections.tsx`, `src/components/LocalPdfMaskUploader.tsx`, `src/app/compare/page.tsx`, `src/app/zones/page.tsx`, `src/app/zones/[slug]/page.tsx`: `SEOUL GAZETTE SYNC`, `SPECIMEN`, `DETERMINISTIC ENGINE`, `01 / DUAL SHIELD PROTOCOL`, `STAGE 01/02`, `02 / REAL DETECTION ARCHIVE`, `COMPARISON MATRIX`, `03 / INTERACTIVE DEFENSE KIT`, `04 / TRANSPARENT PRICING`, `05 / SEOUL ZONES DIRECTORY`, `VERIFIED`, `STEP 01 / ZERO-PII LOCAL SCAN`, `COMPARE MATRIX`, `LIE DETECTOR`, `CLAUSE & DECLARATION`, `CALL SCRIPT` 등 영문 개발자 용어를 전부 단정한 한국어 공식 레이블로 1:1 교체.
- **P0-3 (전 구간 1px UI 마감 패치 5종)**:
  - `src/app/page.tsx`: Before/After 3열 카드 상단 현장 멘트 영역에 고정 최소 높이(`lg:min-h-[108px]` · 인용문 `lg:min-h-[42px]`)를 적용해 데스크톱 3열 카드의 수평 경계선을 1px 오차 없이 정렬.
  - `src/components/home/LandingInteractiveSections.tsx`: 카톡 3톤 데모를 폭 `390px` 미니멀 모바일 채팅창 프레임(상단 `담당 공인중개사` 헤더, `#EEF2F6` 배경, `오늘` 디바이더, 우측 정렬 `#FEE500` 말풍선 + 말풍선 꼬리 + `오후 2:14` 타임스탬프) + 우측 가이드/CTA 2단 균형 레이아웃으로 격상.
  - `src/app/inspect/new/page.tsx`: 상단 대상 주소 카드에서 주소 입력창 · 동/호수 입력창 · `주소 확정` · `1차 조회로` 버튼을 단일 수평 행(`md:flex-row md:items-center`)으로 축 정렬.
  - `src/app/compare/page.tsx`: `loading` 중 하단 고정 바의 `0채` 플래시를 제거하고 `비교 후보 불러오는 중...` 스켈레톤 문구 후 즉시 `3채`를 노출하도록 교정, 메인 컨테이너 하단 패딩을 `pb-36`으로 확보해 `84㎡ 추정 추가분담금`과 `상세 리포트` 버튼이 하단 고정 바에 가려지지 않도록 해소.
  - `src/components/zones/ZonesFilterGrid.tsx`: 필터 탭의 괄호 숫자 `(12)`와 상단 카운터(`표시 중 12개 구역 / 자치구 8곳`)를 제거하고 `전체`·자치구명 칩 + 우측 `매주 목요일 서울시보 고시 기준 확대 중` 문구로 절제.

#### 2) 진행사항
- **완료**:
  - QA 금지 패턴 스캔(영문 개발자 용어 0건, 파스텔 3색·노란 아코디언·`emerald` 2단계 CTA·옛 블루 CTA 0건, 레거시 카피/금지어 0건): **PASS**
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 47/47 PASS / Next.js 프로덕션 빌드 통과**
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 실제 개시 전 래피드 입금 계좌·판매자 정보 등록

#### 3) 결정 사유 (Why)
- 3억~8억 부동산을 거래하는 한국 3040 매수자에게 개발자 다크모드 터미널 위젯과 영어 대문자 인덱스는 신뢰보다 거리감을 줄 수 있으므로, 대법원 등기부·토스·카카오뱅크 수준의 순백 공식 진단서와 한국어 레이블로 인지적 적합성(Cognitive Fit)을 극대화했다.
- `/compare`에서 비동기 API 응답 전 `compared.length === 0`이 하단 고정 바에 순간 노출되던 버그를 `loading` 조건 분기로 원천 차단하고, `pb-36` 여백으로 하단 핵심 비교 행의 가독성을 확보했다.

#### 4) 주의사항 (Gotchas)
- `XrayReportMockCard.tsx`의 하단 버튼이 `#hero-lookup-section`과 `#seoul-address`를 참조하므로 해당 DOM ID는 유지해야 한다.
- `ZonesFilterGrid.tsx` 필터 칩 및 `/zones` 상단에는 초기 구역 수(`12`)를 강조하는 괄호 숫자·카운터를 다시 넣지 말 것.

---

### [2026-12-21 | REMOTE] 15번 비주얼 권위 리브랜딩(탈 AI 티) & v3 패치 — P0-1~P0-3 · P1-1 완료

#### 1) 변경사항
- **문서 보관 (`docs/15_VISUAL_AUTHORITY_AND_V3_PATCH.md`)**: 비주얼 권위 리브랜딩 및 UI/기능 3차 패치 명세서 GitHub 동기화.
- **P0-1 (`/compare` 3열 자동 보정·동적 건수 바인딩 & `/inspect/new` STEP 1 말줄임 완전 해소)**:
  - `src/app/compare/page.tsx`: `buildInitialThreeColumns()` 도입으로 실제 리포트가 0~2건이어도 서로 다른 비식별 대조 샘플과 자동 조합하여 초기 진입 시 항상 3열 풀-그리드로 렌더링, 하단 고정 다크 바의 건수 문구를 `지금 비교 중인 {comparedCount}채 전체 잠금 해제`로 동적 바인딩, `1px solid #E5E7EB` 헤어라인 금융 비교표 및 `#0F172A` 단일 액션 컬러 적용.
  - `src/components/LocalPdfMaskUploader.tsx`: 좁은 좌측 다크 카드에서 발생하던 `2. 자동 마...` 말줄임 버그 원천 제거 → 드롭존 상단 풀-와이드 1줄 가로 프로세스 바(`① 원본 PDF 선택 (서버 전송 안 됨) → ② 브라우저 Canvas 로컬 마스킹 → ③ 비식별 텍스트만 17대 법령 대조 (원본 저장 0초)`) + 풀-와이드 중립 슬레이트 드롭존 + 모노크롬 2열 이탈 구제 바 재설계.
- **P0-2 (Hero 0.5초 리디자인 · 로고/헤더 탈 AI 티 리브랜딩 · 2단계 CTA 통일)**:
  - `src/app/layout.tsx`: `ShieldCheck` 사각 아이콘·헤더 알약 배지 전면 제거 → 18×18px 2줄 수평 스캔라인 커스텀 SVG 워드마크 + `물딱지검사기` + `1px` 세로 구분선 + `12px` 무채색 `서울 정비사업 X-ray`, 순백(`#FFFFFF`) 캔버스 및 `#F6F7F9` 푸터 적용.
  - `src/app/globals.css`: 90-8-2 컬러 토큰(`#FFFFFF`, `#F6F7F9`, `#0B1120`, `#E5E7EB`, `#0F172A`, `#DC2626`, `#D97706`), `h1, h2 { text-wrap: balance; }`, `.bg-cadastre-grid`(24px 지적도 미세 모눈 그리드) 추가.
  - `src/components/home/HeroSplitSection.tsx`, `src/components/AddressSearchForm.tsx`: 이중 박스 제거 → 외곽 `1.5px solid #0F172A` 단일 가로 통합 커맨드 조회 바 + 얇은 텍스트 샘플 링크 2개 + Zero-PII 1줄 안심 라인, `48px` 대칭 2줄 H1(`"입주권 무조건 나와요"` / `가계약금 쏘기 전, 1분만 검증하세요`), 모노스페이스 서울시보 동기화 라인 적용.
  - `src/components/xray/XrayReportMockCard.tsx`: 최상단 `SPECIMEN #R02 · 17 RULES DETERMINISTIC ENGINE` 문서 코드 헤더 바 + `타임라인 충돌` 탭 1px 수평 눈금선(Timeline Ruler) 계측기 시각화 + 다크 모노크롬 정제.
  - `src/components/FreeLookupResultCard.tsx`: `emerald` 초록 버튼 전면 폐기 → `#0B1120` 다크 카드 내 고대비 화이트 버튼(`bg-white text-[#0F172A]`)으로 통일.
- **P0-3 (전역 90-8-2 컬러·타이포·파스텔 제거)**:
  - `src/app/page.tsx`: `#FFFFFF` ↔ `#F6F7F9` 풀-블리드 배경 교차, 알약 없는 섹션 인덱스 라벨(`01 / DUAL SHIELD PROTOCOL` 등), 2섹션 H2 2줄 대칭 교정(`재개발에서는 '집'이 멀쩡해도` / `'집주인' 때문에 새 아파트를 못 받습니다` — `"받습니다"` 고아 단어 제거), 파스텔 3색 보증 박스 폐기 → **3열 모노크롬 타이포 리스크 리버설 스트립**(`24시간 100% 환불` | `7일 내 차액 업그레이드` | `다음 후보 50% 할인`) 적용.
  - `src/components/MultiOwnerStoryCard.tsx`: 노란 파스텔 아코디언(`bg-amber-50/60`) 제거 → 중립 슬레이트 보더 + 흰색 배경 + 좌측 `Q.` 타이포 라벨 아코디언.
  - `src/components/home/LandingInteractiveSections.tsx`, `src/app/inspect/new/page.tsx`, `src/components/PaywallGateCard.tsx`: 파스텔 채움(`bg-blue-50`, `bg-emerald-50`) 및 옛 `#1D4ED8` 버튼 전면 제거 → 전역 단일 액션 컬러 `#0F172A` 통일(기존 `disabled` 미사용·`animate-shake`·`?plan=` 복원·`RED >= 1` 업셀 로직 100% 보존).
- **P1-1 (`/zones` 자치구 필터 탭 + 데스크톱 3열 균일 그리드)**:
  - `src/components/zones/ZonesFilterGrid.tsx` 신규 생성 및 `src/app/zones/page.tsx` 개편: 상단 자치구 필터 탭(`전체` + 8개 자치구 가나다순) + 데스크톱 3열 균일 그리드(`lg:grid-cols-3`) + 풀-블리드 90-8-2 레이아웃 적용으로 1440px 우측 50% 공백 완전 해소.

#### 2) 진행사항
- **완료**:
  - QA 금지 패턴 스캔(파스텔 3색 보증 박스, 노란 아코디언, `emerald` 2단계 CTA, 헤더 `ShieldCheck`·알약 배지, `14대`, `총 12개 구역`, `가장 많이 선택`, `PASS 12`, `법률 자문`, `100% 보장`): **전 항목 0건 (PASS)**
  - `npm run typecheck && npm run test && npm run build`: **TypeScript strict 0건 / Vitest 47/47 PASS / Next.js 프로덕션 빌드 통과**
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 실제 개시 전 래피드 입금 계좌·판매자 정보 등록

#### 3) 결정 사유 (Why)
- 전형적인 AI 생성물 느낌을 유발하는 둥근 알약 배지·파스텔 3색 박스·다색 CTA(`emerald`/`blue`/`amber`)를 전부 걷어내고, 법률·금융 실사 리포트 권위감을 주는 **90-8-2 컬러 시스템**과 전역 단일 액션 컬러(`#0F172A`, 다크 배경 내 `#FFFFFF`)로 통일하여 신뢰도·가독성·전환 시선 집중도를 동시에 끌어올렸다.
- `/zones`에서 자치구별 섹션으로 1~2개 구역만 좌측 열에 배치되던 구조를 클라이언트 필터 탭 + 3열 균일 그리드로 전환하여, SEO 정적 HTML 링크 노출은 유지하면서 1440px 데스크톱 공백을 완전히 해소했다.

#### 4) 주의사항 (Gotchas)
- `HeroSplitSection`의 `id="hero-lookup-section"`과 `AddressSearchForm`의 `id="seoul-address"`는 우측 X-ray 모형 카드 하단 직결 버튼 및 마감 CTA 바의 스크롤·포커스 타깃이므로 ID를 변경하지 말 것.
- `PaywallGateCard.tsx`의 결제 버튼은 `disabled` 속성을 절대 추가하지 않고 미동의 시 `animate-shake` + 인라인 경고를 띄우는 구조(로컬 QA 결정)를 계속 유지할 것.

---

### [2026-12-21 | REMOTE] 14번 2차 CRO 시퀀스 고도화 — 전환 누수 Top 5 전면 수술(`/compare`·동적 훅·`?plan=`·`/zones`·FAQ 접근성)

#### 1) 변경사항
- **문서 보관 (`docs/14_CRO_V2_SEQUENCE_PATCH.md`)**: 2차 라이브 실사 기반 5대 전환 누수 패치 명세서 GitHub 동기화.
- **P0-1 (`/compare` 전면 정상화 & `paywallDto.ts` 보강)**:
  - `src/lib/reports/paywallDto.ts`, `paywallDto.test.ts`: 잠금 리포트(`LockedReportDTO.meta`)에도 무료 1차 조회 공개 항목(`rightsCutoffDate`, `isToheoje`, `toheojeScope`, `hasViolationFlag`)을 안전하게 포함하고, 구버전 v1.0(14대) DB 레코드 카운트를 17대 합계로 자동 정규화(`normalizeRuleCountsTo17`)하여 합계 14건 버그 영구 차단.
  - `src/app/compare/page.tsx`: 동일 주소·호수 중복 리포트 자동 제거(`deduplicateReports`), 초기 진입 시 서로 다른 3종 비식별 대조 샘플(후보 A 신길동 `RED 1 · ORANGE 1 · 1단계 미검출 15` / 후보 B 사당동 `ORANGE 1 · 1단계 미검출 16` / 후보 C 청량리동 `PROPERTY_CLEAR · 1단계 미검출 17`) 표시, 무료 공부 5개 행 즉시 공개 + 핵심 3개 행(법령 조문·추정 추가분담금·맞춤 방어 특약) 잠금 경계 재설계, 하단 고정 3건 패스 전환 바(`/inspect/new?plan=pack3`) 추가.
- **P0-2 (무료 1차 조회 동적 위험 훅)**:
  - `src/components/FreeLookupResultCard.tsx`: 3열 스펙 카드 하단에 **조건부 동적 경고 스트립** 추가(근린생활시설/근생 감지 · 토허제 실거주 2년 필수 · 2003년 이전 또는 최근 5년 이내 준공), 조회된 단서 기반 **개인화 Open Loop 카드** 및 CTA(`등기부 PDF 올리고 위험 등급 무료 확인하기 (1분)`) 적용.
- **P0-3 (`/inspect/new` STEP 1 다이어트 & `?plan=` 향기 유지)**:
  - `src/app/inspect/new/page.tsx`: `?plan=single|pack3` 수신 시 최상단 선택 플랜 배지 바 표시 + `sessionStorage('mtj_preferred_plan')` 저장 및 `/report/[id]?plan=...` 전달, 주소 파라미터 없이 진입 시 빈 주소 입력창 자동 포커스 + `샘플 주소로 먼저 채우기` 미니 버튼 분리, 중복 `MultiOwnerStoryCard` 제거, 건축물대장 경고 배너는 실제 표제부 미조회 시에만 조건부 노출.
  - `src/components/LocalPdfMaskUploader.tsx`: STEP 1을 3개 핵심 블록(업로드/시각화 · 2열 이탈 구제 바[카톡 복사 / 30초 샘플 체험] · 기본 접힘 인터넷등기소 아코디언)으로 다이어트.
  - `src/components/PaywallGateCard.tsx`: URL `?plan=` 및 `sessionStorage` 선택 플랜 자동 복원 + 배지 문구(`2채 이상 비교 시 1,000원 차이 · 건당 19,667원`) 통일.
- **P1-1 (`/zones` 즉시 조회 바 & 메인 배지/CTA 교정)**:
  - `src/app/zones/page.tsx`: `총 12개 구역` 삭제 → `서울 25개구 무료 조회 지원 · 핵심 정비구역 고시문 우선 검수 (매주 목요일 확대)`, 헤더 직하단 `<AddressSearchForm hideSamples />` 배치.
  - `src/app/page.tsx`, `src/lib/payment/adapter.ts`: `가장 많이 선택` 전면 삭제 → `2채 이상 비교 시 1,000원 차이 · 건당 19,667원`, 단건/3건 요금제 CTA에 상황 라벨링 카피 및 `/inspect/new?plan=single`, `/inspect/new?plan=pack3` 파라미터 연결.
- **P1-2 (메인 위젯 직결 바 & FAQ 1~5번 전수 검수/접근성 보강)**:
  - `src/components/xray/XrayReportMockCard.tsx`: 하단 직결 푸터 바(`내 매물도 이렇게 1분 만에 판독하기 ↑`) 추가(좌측 주소창 포커스 + 파란 테두리 ring 하이라이트).
  - `src/components/home/LandingInteractiveSections.tsx`: Section 4 `중개사 카톡 3톤` 탭 하단 `내 매물 주소로 맞춤 카톡·특약 패키지 만들기 →` 직결 링크 추가, `LandingFaqSection` 1~5번 문항 모두 `aria-expanded`·`aria-controls`·`role="region"` 및 상시 DOM 패널 렌더링으로 보강하여 2~4번 답변 본문 및 법적 가드레일 100% 검증 완료.

#### 2) 진행사항
- **완료**:
  - 전역 QA 문자열 감사(`14대`, 합계 `14건`, `PASS`, `12곳`, `총 12개 구역`, `가장 많이 선택`, `법률 자문`, `100% 보장`): 렌더링 UI 기준 **0건 (PASS)**
  - `npm run typecheck`: TypeScript `strict` 에러 **0건**
  - `npm run test`: **9개 파일 / 47개 테스트 100% PASS** (구버전 14건→17대 정규화 및 공개 메타 검증 포함)
  - `npm run build`: Next.js 15 프로덕션 빌드 및 31개 정적/ISR 페이지 통과
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 실제 개시 전 래피드 입금 계좌·판매자 정보 등록

#### 3) 결정 사유 (Why)
- `/compare`에서 무료 1차 조회로 이미 알 수 있는 권리산정기준일·토허제·위반 표기까지 잠그면 사용자가 비교표 효용을 체감하기 전에 이탈하므로, 공개 공부 5개 행은 즉시 노출하고 유료 핵심 가치(구체적 법령 조문·추정 추가분담금·맞춤 방어 키트)만 잠그는 Give Free, Lock Deep 경계로 전환했다.
- 메인 FAQ 2~4번이 닫힌 상태에서 언마운트되어 외부 실사·스크린리더에서 텍스트 검증이 누락됐던 문제를 `aria-expanded`/`aria-controls` + `hidden` 패널 구조로 해결했다.

#### 4) 주의사항 (Gotchas)
- `paywallDto.ts`의 `LockedReportDTO.meta`에는 오직 무료 1차 조회 공개 공부 정보(`rightsCutoffDate`, `isToheoje`, `toheojeScope`, `hasViolationFlag`)만 포함해야 하며, 등기부에서 추출된 착공일·취득일·상세 판정문·방어 특약은 서버 페이월 강제 원칙에 따라 절대 포함하지 말 것.

---

### [2026-12-21 | REMOTE] 13번 CRO 고전환 랜딩 UI/UX 전면 개편(7섹션 직선 퍼널 · 모바일 스티키 바) & 4대 퍼널 전환 접점 구현

#### 1) 변경사항
- **문서 보관 (`docs/13_CRO_LANDING_UI_UX_SPEC.md`)**: 자청·이상한마케팅 선별 전환 이론 기반 고전환 랜딩 UI/UX 및 실전 카피 명세서 GitHub 동기화.
- **Section 1 히어로 · X-ray 미리보기 · 조회창 개편**:
  - `src/components/home/HeroSplitSection.tsx`: 3초 후킹 H1(`중개사의 "입주권 무조건 나와요", 가계약금 쏘기 전 1분만 검증하세요`), `17대 함정` 서브카피, 녹색 펄스 동기화 배지, 모바일(375×812) 첫 화면 압축 레이아웃 및 `#hero-lookup-section` 앵커 부여.
  - `src/components/xray/XrayReportMockCard.tsx`: 잔존 `PASS 12` 삭제 → **`RED 1` · `ORANGE 1` · `1단계 미검출 15`** 교정, 최상단 한 줄 적발 배너(`등기부는 깨끗했지만 2004년 지분 쪼개기(R02)로 현금청산 고위험 포착`) 추가.
  - `src/components/AddressSearchForm.tsx`: 단일 포커스 플레이스홀더, Primary CTA(`내 매물 구역 · 권리산정기준일 무료 조회하기`), CTA 직하단 Zero-PII 1줄 안심 마이크로카피, 원클릭 실조회 예시 칩 2종(`신길동 116-1`, `사당동 1044-1`) 반영.
- **Section 2~7 직선 설득 퍼널 & 인터랙티브 컴포넌트 (`src/app/page.tsx`, `src/components/home/LandingInteractiveSections.tsx`)**:
  - **Section 2**: 중앙 정렬 H2 + 좌측 4px 네이비 보더 **역설적 신뢰 고백 콜아웃 박스** + 화살표 2단 연결 카드 + 하단 초보자 5초 이해 아코디언(`MultiOwnerStoryCard`).
  - **Section 3**: **Before/After 2분할 적발 카드 3선**(상단 회색 '현장에서 듣는 말' / 하단 레드·오렌지 '1분 X-ray 적발 결과') + 3자 비교 매트릭스(`ContrastTableSection`).
  - **Section 4**: **4대 방어 무기 인터랙티브 데모 + 17대 룰셋 통합(`WeaponDemoAndRulesSection`)** — 특히 Tab 2에서 `[순한맛]` / `[표준]` / `[단호한맛]` 토글 클릭 시 카카오톡 말풍선 스타일 데모 문구가 실시간 전환.
  - **Section 5**: 가격 비교 앵커 스트립(`29,000원 = 매수가의 0.007%`) + 주력 `PACK3_59K` 시나리오 콜아웃 박스 강조 2단 요금제 + **3중 리스크 리버설 바**.
  - **Section 6**: 구역 디렉토리 리프레이밍(`12곳` 숫자 노출 완전 삭제 → `서울 25개구 전수 조회 지원 · 주요 핵심 정비구역 고시문 집중 검수 완료`) + **5대 핵심 의심 격파 FAQ 아코디언(`LandingFaqSection`)**.
  - **Section 7**: 다크 네이비 마감 CTA 배너 + `IntersectionObserver` 기반 **모바일 전용 하단 스티키 CTA 바(`FinalCtaAndStickyBar`)** (클릭 시 `#seoul-address` Smooth Scroll + 자동 Focus).
- **핵심 전환 퍼널 UX 4대 접점 & 전역 정합성 통일**:
  - `src/components/FreeLookupResultCard.tsx`: 하단 **Open Loop `2단계 정밀 X-ray 대기 중`** 카드 및 CTA(`등기부 PDF 올리고 17대 정밀 X-ray 시작하기`) 적용.
  - `src/components/LocalPdfMaskUploader.tsx`: 업로드 처리 중 최소 1초간 **Zero-PII 검은 블록 실시간 마스킹 시각화 피드백** + 드롭존 하단 **`등기부 PDF가 아직 없으신가요? 중개사에게 요청하는 카톡 문구 1초 복사`** 이탈 구제 버튼 추가.
  - `src/components/PaywallGateCard.tsx`, `src/app/report/[id]/page.tsx`: `redCount >= 1` 검출 시 결제 게이트 최상단에 **동적 3건 패스(59,000원) 업셀 배너** 자동 노출.
  - `src/components/RuleResultAccordion.tsx`, `src/lib/payment/adapter.ts`, `src/app/zones/[slug]/page.tsx`: 잔존 `14대`·`PASS`·`법률 자문` 문자열 전수 정리 (전역 UI 노출 0건 달성).

#### 2) 진행사항
- **완료**:
  - 전역 UI QA 문자열 감사(`14대`, `PASS`, `12곳`, `법률 자문`, `100% 보장`): 렌더링 UI 기준 **0건 (PASS)**
  - `npm run typecheck`: TypeScript `strict` 에러 **0건**
  - `npm run test`: **9개 파일 / 47개 테스트 100% PASS**
  - `npm run build`: Next.js 15 프로덕션 빌드 및 31개 정적/ISR 페이지 생성 통과
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 실제 개시 전 래피드 입금 계좌·판매자 정보 등록

#### 3) 결정 사유 (Why)
- Stage 1 무명 초기 단계에서 가짜 마감 타이머·가짜 후기 같은 다크 패턴을 배제하고, **역설적 신뢰 고백("전산만으로 100% 확정 못 합니다")**, **시스템 권위(목요일 서울시보·23대 경계값 테스트)**, **체험형 카톡 3톤 데모**로 전환 신뢰를 극대화했다.
- 단위 경제학상 `PACK3_59K` 순이익(+24,330원)이 `SINGLE_29K`(+2,010원) 대비 12배이므로, Section 5 내부 시나리오 콜아웃과 티저 페이월 `RED >= 1` 동적 업셀 배너로 자연스러운 3건 패스 선택을 유도했다.

#### 4) 주의사항 (Gotchas)
- 모바일 스티키 CTA 바와 Section 7 마감 CTA는 `#hero-lookup-section`과 `#seoul-address` DOM ID에 의존하므로, 추후 `HeroSplitSection`이나 `AddressSearchForm` 수정 시 두 ID를 반드시 유지할 것.

---

### [2026-12-21 | REMOTE] v2.1 제품 재설계 — 인적 리스크 '듀얼 실드(Dual-Shield)' & 초보자 UX 풀스택 구현 및 Supabase `0003`·`0004` 원격 적용 완료

#### 1) 변경사항
- **문서 및 DB 마이그레이션 추가·원격 적용**:
  - `docs/12_HUMAN_RISK_DUAL_SHIELD_UX_SPEC.md`: CEO v2.1 인적 리스크 듀얼 실드 & 초보자 UX 명세서 저장
  - `supabase/migrations/0004_v2_1_dual_shield.sql`: `audit_reports.overall_grade` CHECK 제약조건에 `'PROPERTY_CLEAR'` 추가 및 `human_defense_checklist JSONB` 컬럼 추가 DDL 작성 *(기존 `0003_v2_rules_patch.sql`과 충돌을 피하기 위해 `0004` 순번 채택)*
  - **원격 Supabase(`swcurvexznsnvtcstdgd`) 직접 적용 완료**: 원격 VM에 연동된 `SUPABASE_ACCESS_TOKEN`으로 Management API(`database/query`)를 호출해 `0003_v2_rules_patch.sql`과 `0004_v2_1_dual_shield.sql`을 모두 실행하고 신규 컬럼 7개 및 CHECK 제약조건 2개 반영 검증 완료
- **룰 엔진 `v2.1.0` & 상태 모델 전환 (`src/lib/rules/`, `src/lib/reports/`, `src/lib/store/`)**:
  - `types.ts`, `constants.ts`, `engine.ts`: 최상위 안전 등급 `'PASS'`를 영구 폐기하고 `OverallGrade = 'RED' | 'ORANGE' | 'YELLOW' | 'PROPERTY_CLEAR'` 도입, `RULE_ENGINE_VERSION = 'v2.1.0'`, `HumanDefenseChecklist` 타입 정의
  - `engine.test.ts`: T01~T22 전체 v2.1.0 호환 갱신 + **T23(결격 신호 0건 시 `PROPERTY_CLEAR` 반환)** 신규 추가
  - `paywallDto.ts`, `paywallDto.test.ts`: 과거 DB 레코드의 `'PASS'`를 `'PROPERTY_CLEAR'`로 자동 정규화(`normalizeOverallGrade`), 잠금 해제 시에만 `humanDefenseChecklist` 및 자치구·법정동 메타(`guName`, `dongName`) 반환
  - `reportStore.ts`: `updateAuditReportChecklist()` 추가 및 하위 호환 폴백 유지
  - `src/app/api/reports/[id]/checklist/route.ts`: `PATCH /api/reports/[id]/checklist` 구현 (Zod 검증 + 잠금 리포트 차단 + `guest_session_hash` 소유권 검증 + 0~4 완료율 반환)
- **신규 v2.1 UX 컴포넌트 4종 (`src/components/`)**:
  - `MultiOwnerStoryCard.tsx`: 5초 이해 '집주인 김 씨' 1컷 스토리 카드 (부동산 초보자용 다물권자 함정 설명)
  - `DualShieldHeader.tsx`: 50:50 듀얼 실드 헤더(1단계 집 X-ray + 2단계 집주인 방어 0/4~4/4 진행률 게이지 + 계약 당일 4단계 클릭형 체크모드 + `RED` 검출 시 2단계 잠금·보류 예외 UI)
  - `KakaoRequestGenerator.tsx`: 중개사 발송용 3톤(🟢 순한맛 / 🟡 표준 / 🔴 단호한맛) 재산세 서류 요청 카톡 자동 치환 생성기 (`{주소}`, `{호수}`, `{자치구}`, `{구역명}`)
  - `LieDetectorGuide.tsx`: 상대방 거부 반응 4대 단골 멘트 클릭형 '거짓말 탐지기' 판독기 + 즉시 대처 멘트 복사
- **전 퍼널 UI 통합 (쉬운 말 번역표 & 2단계 가치 스태킹)**:
  - `src/app/report/[id]/page.tsx`: 잠금 해제 화면 상단에 `DualShieldHeader`, `MultiOwnerStoryCard`, `KakaoRequestGenerator`, `LieDetectorGuide` 통합, 잠금 화면 및 해제 화면 전체에서 단일 `PASS` 배지 완전 제거
  - `src/components/DefenseKitCard.tsx`: 쉬운 말 탭 라벨(`계약서 안전 특약`, `구청·조합 30초 대본`, `집주인 확인서(122조)`), 섹션 앵커 및 `A4 PDF 인쇄` 버튼 추가
  - `src/components/PaywallGateCard.tsx`: v2.1 헤드라인 및 **2단계 가치 스태킹 박스**(1단계 집 17대 X-ray + 2단계 집주인 현장 무기 4종) 적용 (기존 100% 선명 결제 CTA 및 미체크 shake 경고 보존)
  - `src/app/inspect/new/page.tsx`, `src/components/BlindSpotQuestions.tsx`: `MultiOwnerStoryCard` 배치 및 Q1·헤더에 쉬운 말 번역표 적용
  - `src/app/page.tsx`, `src/components/home/LandingInteractiveSections.tsx`, `src/app/compare/page.tsx`: 4문장 초보자 공식 설명(전문 용어 0%) + 2단계 안전 프로토콜 OS 섹션 추가, 비교표 `PROPERTY_CLEAR`(`1단계 통과 (집주인 확인 필수)`) 적용

#### 2) 진행사항
- **완료**:
  - `npm run typecheck`: TypeScript `strict` 에러 **0건**
  - `npm run test`: **9개 테스트 파일 / 47개 테스트 100% PASS** (T01~T23 포함)
  - `npm run build`: Next.js 15 프로덕션 빌드 및 신규 API(`/api/reports/[id]/checklist`) 포함 전 라우트 통과
  - 원격 Supabase DB(`swcurvexznsnvtcstdgd`)에 `0003_v2_rules_patch.sql` + `0004_v2_1_dual_shield.sql` 직접 실행 및 컬럼·제약조건 반영 검증 완료
  - 법적 금칙어·비밀키 누출 검사: **0건**
- **남은 항목 (운영자 직접 확인 사항만 남음)**:
  - 유료 결제 실제 개시 전 래피드 입금 계좌·판매자 정보 등록

#### 3) 결정 사유 (Why)
- 명세서에는 `0003_v2_1_dual_shield.sql`로 기재되어 있었으나 로컬 에이전트가 이미 `0003_v2_rules_patch.sql`을 생성했으므로 마이그레이션 순번 충돌 방지를 위해 `0004_v2_1_dual_shield.sql`로 명명했다.
- `overallGrade`만 `'PROPERTY_CLEAR'`로 전환하고 개별 17대 룰의 내부 `Severity`는 `'PASS'`를 유지하되 UI 표기는 `'미검출'`로 통일해 기존 룰 엔진 로직과 23개 경계값 테스트의 결정론적 안정성을 100% 보존했다.

#### 4) 주의사항 (Gotchas)
- **원격 VM 환경에는 `SUPABASE_ACCESS_TOKEN`과 `VERCEL_TOKEN`이 이미 환경변수로 연동되어 있으므로**, 추후 DB 마이그레이션(`0005+`)이 필요할 때 사용자에게 SQL Editor 실행을 요청하지 말고 원격 에이전트가 Supabase Management API(`https://api.supabase.com/v1/projects/swcurvexznsnvtcstdgd/database/query`)로 직접 실행하고 `information_schema`로 검증할 것!
- `DualShieldHeader`에서 `overallGrade === 'RED'`일 때 우측 2단계 박스를 잠금 처리하고 가계약 즉시 보류를 안내하는 예외 UI는 과신 방지용 핵심 가드레일이므로 해제하지 말 것.

---

### [2026-12-20 | LOCAL] 법률 레드팀 감사 반영 — 룰 엔진 `v2.0.0` (R01~R17 · T01~T22), Vision 파서, Stage 3 방어키트, 풀스택 UI 업그레이드

#### 1) 변경사항
- **문서 및 DB 마이그레이션 추가**:
  - `docs/11_LEGAL_REDTEAM_AUDIT_AND_V2_RULES_PATCH.md`: 법률 레드팀 감사 및 v2.0 룰 엔진 패치 명세서 저장
  - `supabase/migrations/0003_v2_rules_patch.sql`: `seoul_zones`의 `project_law` 제약조건에 `PROMOTION_DISTRICT` 추가 및 v2.0 판정용 6개 컬럼(`is_retention_zone`, `is_pre_20100716_ordinance_zone`, `project_app_before_20180124`, `is_delayed_over_3yr_after_start`, `has_cutoff_litigation`, `cutoff_trigger_type`) 추가 DDL 생성 *(기존 `0002_pricing_v1_1.sql`과 충돌을 피하기 위해 `0003` 순번 채택)*
- **룰 엔진 `v2.0.0` 및 단위 테스트 22종 (`src/lib/rules/`)**:
  - `constants.ts`: `RULE_ENGINE_VERSION = 'v2.0.0'`, `MIN_LAND_ONLY_ABSOLUTE_M2 = 30`, `PROMOTION_RENTAL_MIN_AREA_M2 = 40`, `DOCHOK_ACT` URL 및 부칙 기준일 상수 추가
  - `types.ts`: `ProjectLaw`에 `PROMOTION_DISTRICT` 추가, `RuleId`에 `R15~R17` 추가, 결과 유형 3분화용 `OutcomeType`(`CASH_LIQUIDATION`, `MERGED_ALLOCATION`, `PARTIAL_LIQUIDATION`, `CASH_OR_MERGED`, `PROJECT_RISK`, `CHECK_REQUIRED`, `NONE`) 및 `PriorOwnerApplicationStatus`, `ShareTransferEvent`, v2.0 `RuleInput` 필드 추가
  - `engine.ts`:
    - `R01`: 허가·착공·사용승인·소유권보존등기 **4시점 전수 대조** (상도15구역 유형 기준일 전 착공·후 사용승인/보존등기 RED 차단)
    - `R05`: `2018.01.24` 이전 사업시행인가 신청(`projectAppBefore20180124`)·착공 후 3년 지연(`isDelayedOver3YrAfterStart`) 예외 `ORANGE` 분기 + 모아타운 신탁사 지정고시 반영
    - `R06`: 2023 대법원 판례 기준(조합설립인가·사업시행자 지정일 이후, 세대 분리 배우자·미혼 19세 미만 자녀 + 결합개발 인접 구역 포함, `MERGED_ALLOCATION`)
    - `R09`: 30㎡ 미만 절대 `RED`, 30~90㎡는 `isPre20100716OrdinanceZone && 2003.12.30 이전 단일필지 && 지목 !== '도'`일 때만 `ORANGE`(전 소유자 포함 무주택 검증), 그 외 전부 `RED`
    - `R10`: 2025.8 대법원·2026 국토부 공유지분 지분별 양도제한 반영 (양도제한 단계에서 부부 공동명의 포함 2인 이상 공유 시 `ORANGE` · `PARTIAL_LIQUIDATION`)
    - `R15` 신규: 토지·건축물 소유자 분리 취득 (`landBuildingOwnerMismatch === true` → `RED` · `MERGED_ALLOCATION`)
    - `R16` 신규: 재정비촉진지구 존치구역 2008.07.30 신축 합산 (`RED`(전용 < 40㎡) / `ORANGE` · `MERGED_ALLOCATION`)
    - `R17` 신규: 사업시행인가 이상 전 소유자 분양신청 미확인(`ORANGE` · `CASH_LIQUIDATION`), 민간도심복합 운영기준 미확정(`ORANGE`), 미등재 점선구역·노후도 훼손(`YELLOW`)
  - `engine.test.ts`: 기존 `T01~T15` 보존 + 신규 경계값 테스트 `T16~T22` 추가 (총 22종)
- **Vision 파서 & Stage 3 방어키트 (`src/lib/parsers/`, `src/lib/ai/`)**:
  - `registryVision.ts`, `sanityCheck.test.ts`: `preservationRegDate`, `landBuildingOwnerMismatch`, `shareTransferEvents` 추출 스키마·시스템 프롬프트·샘플 생성기 확장
  - `defenseKit.ts`: `classifyOutcomeRisks()` 3분화 집계 함수 추가, `R10`/`R15`/`R17` 맞춤형 방어 특약 보강, **도정법 제122조 근거 체크박스형 매도인 확인서**(매도인·공인중개사 날인란 포함) 업그레이드
- **풀스택 DB·API·UI·CI 연동**:
  - `lookupService.ts`, `src/app/api/inspect/route.ts`: `seoul_zones` v2.0 6개 컬럼 하위 호환 매핑 및 `priorOwnerAppliedForUnit` 입력 연동
  - `BlindSpotQuestions.tsx`, `src/app/inspect/new/page.tsx`: `PROJECT_APPROVED` 이상 단계에서 조건부 **Q5(전 소유자 조합원 분양신청 완료 확인)** 노출
  - `RuleResultAccordion.tsx`, `src/app/report/[id]/page.tsx`, `TimelineXrayChart.tsx`: **결과 유형 3분화 배지**(리포트 상단 3칸 스트립 + 각 룰 카드 배지) 및 4시점 타임라인 반영
  - `paywallDto.ts`, `paywallDto.test.ts`, `zones.ts`, `admin/sync`, `FreeLookupResultCard.tsx`, `PaywallGateCard.tsx`, `LocalPdfMaskUploader.tsx`, `LandingInteractiveSections.tsx`, `layout.tsx`, `page.tsx`: `PROMOTION_DISTRICT` 지원 및 `14대`→`17대`/`22대 경계값` 일관화
  - `.github/workflows/ci.yml`: `main` 푸시 시 `npm run typecheck && npm run test` 자동 검증 CI 워크플로우 추가
- **추가된 환경변수 / 배포 URL 변경**: 없음 (`https://jegaebaltester.vercel.app`)

#### 2) 진행사항
- **완료**:
  - v2.0.0 풀스택 코드 구현, 법적 금칙어 스캔 0건 확인, GitHub Actions CI 워크플로우 추가
- **진행 중 / 남은 항목**:
  - 원격 Supabase(`swcurvexznsnvtcstdgd`)에 `0003_v2_rules_patch.sql` 실행 (로컬 브라우저의 Supabase 로그인 세션 만료로 사용자 로그인 후 즉시 실행 예정)
  - GitHub Actions CI(`tsc --noEmit` + `vitest run` T01~T22) 및 Vercel 프로덕션 빌드 통과 확인

#### 3) 결정 사유 (Why)
- 명세서에는 마이그레이션 파일명이 `0002_v2_rules_patch.sql`로 표기되어 있었으나 기존 저장소에 `0002_pricing_v1_1.sql`이 이미 존재하므로 순번 충돌을 막기 위해 `0003_v2_rules_patch.sql`로 생성했다.
- `lookupService.ts`가 `seoul_zones` 조회 시 `select('*')` 후 `Boolean(row.xxx)`로 방어 매핑하므로, 원격 DB에 `0003` 마이그레이션을 적용하기 전에 코드를 배포해도 런타임 오류가 전혀 발생하지 않는 무중단 호환 구조를 유지했다.
- 로컬 PC에 Node.js 런타임이 설치되어 있지 않아 `.github/workflows/ci.yml`을 추가해 푸시 즉시 클라우드에서 `npm run typecheck && npm run test`(T01~T22 포함 전체 스위트)를 자동 검증하도록 구축했다.

#### 4) 주의사항 (Gotchas)
- `0003_v2_rules_patch.sql`이 원격 Supabase DB에 적용되기 전에는 `seoul_zones`의 신규 6개 불리언 컬럼이 기본값 `false`로 평가된다. 원격 적용 완료 직후 `seoul_zones` 중 2018.01.24 이전 신청 구역·존치관리구역·소송 구역에 해당 플래그를 설정할 수 있다.
- 래피드 판매페이지 3종 본문은 현재 "14대" 표기로 동기화되어 있으므로, 추후 필요 시 래피드 상품 카피도 "17대(v2.0)"로 추가 업데이트 가능.

---

### [2026-12-20 | LOCAL] 3단계 전면 UI/UX 리디자인 완수 — X-ray 시각화 컴포넌트, 2컬럼 스플릿 히어로·페이월 개조 및 1280px/390px 실브라우저 QA ALL PASS

#### 1) 변경사항
- **커밋 `6f5e664` + QA 폴리싱 (18개 파일)**:
  - **1단계 (디자인 시스템·시각화·버그·푸터)**:
    - `src/app/globals.css`: 전역 `word-break: keep-all; overflow-wrap: break-word;`, `.font-mono-num` (`tabular-nums`), 디자인 토큰(`#F4F6F9`, `#0B1220`, `#1D4ED8`, `#059669`, `#DC2626`, `#EA580C`), 미체크 결제 클릭용 `.animate-shake` 추가.
    - 순수 React+Tailwind+SVG 3대 시각화 증거 컴포넌트 신규 제작: `src/components/xray/XrayTimelinePreview.tsx`, `src/components/xray/RegistryStrikethroughMock.tsx`, `src/components/xray/LocalMaskingVisual.tsx`.
    - `src/app/compare/page.tsx`: 노출되던 내부 코드 `(PACK3_59K)` 제거.
    - `src/components/FooterLegalLinks.tsx` & `src/app/layout.tsx`: 헤더 56px(`max-w-6xl`) 정렬 통일 및 푸터 4대 필수 법적 모달(`이용약관`, `개인정보처리방침`, `사업자 정보`, `고객 문의`) 추가.
  - **2단계 (메인 랜딩 `/` + 무료 1차 조회 결과)**:
    - `src/components/xray/XrayReportMockCard.tsx`, `src/components/home/HeroSplitSection.tsx`, `src/components/home/LandingInteractiveSections.tsx`, `src/app/page.tsx`, `src/components/AddressSearchForm.tsx`:
      - 데스크톱 2컬럼 스플릿 히어로 + 우측 다크 인스펙션 `XrayReportMockCard`(3개 인터랙티브 탭) 배치.
      - 장문 배너 및 14개 전체 펼침 텍스트 벽 해체 → 실제 적발 패턴 X-ray 3선, 3자 대립 비교(모바일 2열 탭 카드 전환), 대표 4대 함정 + `14대 전체 보기` 아코디언, 4가지 실전 무기 프리뷰, 투명 요금제(`29,000원`/`59,000원` + 오파싱 100% 환불) + 검수 구역(`/zones`) 바로가기 재편.
    - `src/components/FreeLookupResultCard.tsx`: **P1 치명 버그 수정** — 표제부 미조회(`UNAVAILABLE` 또는 사용승인일 누락) 시 `위반표기 없음` 문구 완전 제거 후 `표제부 미확인 (등기부·건축물대장 교차 필요)` 중립 경고 표기 + 앰버/레드 전환 경고 박스 및 고대비 에메랄드 풀와이드 CTA로 위계 분리.
  - **3단계 (정밀 검사 `/inspect/new` + 페이월 잠금 `/report/[id]`)**:
    - `src/components/LocalPdfMaskUploader.tsx` & `src/app/inspect/new/page.tsx`: 좌측(모바일 상단) `LocalMaskingVisual` 배치, 인터넷등기소 30초 가이드 3단계 넘버링 카드화, 모바일 하단 고정 Sticky Bottom CTA 바 추가.
    - `src/lib/reports/paywallDto.ts`: 서버 페이월 강제 원칙(상세 `ruleResults`·`defenseKit`·`normalizedInput` 0바이트 누출)을 100% 유지하면서 잠금 DTO에 핵심 1건 제목·등급·법령명만 담는 `teaserHighlight` 안전 필드 추가.
    - `src/app/report/[id]/page.tsx` & `src/components/PaywallGateCard.tsx`: 데스크톱 60:40 2컬럼(`sticky` 결제 박스), 실제 1건 맛보기 + `backdrop-blur-md` 서식 티저(가짜 회색 박스 제거), 라디오 선택형 2단 가격 카드, 항상 100% 선명한 활성 결제 CTA(`disabled:opacity-45` 완전 폐기), 면책 미체크 클릭 시 `animate-shake` + 빨간 테두리 + `"결제 전 위 면책 항목에 동의해 주세요"` 인라인 안내, 리스크 리버설 3종 중립 톤 3행 리스트, 모바일 Sticky 결제 바 구현.
- **프로덕션 배포 URL**: `https://jegaebaltester.vercel.app` (`6f5e664`, `Ready`, 40s + QA 폴리싱 추가 푸시).

#### 2) 진행사항 (최종 검수 체크리스트 5/5 + 보안·금지어 ALL PASS)
- 법적 절대 금지어 전수 감사: **0건 (PASS)**
- 서버 사이드 페이월 누출 검증 (`/api/reports/3a46c557-b3c1-4617-9ee9-9ced3f9b5283`): `isUnlocked=false`, `teaserHighlight=R06·ORANGE`, `ruleResults`·`defenseKit`·`제1특약` 누출 **0건 (PASS)**
- 데스크톱(`1280×900`) & 모바일(`390×844`) 실브라우저 QA 5개 항목 **ALL PASS** (전 페이지 가로 오버플로우 0건):
  1. 메인 첫 화면 2컬럼 스플릿 히어로·`XrayReportMockCard` 3탭·모바일 2열 비교 탭·14대 아코디언·요금제·푸터 4대 모달 동작 확인
  2. `신길동 113-5` 무료 조회 시 `위반표기 없음` 미노출 및 `표제부 미확인 / 등기부·건축물대장 교차 필요` + 전환 브릿지 확인
  3. `/inspect/new` `LocalMaskingVisual`·3단계 발급 카드·모바일 Sticky CTA 확인
  4. `/report/[id]` 2컬럼 페이월·실제 1건 맛보기·`backdrop-blur-md` 티저·100% 활성 파란 결제 버튼·미체크 클릭 시 `animate-shake` 및 `"결제 전 위 면책 항목에 동의해 주세요"` 인라인 안내·모바일 Sticky 결제 바 확인
  5. `/compare` `(PACK3_59K)` 제거 및 프로덕션 CSS `word-break: keep-all` 전역 적용 확인

#### 3) 결정 사유 (Why)
- 잠금 페이월 티저는 `docs/00_ANTIGRAVITY_MASTER_GUIDE.md` 4번 원칙(Server-Side Paywall Enforcement)과 `paywallDto.test.ts`를 100% 준수하기 위해 실제 사용자 상세 판정문·방어특약·날짜를 클라이언트에 내려보내지 않고, 오직 검출 1건의 규칙 ID·제목·등급·근거 법령명(`teaserHighlight`)만 안전하게 전달하고 하단 블러 서식은 템플릿 UI로 구현함.

#### 4) 주의사항 (Gotchas)
- `PaywallGateCard.tsx`의 결제 버튼은 전환율 극대화를 위해 의도적으로 `disabled` 속성을 제거하고 클릭 핸들러 내부에서 `!agreed` 시 shake 경고로 차단함. 추후 수정 시 `disabled:opacity-45`로 되돌리지 말 것.

---

### [2026-12-20 | LOCAL] 래피드(Latpeed) 라이브 상품 3종 마케팅 OS 카피 동기화 및 공개 페이지 노출 검증 완료

#### 1) 변경사항
- **외부 서비스(래피드 라이브 상품 3종 편집 및 저장 완료)**: `docs/marketing/LATPEED_SALES_COPY_PATCH.md` 섹션 2 기준으로 로그인된 로컬 브라우저 세션을 통해 3개 상품명·상세 설명 본문(및 누락 스펙)을 전면 업데이트하고 기존 썸네일·상세 인포그래픽 이미지를 모두 보존함.
  1. 입문 단건 (`ppAbJ`, `https://www.latpeed.com/products/ppAbJ`):
     - 상품명: `물딱지검사기 단건 정밀 X-ray 리포트 (서울 재개발 계약 전 14대 점검)`
     - 정가 49,000원 / 판매가 29,000원 / 발송 링크 `https://jegaebaltester.vercel.app` / 필수 질문 일치 확인
     - 본문: 3자 대립 비교(현장 중개사 vs 무료 ChatGPT vs 물딱지검사기), 14대 구성, 3가지 리스크 리버설 보장, Zero-PII·법적 고지 반영
  2. ★ 주력 3건 60일 패스 (`QRaKk`, `https://www.latpeed.com/products/QRaKk`):
     - 상품명: `[추천] 물딱지검사기 임장 후보 3건 60일 패스 (건당 19,667원 · 비교표 포함)`
     - 정가 99,000원 / 판매가 59,000원 / 발송 링크 `https://jegaebaltester.vercel.app/compare` / 필수 질문 일치 확인
     - 본문: 단건 2번 값 +1,000원 앵커, 70% 선택 이유, 전체 혜택, 2중 안심 보장, `/compare` 비교표 안내, 법적 고지 반영
  3. 7일 내 차액 업그레이드 (`YnnAR`, `https://www.latpeed.com/products/YnnAR`):
     - 상품명: `물딱지검사기 3건 패스 7일 내 차액 업그레이드 (+2건 추가 · 비교표 포함)`
     - 판매가 30,000원 / 발송 링크 `https://jegaebaltester.vercel.app/compare` 확인 및 필수 고객 질문을 단건 구매자 전용 문구(`기존 단건 결제 리포트 ID 또는 결제 이메일 (7일 이내 단건 구매자 전용)`)로 보정
     - 본문: 7일 이내 차액 30,000원 전환 안내, 추가 지급·포함 기능, 오파싱 24시간 내 100% 환불 + 무료 재검사 보장, 법적 고지 반영
- **문서 수정**: `docs/WORKLOG_AND_DECISIONS.md`, `docs/HANDOFF_REMOTE_TO_LOCAL.md`
- **추가된 환경변수 / 배포 URL 변경**: 없음 (웹사이트 배포 URL `https://jegaebaltester.vercel.app` 유지)

#### 2) 진행사항
- **완료**:
  - 래피드 라이브 상품 3종(`ppAbJ`, `QRaKk`, `YnnAR`) 편집·저장 완료 (기존 썸네일 및 상세 상단 인포그래픽 이미지 3종 모두 유지 확인)
  - 실제 공개 페이지 3곳 새로고침 접속 후 변경된 상품명·상세 본문(3자 대립 비교, 리스크 리버설 보장, 법적 고지)·기존 이미지 정상 노출 검증 완료
- **남은 항목 (운영자 직접 처리)**:
  - 유료 정산 개시 전 래피드 스페이스 설정(`https://www.latpeed.com/spaces/0/setting`)에서 입금 계좌·판매자 정보 등록 및 월 판매 한도 상향

#### 3) 결정 사유 (Why)
- 원격 에이전트가 웹사이트(`https://jegaebaltester.vercel.app`)에 적용한 마케팅 OS 메시지와 래피드 결제 페이지 간의 카피 단절을 없애 결제 이탈률을 최소화하고, 3개 상품 모두 기존 제작된 Legal-FinTech 인포그래픽 시각 자료를 손실 없이 유지하면서 설득력 있는 텍스트 본문만 동기화하기 위함.
- `YnnAR` 상품의 필수 고객 질문이 기존 단건용 문구로 남아 있어 7일 이내 단건 구매자 식별이 가능하도록 패치 문서 명세대로 함께 보정함.

#### 4) 주의사항 (Gotchas)
- 래피드 상세 설명 에디터는 일반 리치 텍스트 에디터이므로 마크다운 백틱(`` `/compare` ``)은 그대로 두면 원시 기호가 노출될 수 있어 `(/compare)` 형태로 정리해 반영함. 추후 본문 수정 시 상단에 삽입된 인포그래픽 이미지(`detail_infographic`)가 삭제되지 않도록 텍스트 블록만 편집할 것.
- 이번 작업은 래피드 외부 상품 페이지 업데이트 및 문서 동기화이며, 이전에 구축된 3종 상품의 래피드 Webhook 연동 설정은 건드리지 않고 그대로 유지함.

---

### [2026-12-20 | LOCAL] A+B 하이브리드 결제 해제 완성 — 래피드 공식 웹훅 3종 연동, 관리자 1클릭 승인 UI, `DEMO-UNLOCK` 프로덕션 완전 차단

#### 1) 변경사항
- **커밋 `b3af7a5` + `checkout` origin 보강 (9개 파일)**:
  - `src/lib/payment/adapter.ts`, `src/lib/payment/latpeed.ts`, `src/lib/payment/webhookHandler.ts`:
    - 래피드 공식 Webhook 가이드(`https://mavrks.notion.site/webhook-guide`) 100% 준수: `X-Latpeed-Timestamp` + `"."` + `rawBody` 기반 `HMAC-SHA256` 서명 검증(5분 오차 검증 + 레거시 테스트 호환).
    - `NORMAL_PAYMENT` / `PAYMENT_SUCCESS` / `PAYMENT_CANCEL` 중첩 `payment` 객체 및 `payment.customParams` (`orderId`, `reportId`, `planType`)·`payment.forms` UUID 추출 파싱 지원.
    - 결제 완료 시 리포트 즉시 자동 해제 + `@jegaebaltester_alert_bot` 텔레그램 실시간 매출 알림 발송, 취소 시 텔레그램 취소 경보 발송.
  - `src/lib/store/reportStore.ts`: 웹훅 신규 생성 주문에도 고유 `MTJ-XXXX` 리딤코드 자동 부여.
  - `src/app/api/redeem/route.ts` & `src/components/PaywallGateCard.tsx`: `DEMO-UNLOCK` 공짜 해제 경로를 `ALLOW_DEMO_UNLOCK=true` 미설정 시 완전 차단하고 UI 안내 문구에서 `DEMO-UNLOCK` 제거(원격 `f012928` 마케팅 OS 카피는 그대로 보존).
  - `src/app/api/admin/sync/route.ts` & `src/app/admin/sync/page.tsx`: **선택 B(0원 1클릭 수동 승인)**용 `결제 · 1클릭 잠금 해제` 탭 추가 (`APPROVE_ORDER`, `UNLOCK_REPORT`, 3건 패스 열쇠 코드 `MTJ-XXXX` 자동 발급 및 1클릭 복사).
  - `src/app/api/checkout/route.ts`: `origin` 폴백을 `new URL(req.url).origin`으로 보강.
- **외부 연동 (값 비공개, 키 이름만 기록)**:
  - 래피드 상품 3종(`ppAbJ`, `QRaKk`, `YnnAR`) 모두 Webhook URL(`https://jegaebaltester.vercel.app/api/webhooks/latpeed?latpeed_webhook_param=orderId&latpeed_webhook_param=reportId&latpeed_webhook_param=planType`) + 시크릿 활성화 연동 완료 (`연동 중`).
  - Vercel 환경변수 `LATPEED_WEBHOOK_SECRET` 추가 (총 19종).
- **프로덕션 배포 URL**: `https://jegaebaltester.vercel.app` (`b3af7a5`, `Ready`, 38s).

#### 2) 진행사항 (프로덕션 실전 검증 6/6 ALL PASS)
1. `DEMO-UNLOCK` 프로덕션 입력 차단 확인 (**HTTP 400 PASS**)
2. 무서명 위조 웹훅 차단 확인 (**HTTP 401 PASS**)
3. 래피드 공식 포맷 + `X-Latpeed-Timestamp` + `X-Latpeed-Signature` 서명 웹훅 전송 → 1초 내 `isUnlocked: true` 자동 해제 + 텔레그램 실시간 매출 알림 발송 확인 (**HTTP 200 PASS**)
4. `/admin/sync` 관리자 1클릭 수동 승인(`UNLOCK_REPORT` 앞 8자리 ID 입력, `PACK3_59K`) → 즉시 해제 + `MTJ-XXXX` 열쇠 코드 발급 확인 (**PASS**)
5. 발급된 `MTJ-XXXX` 열쇠 코드로 추가 잠긴 리포트 실제 해제 및 잔여 크레딧 차감(`2 → 1`) 확인 (**PASS**)

#### 3) 결정 사유 (Why)
- 사용자 의사결정("12/27 Pro 무료 체험 기간에는 완전 자동문(A), 종료 후에는 0원 수동 1클릭 승인(B), 매출 반응 확인 후 유료 전환")을 코드 변경 0줄로 매끄럽게 전환할 수 있도록 A+B 하이브리드 구조를 한 번에 구축.

#### 4) 주의사항 (Gotchas)
- 프로덕션에서 `DEMO-UNLOCK`은 영구 차단됨. 테스트가 필요하면 `/admin/sync`에서 직접 1클릭 해제하거나 `MTJ-XXXX` 리딤코드를 발급해 사용.
- 래피드 Pro 무료 체험은 `2026-12-27` 종료 예정이며, 종료 후 Free 플랜 전환 시 웹훅이 멈춰도 `/admin/sync`의 `결제 · 1클릭 잠금 해제` 탭으로 무중단 운영 가능.

---

### [2026-12-20 | REMOTE] 마케팅 OS 12종 GitHub 동기화, 웹사이트 UI 전면 업그레이드, 서울 정비구역 pSEO 구축 및 래피드 카피 패치 작성

#### 1) 변경사항
- **마케팅 전략 문서 6종 추가 (`docs/marketing/`)**:
  - `00_MARKETING_OS_MASTER_GUIDE.md` ~ `05_90DAY_EXECUTION_ROADMAP_AND_KPI.md` (`multtakji-marketing-bundle.zip` 기준, 기존 `agents/` 6종과 합쳐 총 12종 완비)
  - `LATPEED_SALES_COPY_PATCH.md`: 래피드 라이브 상품 3종(`ppAbJ`, `QRaKk`, `YnnAR`) 마케팅 OS 카피 업그레이드 패치 + 로컬 에이전트 1클릭 적용 킥오프 프롬프트
- **웹사이트 UI 전면 업그레이드 (브랜드 전략 · 마스터 카피라이팅 키트 · Agent 01 반영)**:
  - `src/app/layout.tsx`: `metadataBase`, OG 메타데이터, `물딱지검사기 서울정비사업 리서치팀` 브랜딩, 상단 헤더 `/zones`(`구역 기준일`) 메뉴 추가
  - `src/app/page.tsx`: 실시간 목요일 서울시보 동기화 배지, A-1 히어로 카피, **3자 대립 비교표**(중개사 vs 무료 ChatGPT vs 물딱지검사기), **비식별 실제 적발 아카이브 3건**, 서울 핵심 구역 pSEO 퀵링크, **브랜드 오리진 스토리** 전면 적용
  - `src/components/AddressSearchForm.tsx`: 마스터 카피 적용 및 pSEO 프리필(`initialAddress`, `initialUnitName`, `hideSamples`) 지원
  - `src/components/FreeLookupResultCard.tsx`: 전환 브릿지 카피 강화 + PLG `카톡·가족 공유` 버튼(Web Share API / 클립보드 요약 복사) 추가
  - `src/components/LocalPdfMaskUploader.tsx`, `src/components/BlindSpotQuestions.tsx`: Step 2 Zero-PII 배지·마스킹 완료 토스트·사각지대 안내 문구 통일
  - `src/components/PaywallGateCard.tsx`: Step 3~4 결제 카드 카피(3건 패스 59,000원 추천 + 단건 29,000원 41% 오픈 특가 + 리스크 리버설 3종) 업그레이드 (로컬의 `window.location.reload()` 리딤 패치 그대로 유지)
  - `src/app/report/[id]/page.tsx`: `robots: { index: false, follow: false }` 명시 + 등급별(RED/ORANGE/PASS) 동적 헤드라인 적용
  - `src/lib/ai/defenseKit.ts`: 매도인 확인서 텍스트 하단 PLG 워터마크(`물딱지검사기 서울정비사업 리서치팀`) 삽입
- **프로그래매틱 SEO (Agent 02) 구축**:
  - `src/lib/seo/zones.ts`: `VERIFIED` 구역 전용 로더(`AI_DRAFT` 엄격 차단), 결정론적 ASCII 슬러그 매퍼, `null` 기준일 정직 표기(`미지정(향후 자치구 추천일 소급 주의)`), 사업방식별 동적 TOP 3 리스크·4문항 FAQ·`WebPage`/`FAQPage` JSON-LD 빌더, 동일 자치구 인근 5곳 내부 링크 생성기
  - `src/app/zones/page.tsx`: 서울 검수 구역 자치구별 디렉토리 페이지 (`/zones`, ISR `revalidate = 3600`)
  - `src/app/zones/[slug]/page.tsx`: 구역별 pSEO 상세 페이지 6대 필수 블록 + 프리필 무료 조회 + JSON-LD + `generateStaticParams` (12개 구역 정적 프리렌더링)
  - `src/app/sitemap.ts` (`VERIFIED` 구역 자동 수록) 및 `src/app/robots.ts` (`/admin`, `/api`, `/report/` 색인 차단)
  - `src/lib/seo/zones.test.ts`: pSEO 슬러그·`AI_DRAFT` 차단·`null` 기준일·동적 리스크·JSON-LD 단위 테스트 5건 추가
- **인수인계서 최신화 (`docs/HANDOFF_REMOTE_TO_LOCAL.md`)**: 로컬 에이전트 킥오프 프롬프트를 래피드 판매페이지 3종(`ppAbJ`, `QRaKk`, `YnnAR`) 카피 동기화 작업으로 갱신.

#### 2) 진행사항
- **완료**:
  - `npm run typecheck`: TypeScript `strict` + `noUncheckedIndexedAccess` 에러 **0건**
  - `npm run test`: **9개 테스트 파일 / 38개 테스트 100% PASS** (기존 T01~T15 포함 33건 + pSEO 신규 5건)
  - `npm run build`: Next.js 15 프로덕션 빌드 및 **31개 정적/ISR 페이지 생성 통과** (`/zones` 및 12개 `/zones/[slug]`, `/sitemap.xml`, `/robots.txt` 포함)
  - 법적 금칙어 전수 감사 완료 (UI 및 판매 카피 내 단정적 불법 표현 0건)
- **남은 항목 (로컬 에이전트 또는 운영자)**:
  - 로컬 브라우저(로그인된 래피드 세션)로 `docs/marketing/LATPEED_SALES_COPY_PATCH.md` 본문을 `ppAbJ`, `QRaKk`, `YnnAR` 3개 상품에 반영
  - 유료 정산 개시 전 래피드 입금 계좌·판매자 정보 등록

#### 3) 결정 사유 (Why)
- 범용 "AI 부동산 앱" 포지셔닝은 무료 ChatGPT·호갱노노와의 정면 비교에서 밀리므로, 마케팅 OS 지침대로 **《서울 재개발 계약 직전 리스크 X-ray》** 카테고리 및 **3자 대립 프레임**을 랜딩과 판매페이지 양쪽에 동일하게 이식해 결제 전환 마찰을 제거했다.
- pSEO는 단순 표 복붙(Doorway Page) 판정을 피하기 위해 `project_law`/`current_stage`/`toheoje_scope`/`cutoff_basis_type`에 따라 리스크 TOP 3와 FAQ·JSON-LD가 동적으로 분기되는 6블록 아키텍처로 구현했다.
- 원격 샌드박스에서는 래피드 로그인 세션이 없어 직접 편집할 수 없으므로, 원격에서는 즉시 복사·적용 가능한 완제품 패치 문서와 로컬 킥오프 프롬프트를 제공해 원격↔로컬 역할을 명확히 분리했다.

#### 4) 주의사항 (Gotchas)
- `src/app/report/[id]/page.tsx`의 `robots: { index: false, follow: false }` 및 `src/app/robots.ts`의 `/report/` 차단은 개인 등기부 분석 결과 유출 방지용 필수 가드레일이므로 절대 해제하지 말 것.
- `src/lib/seo/zones.ts`의 `filterVerifiedZones`는 반드시 `verified_status === 'VERIFIED'`만 허용해야 하며, `AI_DRAFT` 구역은 pSEO나 `sitemap.ts`에 절대 노출 금지.
- `tsconfig.json`에 `noUncheckedIndexedAccess`가 활성화되어 있으므로 배열·레코드 인덱싱 시 `Map` 또는 옵셔널 체이닝(`?.`)을 사용해야 `npm run typecheck`가 통과함.

---

### [2026-12-20 | REMOTE] 로컬 최신 커밋(`a15314e`) 검증(33/33 PASS) 및 마케팅 서브에이전트 6종(`agents.zip`) GitHub 반영

#### 1) 변경사항
- `git pull --rebase origin main`으로 로컬 에이전트 커밋 4건(`de77f23`, `faf8e18`, `717cfbc`, `a15314e`) 동기화 완료.
- `docs/marketing/agents/`에 5대 마케팅 서브에이전트 오케스트레이션 가이드 및 에이전트 정의 6종(`00_SUBAGENT_ORCHESTRATION_GUIDE.md`, `agent_01`~`agent_05`) 추가.

#### 2) 진행사항
- **완료**:
  - 로컬 PC(Node 미설치)에서 실행하지 못했던 `npm run typecheck && npm run test` 원격 검증 완료 (**TypeScript strict 에러 0건, 8개 테스트 파일 / 33개 테스트 100% PASS**).
  - 마케팅 서브에이전트 6종 GitHub 공유 완료.
- **대기 중 (사용자 파일 첨부 필요)**:
  - 마케팅 본문 문서 6종(`00_MARKETING_OS_MASTER_GUIDE.md` ~ `05_90DAY_EXECUTION_ROADMAP_AND_KPI.md`)은 Windows 로컬 경로 멘션만 전달되어 원격 VM에 아직 업로드되지 않음 → 업로드 즉시 GitHub(`docs/marketing/`) 반영, 웹 UI 카피 및 pSEO(`/zones/[slug]`, `sitemap.ts`, `robots.ts`) 적용, 래피드 판매페이지 업데이트안 작성 예정.

#### 3) 결정 사유 (Why)
- `03_MASTER_COPYWRITING_KIT.md` 등 실제 마케팅 본문 파일을 읽지 않고 UI 카피를 추측으로 수정하면 브랜드·카피 일관성이 훼손되므로, 먼저 확인된 `agents.zip` 6종만 정확히 반영하고 본문 6종 업로드 직후 원문 기준으로 UI에 적용하기로 함.

#### 4) 주의사항 (Gotchas)
- 원격 클라우드 환경은 사용자 PC의 `C:\Users\...` 로컬 경로에 직접 접근할 수 없으므로, 로컬 문서 전달 시 반드시 파일 첨부(또는 `.zip` 압축 첨부)로 업로드해야 함.

---

### [2026-12-20 | LOCAL] 브이월드·건축HUB 폴백 원인 완전 해결 — 서울 리전(`icn1`) 전환 및 실공공 API 100% 라이브 검증

#### 1) 변경사항
- **커밋 `a15314e` (`vercel.json`, `src/lib/external/vworld.ts`, `src/lib/external/buildingHub.ts`)**:
  - `vercel.json`: `"regions": ["icn1"]` (서울 리전) 추가 — 기존 미국 기본 리전(`iad1`)에서 브이월드(`api.vworld.kr`) 호출 시 해외 IP 차단/5초 타임아웃으로 전부 폴백되던 근본 원인 해결.
  - `src/lib/external/vworld.ts`:
    - 토지임야 조회 URL 오타 수정: `/ned/data/getLadfrlList` → 공식 `/ned/data/ladfrlList` (실제 지목·토지면적 ㎡ 수신 확인).
    - 지번/도로명 판별 버그 수정: 기존 `includes('로') || includes('길')` 때문에 `신길동`·`길음동`·`구로구`·`종로구`가 도로명으로 오인되던 문제 → 정규식 `/(?:대로|로|길)\s*\d+/` 판별 + 실패 시 반대 타입 자동 재시도 + 도로명 매칭 시 `getAddress(type=parcel)` 역지오코딩으로 정확한 지번·19자리 PNU 확보.
    - `level4LC`가 이미 19자리 PNU로 반환될 때 직접 사용하도록 개선 및 폴백 지번 파서에서 `성수동1가`의 `1가`를 번지로 오인하던 버그 수정.
  - `src/lib/external/buildingHub.ts`:
    - 표제부(`getBrTitleInfo`) 0건 시 총괄표제부(`getBrRecapTitleInfo`) 추가 조회 보강.
    - 실운영 `BUILDING_HUB_API_KEY`로 조회했는데 해당 필지에 표제부가 0건일 때 가짜 `FALLBACK_MOCK`(하드코딩 준공일·면적)을 반환하지 않고 정직하게 `UNAVAILABLE` + 건축물대장 PDF 업로드 권장을 반환하도록 개선.
- **프로덕션 배포 URL**: `https://jegaebaltester.vercel.app` (`a15314e`, `Ready`, 서울 `icn1` 리전, 빌드 36s).

#### 2) 진행사항
- **완료 (라이브 프로덕션 5개 주소 실공공 API 검증 ALL PASS)**:
  - `서울특별시 영등포구 신길동 113-5`: `VWORLD_LIVE` (`1156013200101130005`, 지목 `대`, `410㎡`), 건축HUB `UNAVAILABLE`(가짜 목업 제거)
  - `서울특별시 영등포구 신길동 116-1`: `VWORLD_LIVE` (`369㎡`), 건축HUB 실데이터 (`1972-02-19`, `제2종근린생활시설`, 4층)
  - `서울특별시 동작구 사당동 1044-1`: `VWORLD_LIVE` (`703.7㎡`), 건축HUB 실데이터 (`2024-02-07`, `공동주택`, 20층)
  - `서울특별시 성동구 성수동1가 656-1`: `VWORLD_LIVE` (`1120011400106560001`, 지목 `하천`, `863㎡`)
  - `서울특별시 강남구 테헤란로 152` (도로명): `VWORLD_LIVE` 역지오코딩(`강남구 역삼동 737`, `1168010100107370000`, `13,156.7㎡`) + 건축HUB 실데이터 (`2001-07-31`, `업무시설`, 45층)
- **남은 작업**: 실제 유료 정산 전 래피드 입금 계좌·판매자 정보 등록(사용자 직접 진행 예정).

#### 3) 결정 사유 (Why)
- 한국 공공 API(브이월드 등)는 해외 IP 차단 또는 고지연으로 5초 타임아웃이 발생하므로 서울 전용 서비스 특성상 Vercel 실행 리전을 `icn1`(서울)으로 고정하는 것이 안정성과 응답 속도 모두에서 최선임.
- 실운영에서 표제부가 없는 필지(나대지·하천·철거 등)에 가짜 목업(`FALLBACK_MOCK`)을 띄우면 매수자 오판 위험이 있으므로 `UNAVAILABLE` 정직 표기로 전환.

#### 4) 주의사항 (Gotchas)
- 브이월드 토지임야 API의 정확한 경로는 `/ned/data/ladfrlList`이며 `/ned/data/getLadfrlList`는 `URL_TYPE` 오류를 반환함.
- 브이월드 `getCoord`의 `type=parcel`은 `level4LC`에 19자리 PNU 전체를 반환하므로 `isSeoulPnu(bjdFull)` 우선 채택 유지.

---

### [2026-12-20 | LOCAL] Task A~E 전체 완수 — 래피드 3종 상품 등록, 국가법령 OC·텔레그램 봇 연동, 라이브 E2E 버그 3건 수정 및 최종 검증

#### 1) 변경사항
- **커밋 `de77f23` (`src/lib/external/nationalLaw.ts`)**: 국가법령정보센터 Open API(`www.law.go.kr/DRF/lawSearch.do`) 도메인 등록 계정의 서버 간 호출 시 `Referer` 헤더(`APP_BASE_URL` / `VWORLD_DOMAIN` / `https://jegaebaltester.vercel.app`) 추가 및 에러 응답(`필수입력요소 검증에 실패`) 필터링 보강.
- **커밋 `faf8e18` (`src/lib/parsers/registryVision.ts`, `src/lib/ai/defenseKit.ts`, `src/app/api/cron/law-diff/route.ts`, `scripts/sync-seoul-gazette.mjs`, `src/components/PaywallGateCard.tsx`)**:
  - 신규 Gemini API 키에서 `gemini-2.5-flash` 모델 지원 종료(`404 NOT_FOUND`) 대응: 4개 파일 전체 기본 모델을 `process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'`로 업그레이드.
  - `PaywallGateCard.tsx`에서 `POST /api/redeem` 및 `alreadyUnlocked` 성공 직후 `router.refresh()` 대신 `window.location.reload()`를 호출해 새로고침 없이 즉시 잠금 해제 리포트 뷰로 전환되도록 UX 개선.
- **외부 연동 및 환경변수 추가 (값 비공개, 이름만 기록)**:
  - **래피드(Latpeed)**: Legal-FinTech 1:1 썸네일 3종 + 세로형 상세 안내 인포그래픽 제작 및 링크형 디지털 상품 3종 등록 완료 (`https://www.latpeed.com/products/ppAbJ`, `https://www.latpeed.com/products/QRaKk`, `https://www.latpeed.com/products/YnnAR`).
  - **Vercel 프로젝트(`jegaebaltester`) 환경변수 6종 추가 (총 18종)**: `LATPEED_PRODUCT_SINGLE_URL`, `LATPEED_PRODUCT_PACK3_URL`, `LATPEED_PRODUCT_UPGRADE_URL`, `NATIONAL_LAW_OC`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
  - **GitHub Actions Secrets 2종 추가 (총 7종)**: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
  - **국가법령정보 공동활용(`open.law.go.kr`)**: 무료 가입 및 OPEN API 자동 승인 완료(도메인 `jegaebaltester.vercel.app`, 현행법령·행정규칙·자치법규 XML/JSON).
  - **텔레그램 운영자 경보 봇**: `@jegaebaltester_alert_bot` 생성 및 테스트 경보 메시지 발송 확인.
- **프로덕션 배포 URL**: `https://jegaebaltester.vercel.app` (`faf8e18`, `Ready`, 빌드 36s).

#### 2) 진행사항
- **완료**:
  - Task A: 래피드 상품 썸네일 3종·상세 인포그래픽 제작(법적 가드레일 검수 완료) → 링크형 디지털 상품 3종 등록·공개 검증 → Vercel 환경변수 3종 등록 완료.
  - Task B: `open.law.go.kr` OPEN API 자동 승인 → `NATIONAL_LAW_OC` Vercel 등록 → `GET /api/cron/law-diff` 실전 호출로 10개 법령·서울시 조례(10/10) Supabase `legal_provisions` 초기 스냅샷 및 `admin_sync_logs` 적재 완료.
  - Task C: 텔레그램 경보 봇(`@jegaebaltester_alert_bot`) 생성 → Vercel + GitHub Actions Secrets 양쪽 등록 및 실알림 발송 검증 완료.
  - Task D: `https://jegaebaltester.vercel.app` 전체 실전 E2E 검증 **ALL PASS**:
    - 랜딩 신선도 배지 + 서울 주소(`신길동 113-5 401호`) 200 조회 + 경기 주소(`분당구 정자동 178-1`) 400 `SEOUL_ONLY_SUPPORTED` 차단 확인.
    - 실제 샘플 등기부등본 PDF 업로드 → 브라우저 로컬 Canvas PII 마스킹(2건, 감사 토큰 17개) → `gemini-3.5-flash-lite` Vision 취소선 판독(말소 임차권등기명령 `R13 ORANGE` 정확 분류, 현 소유자 취득일 `2018-06-15` 추출) → `/report/[id]` 결제 게이트 도달 → 단건 결제 버튼 클릭 시 실제 래피드 결제 페이지(`ppAbJ`) 이동 확인.
    - `DEMO-UNLOCK` 입력 시 수동 새로고침 없이 즉시 전체 리포트(14대 판정표, 타임라인 X-ray, 맞춤 방어 특약 3종, 구청 전화 대본, 매도인 확인서, 추가분담금 시뮬레이터) 전환 확인.
    - `/compare` 비교표 및 `/admin/sync`(운영자 로그인 → 검증 구역 12곳 + 법령 Diff `APPROVED` 로그 10건) 정상 표시 확인.
  - Task E: `docs/WORKLOG_AND_DECISIONS.md` 및 `docs/HANDOFF_REMOTE_TO_LOCAL.md` 최신화 및 GitHub 푸시.
- **남은 운영 후속 작업 (런칭 전 사용자 직접 처리 권장)**:
  - 래피드 스페이스 설정(`latpeed.com/spaces/0/setting`)에서 실제 유료 정산용 **입금 계좌·판매자 정보 등록** 및 월 판매 한도(현재 기본 10만 원) 상향.
  - 실운영 유료 결제 오픈 시점에 래피드 Pro 웹훅 유지 또는 Free 플랜 수동/자동 리딤 코드 운영 방식 결정(웹훅 시크릿 등록 시 `DEMO-UNLOCK` 자동 비활성화됨).
  - 원격(REMOTE) 또는 Node 설치 환경에서 `npm run typecheck && npm run test` 1회 확인(이번 로컬 PC는 Node 미설치 환경이라 Vercel 프로덕션 빌드 `Ready`로 타입·빌드 검증을 수행했고 `src/lib/rules/engine.ts`는 수정하지 않음).

#### 3) 결정 사유 (Why)
1. **국가법령 API `Referer` 헤더 명시**: `open.law.go.kr`에서 도메인(`jegaebaltester.vercel.app`) 기반으로 OPEN API를 신청하면 서버-투-서버 `fetch`에 `Referer` 헤더가 없을 때 `"필수입력요소 검증에 실패하였습니다"`를 반환함. `Referer` 헤더 추가 + 에러 응답 필터링으로 10/10 안정 적재 확보.
2. **Gemini 기본 모델 `gemini-3.5-flash-lite` 전환 + `GEMINI_MODEL` 환경변수 지원**: 실전 E2E 중 Google API가 `models/gemini-2.5-flash`에 대해 `404 NOT_FOUND`를 반환하며 공식 대체 모델로 `models/gemini-3.5-flash-lite`를 안내함. 추후 모델 세대교체 시 무배포 전환이 가능하도록 `process.env.GEMINI_MODEL` 폴백 구조로 반영.
3. **래피드 `LATPEED_WEBHOOK_SECRET` 미등록 유지**: 첫 상품 등록 시 7일 무료 Pro 체험(`2026-12-27` 종료)이 자동 적용되나, ADR-001(초기비용 0원) 및 테스트 리딤(`DEMO-UNLOCK`) 검증 유지를 위해 현 시점에는 상품 URL 3종만 연결.
4. **리딤 성공 시 `window.location.reload()` 적용**: Next.js 15 프로덕션 RSC에서 `router.refresh()`만으로 잠금→해제 UI가 즉시 전환되지 않는 현상을 E2E에서 확인하여 확실한 전체 리로드로 교체.

#### 4) 주의사항 (Gotchas)
1. **로컬 PC Node.js 미설치**: 현재 사용자 로컬 PC에는 Node.js/npm/gh CLI가 미설치 상태. 코드 수정 시 Vercel GitHub 자동 빌드(`Ready`)로 빌드·타입 검증을 확인했으며, `src/lib/rules/engine.ts`를 수정해야 하는 작업은 Node 환경(원격 또는 Node 설치 후 로컬)에서 `npm run typecheck && npm run test`를 반드시 선행해야 함.
2. **래피드 판매 한도 및 Pro 체험 만료일**: 현재 래피드 스페이스는 `2026-12-27`까지 Pro 무료 체험 중이며 입금 계좌·판매자 정보 미등록 상태(기본 월 판매 한도 10만 원). 실제 유료 트래픽 유입 전 계좌·판매자 정보 등록 필수.
3. **브이월드·건축HUB 실조회 폴백 관찰**: 라이브 E2E에서 `영등포구 신길동 113-5 401호` 조회 시 `parcel.source: "SEOUL_FALLBACK"`, `building.source: "FALLBACK_MOCK"`으로 폴백됨. 추후 원격/로컬 디버깅 시 `VWORLD_API_KEY` 도메인 매칭 및 `BUILDING_HUB_API_KEY` 실응답 로그 점검을 권장.
4. **절대 비밀값 커밋 금지 유지**: 모든 토큰·키 원문은 Vercel(18종) 및 GitHub Actions Secrets(7종)에만 저장되었으며 Git 저장소에는 키 이름만 기록함.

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
