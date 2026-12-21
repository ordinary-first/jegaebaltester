-- v2.1 인적 리스크 '듀얼 실드(Dual-Shield)' & 초보자 UX 마이그레이션
-- 근거: docs/12_HUMAN_RISK_DUAL_SHIELD_UX_SPEC.md
-- 참고: 기존 0003_v2_rules_patch.sql 다음 순번인 0004로 적용한다.

-- 1. overall_grade에서 'PASS'를 'PROPERTY_CLEAR'로 확장/대체 (과거 레코드 호환 유지)
ALTER TABLE audit_reports DROP CONSTRAINT IF EXISTS audit_reports_overall_grade_check;
ALTER TABLE audit_reports ADD CONSTRAINT audit_reports_overall_grade_check
  CHECK (overall_grade IN ('RED', 'ORANGE', 'YELLOW', 'PROPERTY_CLEAR', 'PASS'));

-- 2. 계약 당일 2단계 집주인 방어 체크리스트 상태 저장 컬럼 추가
ALTER TABLE audit_reports
  ADD COLUMN IF NOT EXISTS human_defense_checklist JSONB NOT NULL DEFAULT '{
    "kakaoSent": false,
    "callChecked": false,
    "clauseInserted": false,
    "declarationSigned": false
  }'::jsonb;
