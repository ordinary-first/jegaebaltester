import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  FUNNEL_EVENT_NAMES,
  sanitizeFunnelMeta,
  type FunnelEventName,
} from './funnelSchema';

export interface ServerFunnelEventInput {
  eventName: FunnelEventName;
  sessionId?: string;
  path?: string;
  referrerHost?: string;
  utmSource?: string;
  meta?: Record<string, string | number | boolean | null>;
}

export async function recordServerFunnelEvent(
  input: ServerFunnelEventInput
): Promise<{ recorded: boolean }> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return { recorded: false };
  }

  try {
    const { error } = await supabase.from('funnel_events').insert({
      event_name: input.eventName,
      session_id: input.sessionId?.slice(0, 64) ?? null,
      path: input.path?.slice(0, 200) ?? null,
      referrer_host: input.referrerHost?.slice(0, 120) ?? null,
      utm_source: input.utmSource?.slice(0, 80) ?? null,
      meta_json: sanitizeFunnelMeta(input.meta),
    });

    return { recorded: !error };
  } catch {
    return { recorded: false };
  }
}

export interface FunnelWindowSummary {
  counts: Record<FunnelEventName, number>;
  lookupBreakdown: { direct: number; sampleChip: number };
  checkoutBreakdown: { single29k: number; pack3_59k: number };
  topSources: Array<{ source: string; count: number }>;
  totalEvents: number;
}

export interface AdminFunnelSummary {
  last7Days: FunnelWindowSummary;
  last30Days: FunnelWindowSummary;
}

function emptyCounts(): Record<FunnelEventName, number> {
  return {
    landing_view: 0,
    free_lookup_submit: 0,
    sample_report_view: 0,
    inspect_start_view: 0,
    pdf_upload_masked: 0,
    checkout_click: 0,
    payment_complete: 0,
    report_pdf_print_or_copy: 0,
  };
}

function emptyWindow(): FunnelWindowSummary {
  return {
    counts: emptyCounts(),
    lookupBreakdown: { direct: 0, sampleChip: 0 },
    checkoutBreakdown: { single29k: 0, pack3_59k: 0 },
    topSources: [],
    totalEvents: 0,
  };
}

interface FunnelRow {
  event_name: string;
  referrer_host: string | null;
  utm_source: string | null;
  meta_json: Record<string, unknown> | null;
  created_at: string;
}

function aggregateWindow(rows: FunnelRow[]): FunnelWindowSummary {
  const counts = emptyCounts();
  let direct = 0;
  let sampleChip = 0;
  let single29k = 0;
  let pack3_59k = 0;
  const sourceMap = new Map<string, number>();

  for (const row of rows) {
    if ((FUNNEL_EVENT_NAMES as readonly string[]).includes(row.event_name)) {
      counts[row.event_name as FunnelEventName] += 1;
    }

    const meta = row.meta_json ?? {};
    if (row.event_name === 'free_lookup_submit') {
      if (meta.mode === 'sample_chip') sampleChip += 1;
      else direct += 1;
    }

    if (row.event_name === 'checkout_click') {
      if (meta.planType === 'SINGLE_29K') single29k += 1;
      else if (meta.planType === 'PACK3_59K') pack3_59k += 1;
    }

    if (row.event_name === 'landing_view') {
      const src = row.utm_source || row.referrer_host || '직접 유입';
      sourceMap.set(src, (sourceMap.get(src) ?? 0) + 1);
    }
  }

  const topSources = [...sourceMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([source, count]) => ({ source, count }));

  return {
    counts,
    lookupBreakdown: { direct, sampleChip },
    checkoutBreakdown: { single29k, pack3_59k },
    topSources,
    totalEvents: rows.length,
  };
}

export async function getAdminFunnelSummary(): Promise<AdminFunnelSummary> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return {
      last7Days: emptyWindow(),
      last30Days: emptyWindow(),
    };
  }

  try {
    const now = Date.now();
    const thirtyDaysAgoIso = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();
    const sevenDaysAgoMs = now - 7 * 24 * 60 * 60 * 1000;

    const { data, error } = await supabase
      .from('funnel_events')
      .select('event_name, referrer_host, utm_source, meta_json, created_at')
      .gte('created_at', thirtyDaysAgoIso)
      .order('created_at', { ascending: false })
      .limit(5000);

    if (error || !data) {
      return {
        last7Days: emptyWindow(),
        last30Days: emptyWindow(),
      };
    }

    const rows30 = data as FunnelRow[];
    const rows7 = rows30.filter((r) => new Date(r.created_at).getTime() >= sevenDaysAgoMs);

    return {
      last7Days: aggregateWindow(rows7),
      last30Days: aggregateWindow(rows30),
    };
  } catch {
    return {
      last7Days: emptyWindow(),
      last30Days: emptyWindow(),
    };
  }
}
