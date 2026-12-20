import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let adminClient: SupabaseClient | null = null;

function resolveSupabaseUrl(): string | null {
  const pubUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (pubUrl && pubUrl.startsWith('http')) return pubUrl;
  const fallbackUrl = process.env.SUPABASE_URL;
  if (fallbackUrl && fallbackUrl.startsWith('http')) return fallbackUrl;
  return null;
}

/**
 * 서버 전용 SERVICE_ROLE Supabase 클라이언트.
 * audit_reports, orders, external_api_cache, admin_sync_logs는
 * 반드시 이 서버 클라이언트를 통해 소유권 및 페이월 검증 후 접근한다.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = resolveSupabaseUrl();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return null;
  }

  if (!adminClient) {
    adminClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return adminClient;
}
