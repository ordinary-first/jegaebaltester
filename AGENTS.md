---
description: 한국어 전용 응답 규칙 및 원격↔로컬 에이전트 양방향 맥락 동기화 프로토콜
---

# 1. 언어 규칙 (절대 준수)

- 사용자와의 모든 대화, 설명, 안내, 요약, 질문은 **무조건 한국어로만** 작성한다.
- 코드 식별자, 파일 경로, CLI 명령어, 고유한 기술 용어를 제외하고 영어 문장이나 영어 설명을 섞지 않는다.

---

# 2. 원격 ↔ 로컬 양방향 맥락 동기화 규칙 (Cross-Environment Sync)

이 저장소(`ordinary-first/jegaebaltester`)는 **원격 클라우드 에이전트(REMOTE)**와 **사용자 PC 로컬 에이전트(LOCAL)**가 번갈아 협업한다. 맥락이 절대 끊어지지 않도록 모든 에이전트는 아래 절차를 의무적으로 준수한다.

## 2.1 세션 시작 시 필수 절차
1. `git fetch origin && git pull --rebase origin main`으로 최신 변경사항을 먼저 받는다.
2. 아래 3개 핵심 문서를 순서대로 읽고 현재 상태와 불변 원칙을 파악한다:
   - `docs/HANDOFF_REMOTE_TO_LOCAL.md` (최신 인수인계 현황 및 남은 할 일)
   - `docs/WORKLOG_AND_DECISIONS.md` (누적 작업 이력, 의사결정 사유, 주의사항)
   - `docs/00_ANTIGRAVITY_MASTER_GUIDE.md` 및 `docs/10_PRICING_STRATEGY_AND_UNIT_ECONOMICS_v1.1.md`
3. 추가 스펙이 필요하면 `docs/01`~`docs/09`의 해당 문서를 직접 정독하며, 절대 추측으로 구현하지 않는다.

## 2.2 작업 종료 / 핸드오프 시 필수 절차
1. 작업한 코드·설정이 있다면 반드시 `npm run typecheck && npm run test` 통과를 검증한다. (`src/lib/rules/engine.ts` 수정 시 T01~T15 포함 전체 PASS 필수)
2. `docs/WORKLOG_AND_DECISIONS.md` 최상단 로그 섹션에 아래 5가지를 빠짐없이 기록한다:
   - **환경 태그 및 일시** (`[YYYY-MM-DD | LOCAL]` 또는 `[YYYY-MM-DD | REMOTE]`)
   - **변경사항** (수정한 파일, 추가한 외부 연동/환경변수 *이름만*, 배포 URL)
   - **진행사항** (완료한 항목 / 진행 중 / 다음 남은 항목)
   - **결정 사유 (Why)** (왜 그렇게 선택했는지, 대안 대비 근거)
   - **주의사항 (Gotchas)** (다음 에이전트가 밟으면 안 되는 함정·제약)
3. 필요 시 `docs/HANDOFF_REMOTE_TO_LOCAL.md`의 체크박스 상태를 최신으로 갱신한다.
4. `.env`, `.env*.local` 및 **어떤 API 키·토큰·비밀값도 커밋되지 않았음을 확인**한 뒤 `git push origin main`으로 GitHub에 반영한다.
5. 환경변수 동기화 원칙: 실제 비밀값은 GitHub에 절대 올리지 않고 **Vercel 프로젝트(`jegaebaltester`) 환경변수**를 단일 진실 원천으로 관리한다. 로컬에서는 `npx vercel env pull .env.local`로 내려받아 사용한다.
