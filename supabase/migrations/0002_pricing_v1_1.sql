-- v1.1 프라이싱 전략 패치: orders.plan_type 제약조건 확장
-- SINGLE_29K(29,000원), PACK3_59K(59,000원), UPGRADE_30K(30,000원), CARE_99K(99,000원)
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_plan_type_check;
ALTER TABLE orders
  ADD CONSTRAINT orders_plan_type_check
  CHECK (plan_type IN ('SINGLE_29K', 'PACK3_59K', 'UPGRADE_30K', 'CARE_99K'));
