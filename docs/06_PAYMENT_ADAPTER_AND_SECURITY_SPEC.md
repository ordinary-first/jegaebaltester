# 06. 초기비용 0원 Payment Adapter & 보안 아키텍처 명세

---

## 1. 2단계 Payment Adapter 설계 (`src/lib/payment/`)

초기 사업 검증 단계에서 PG 가입비(22~30만 원)와 심사 대기 없이 **당일 0원으로 원화 결제를 열고**, 유료 결제 20건 검증 이후 코드 변경을 최소화해 정식 인앱 PG(포트원 추천패키지, 가입비 0원)로 전환한다.

### 1.1 공통 인터페이스 (`src/lib/payment/adapter.ts`)

```typescript
export type PlanType = 'SINGLE_49K' | 'PACK3_99K';

export interface CheckoutSessionRequest {
  reportId: string;
  planType: PlanType;
  userId?: string | null;
  guestSessionHash?: string | null;
  returnUrl: string;
}

export interface CheckoutSessionResponse {
  mode: 'REDIRECT_URL' | 'IN_APP_SDK';
  checkoutUrl?: string;       // Stage 1: Latpeed 결제 링크
  orderId: string;            // 내부 orders.order_id
  amountKrw: number;
  sdkParams?: Record<string, unknown>; // Stage 2: PortOne V2 SDK 파라미터
}

export interface PaymentProvider {
  readonly name: 'LATPEED' | 'PORTONE_V2';
  createCheckoutSession(req: CheckoutSessionRequest): Promise<CheckoutSessionResponse>;
  verifyWebhook(rawBody: string, headers: Headers): Promise<{
    valid: boolean;
    externalTxId: string;
    orderId?: string;
    reportId?: string;
    planType: PlanType;
    amountKrw: number;
    buyerEmail?: string;
  }>;
}
```

### 1.2 Stage 1 구현: 래피드 (`src/lib/payment/latpeed.ts`) — 비용 0원·당일 오픈
- **사전 세팅 (10분 소요):** 래피드 무료 플랜 가입 → 디지털 상품 2개 생성 (`단건 정밀 리포트 49,000원`, `임장 3건 비교 패스 99,000원`) → 결제 완료 Webhook URL을 `https://{도메인}/api/webhooks/latpeed`로 등록.
- **결제 흐름:**
  1. 유저가 `[잠금 해제 49,000원]` 클릭 → 서버 `/api/checkout`이 `orders` 테이블에 `status='PENDING'` 레코드 생성 후 `orderId`·`reportId`를 포함한 래피드 결제 URL(또는 주문 메모/쿼리 파라미터)로 리다이렉트.
  2. 유저가 원화 카드·카카오페이·네이버페이로 결제 완료.
  3. **자동 해제 경로:** 래피드 Webhook 수신 → 시그니처 검증 → `external_tx_id` 멱등성 체크 → DB 트랜잭션으로 `orders.status = 'PAID'` 업데이트 + `audit_reports.is_unlocked = true` 전환 + 3건 패스인 경우 `remaining_credits = 2` 적립.
  4. **백업 해제 경로 (Webhook 지연·이메일 매칭 불일치 대비):** 결제 완료 시 래피드 자동 발송 메시지로 1회용 `redeem_code` 또는 주문번호를 안내 → `/report/[id]`의 `[리딤 코드 입력]`에서 검증 후 즉시 잠금 해제.

### 1.3 Stage 2 확장: 포트원 V2 추천패키지 (`src/lib/payment/portone.ts`) — 가입비 0원 인앱 결제
- **전환 시점:** 래피드로 유료 결제 20건 이상 검증 완료 + 사업자등록·통신판매업신고 완료 시.
- **전환 방법:** 포트원 추천패키지(월 거래액 5천만 원 미만 이용료 0원, 토스페이먼츠/카카오페이 가입비 0원 프로모션) 신청 → 심사(3~5일) → `.env.local`에 `PAYMENT_PROVIDER=portone` 및 `PORTONE_API_SECRET` 입력만으로 인앱 결제창 즉시 전환.
- **서버 검증 필수:** 클라이언트 SDK 결제 완료 콜백만 믿지 않고, 반드시 서버에서 포트원 V2 REST API(`GET /payments/{paymentId}`)로 실결제 금액(`49000` 또는 `99000`)과 상태(`PAID`)를 이중 검증한 뒤에만 `is_unlocked = true`를 실행한다.

---

## 2. 보안·프라이버시·어뷰징 방어 체크리스트

### 2.1 Server-Side Paywall Enforcement (정보 유출 원천 차단)
- `/api/reports/[id]` GET 라우트에서 반환 DTO를 엄격히 분기한다:
  - `is_unlocked === false`:
    ```json
    {
      "reportId": "...",
      "isUnlocked": false,
      "overallGrade": "RED",
      "counts": { "red": 1, "orange": 2, "yellow": 1, "pass": 10 },
      "lockedRuleHeadlines": ["R01: [잠금됨]", "R06: [잠금됨]"],
      "meta": { "address": "...", "zoneName": "...", "lawSnapshotDate": "..." }
    }
    ```
  - `is_unlocked === true`: 전체 `ruleResults`, `defenseKit`, `zoneSnapshot`, `normalizedInput` 반환.
- Next.js Server Component에서도 `is_unlocked === false`일 때 전체 JSON을 Client Component Props로 내려주지 않도록 주의한다 (HTML 소스보기/RSC 페이로드 탈취 방지).

### 2.2 비회원(Guest) 세션 보안
- 로그인 강제 시 결제 전환율이 급락하므로 비회원 검사를 기본 지원한다.
- 첫 `/api/inspect` 호출 시 서버가 `crypto.randomBytes(32).toString('hex')` 세션 토큰을 발급해 `HttpOnly; Secure; SameSite=Lax` 쿠키로 내려주고, DB `audit_reports.guest_session_hash`에는 이 토큰의 **SHA-256 해시값만** 저장한다.
- 결제 완료 후에는 이메일로 영구 열람용 서명 링크(또는 로그인 연동)를 제공해 기기 변경 시에도 리포트를 다시 열 수 있게 한다.

### 2.3 Zero-PII Storage 감사 준수
- `/api/inspect`로 들어오는 마스킹 이미지 배열은 오직 Node.js 메모리(`Buffer`/Base64)에서 Vision API 호출 인자로만 사용하고, 요청 종료 시 가비지 컬렉션으로 파기한다.
- 에러 로깅(Sentry/Vercel Logs)에 `req.body.images`나 `nonPiiAuditTokens` 원문이 찍히지 않도록 로거 sanitize 미들웨어를 적용한다.

### 2.4 공공 API 쿼터 보호 (Rate Limiting)
- 무료 `/api/lookup`(브이월드·건축HUB 호출)에 IP 기준 **분당 10회 / 일 50회** Rate Limit을 적용한다 (Upstash Redis 또는 Supabase 경량 테이블 카운터).
- 동일 지번·동호수 재조회는 `external_api_cache`(건축HUB 24시간, 브이월드 7일)에서 히트시켜 공공 API 호출량을 80% 이상 절감한다.
