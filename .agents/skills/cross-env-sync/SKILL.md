---
name: cross-env-sync
description: 원격(REMOTE)과 로컬(LOCAL) 에이전트 간 GitHub 기반 맥락·작업이력·의사결정·주의사항을 양방향 동기화하는 프로젝트 전용 스킬. 작업 시작 전후 또는 환경 전환 시 사용한다.
---

# 원격 ↔ 로컬 양방향 동기화 스킬 (`cross-env-sync`)

## 시작 체크리스트
1. `git pull --rebase origin main` 실행
2. `docs/HANDOFF_REMOTE_TO_LOCAL.md`와 `docs/WORKLOG_AND_DECISIONS.md` 최신 항목 읽기
3. 로컬 환경에서 `.env.local`이 없거나 오래된 경우:
   - `npx vercel link --project jegaebaltester` (최초 1회)
   - `npx vercel env pull .env.local` (Vercel에 등록된 최신 12종+ 환경변수를 로컬로 안전하게 동기화)

## 종료 체크리스트
1. `npm run typecheck && npm run test` 실행 (전부 PASS 확인)
2. `docs/WORKLOG_AND_DECISIONS.md` 최상단에 아래 양식으로 기록 추가:
   - 일시 / 환경 (`LOCAL` 또는 `REMOTE`)
   - 변경사항 (코드/DB/외부서비스/환경변수 키 이름)
   - 진행사항 (완료 vs 미완료)
   - 결정 사유 (Why)
   - 주의사항 (다음 환경 에이전트 필독)
3. `docs/HANDOFF_REMOTE_TO_LOCAL.md`의 체크리스트 업데이트
4. `git status`로 `.env*.local`이나 비밀키 파일이 없는지 확인 후 `git commit` & `git push origin main`
   *(GitHub `main`에 푸시하면 Vercel 프로덕션 `https://jegaebaltester.vercel.app`이 자동 재배포됨)*
