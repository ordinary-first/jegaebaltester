'use client';

import type { FunnelEventName } from './funnelSchema';

declare global {
  interface Window {
    gtag?: (command: string, eventName: string, params?: Record<string, unknown>) => void;
  }
}

const SESSION_KEY = 'mtj_anon_sid';
const UTM_KEY = 'mtj_utm_source';

function getOrCreateAnonSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return `sid_${Date.now().toString(36)}`;
  }
}

function getUtmSource(): string | undefined {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('utm_source')?.trim();
    if (fromQuery) {
      window.sessionStorage.setItem(UTM_KEY, fromQuery.slice(0, 80));
      return fromQuery.slice(0, 80);
    }
    const stored = window.sessionStorage.getItem(UTM_KEY)?.trim();
    return stored || undefined;
  } catch {
    return undefined;
  }
}

function getReferrerHost(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const refUrl = new URL(document.referrer);
    if (refUrl.host === window.location.host) return undefined;
    return refUrl.host.slice(0, 120);
  } catch {
    return undefined;
  }
}

export function trackFunnelEvent(
  eventName: FunnelEventName,
  meta?: Record<string, string | number | boolean | null>
): void {
  if (typeof window === 'undefined') return;

  try {
    const payload = {
      eventName,
      sessionId: getOrCreateAnonSessionId(),
      path: window.location.pathname.slice(0, 200),
      referrerHost: getReferrerHost(),
      utmSource: getUtmSource(),
      meta: meta ?? {},
    };

    // GA4가 연동된 경우 동일 이벤트명 브리지 전송
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, {
        ...(meta ?? {}),
        page_path: payload.path,
      });
    }

    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      const sent = navigator.sendBeacon('/api/analytics/event', blob);
      if (sent) return;
    }

    void fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // 계측 오류는 절대 사용자 흐름을 방해하지 않는다
  }
}
