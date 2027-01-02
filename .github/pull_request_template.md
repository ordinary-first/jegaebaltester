## 변경 요약
-

## 법령·판정 무결점 체크리스트 (법령·룰·구역·UI 문구 변경 시 필수)
- [ ] **1차 공식 원문 확인**: 블로그·기억·기존 스펙이 아닌 국가법령정보센터(`law.go.kr`) 현행 조문·부칙 / 대법원(`scourt.go.kr`) / 서울시 고시(`seoul.go.kr`) 원문을 직접 대조함
- [ ] **적대적 반증 감사**: `6대 사업유형 × 구 조례/현행 조례/2026.10 개편` 조합에서 False Positive(과잉 탈락 오판)와 False Negative(물딱지 누락) 반례를 점검함
- [ ] **SSOT 준수**: `src/lib/rules/policies.ts`·`constants.ts` 바깥에 법령 기준일·조건을 중복 하드코딩하지 않음
- [ ] **추적 매트릭스 갱신**: `docs/legal_audit/LEGAL_TRACEABILITY_MATRIX.md`에 근거 조문·URL·변경 사유를 반영함
- [ ] **자동 게이트 4종 통과**: `npm run verify:legal && npm run typecheck && npm run test && npm run build` 전체 PASS 확인
- [ ] **문서·비밀값 점검**: `docs/WORKLOG_AND_DECISIONS.md` 갱신 완료, `.env*`/비밀키 미포함 확인
