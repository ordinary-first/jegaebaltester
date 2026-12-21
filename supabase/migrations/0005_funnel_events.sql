-- 0005_funnel_events.sql
-- Zero-PII 8대 전환 퍼널 이벤트 계측 테이블 (docs/25_GROWTH_AND_DB_EXPANSION_PLAYBOOK.md §4.1)

CREATE TABLE IF NOT EXISTS funnel_events (
    id              BIGSERIAL PRIMARY KEY,
    event_name      VARCHAR(40) NOT NULL CHECK (event_name IN (
                        'landing_view',
                        'free_lookup_submit',
                        'sample_report_view',
                        'inspect_start_view',
                        'pdf_upload_masked',
                        'checkout_click',
                        'payment_complete',
                        'report_pdf_print_or_copy'
                    )),
    session_id      VARCHAR(64),
    path            VARCHAR(200),
    referrer_host   VARCHAR(120),
    utm_source      VARCHAR(80),
    meta_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_funnel_events_created_name
    ON funnel_events(created_at DESC, event_name);

CREATE INDEX IF NOT EXISTS idx_funnel_events_name_created
    ON funnel_events(event_name, created_at DESC);

ALTER TABLE funnel_events ENABLE ROW LEVEL SECURITY;

-- 클라이언트 직접 접근 전면 차단 (서버 API service_role 경유만 허용)
DROP POLICY IF EXISTS funnel_events_deny_all ON funnel_events;
CREATE POLICY funnel_events_deny_all ON funnel_events
    FOR ALL
    USING (FALSE)
    WITH CHECK (FALSE);
