# 물딱지검사기 (Multtakji Scanner)

서울특별시 25개 자치구 한정 재개발·정비사업 빌라 현금청산('물딱지') 정밀 진단 서비스입니다.

## 핵심 아키텍처 원칙
1. **Neuro-Symbolic Strict Separation**: 등기부등본 취소선 판독 및 Stage 3 방어 키트 문구 생성에만 LLM(Gemini Vision/Flash)을 사용하고, **R01~R14 현금청산 판정은 100% 순수 TypeScript 결정론적 엔진(`src/lib/rules/engine.ts`)**으로 수행합니다.
2. **Zero-PII Storage**: 업로드된 등기부등본 PDF의 소유자 실명과 주민등록번호는 브라우저 Canvas에서 로컬 마스킹한 WebP 이미지로만 전송하며, 원본 PDF는 서버·스토리지 어디에도 저장하지 않습니다.
3. **Server-Side Paywall Enforcement**: `audit_reports.is_unlocked === false` 상태에서는 서버 API 및 RSC가 상세 판정 사유와 방어 키트를 클라이언트에 절대 전달하지 않습니다.
4. **Hard Legal Disclaimer Filter**: 모든 출력물은 `sanitizeLegalDisclaimer()`를 통과해 단정적 법률 보장 표현을 차단·치환합니다.
5. **서울특별시 25개 자치구 전용**: 19자리 `PNU` 앞 2자리(`11`) 검증으로 서울 외 지역은 즉시 안내 후 차단합니다.

## 주요 라우트
- `/` : 랜딩 및 무료 1차 구역·권리산정기준일·건축HUB 조회
- `/inspect/new` : 브라우저 로컬 PII 마스킹 업로더 & 사각지대 3~4문항
- `/report/[id]` : 서버 페이월 결제 게이트(Locked) 및 정밀 X-ray·방어 키트·분담금 시뮬레이터(Unlocked)
- `/compare` : 임장 후보 최대 3건 나란히 리스크·분담금 비교 대시보드
- `/admin/sync` : 운영자 1클릭 서울시보 고시(`AI_DRAFT` → `VERIFIED`) 및 국가법령 Diff 검수 대시보드

## 로컬 실행 및 검증

```bash
npm install
npm run typecheck
npm run test
npm run build
npm run dev
```

## 자동화 배치 (Phase 2)
- `vercel.json` : 매일 `03:00 KST` `/api/cron/law-diff` 국가법령·서울시 조례 Diff 감시 + 텔레그램 경보
- `.github/workflows/seoul-gazette-sync.yml` + `scripts/sync-seoul-gazette.mjs` : 매주 목요일 `14:00 KST` 및 평일 `18:00 KST` 서울시보 고시 수집 및 `AI_DRAFT` 적재

## 프로젝트 문서
- 전체 설계 및 실행 명세는 `docs/00_ANTIGRAVITY_MASTER_GUIDE.md`부터 `docs/09_COPY_PASTE_KICKOFF_PROMPTS.md`를 참고하세요.
