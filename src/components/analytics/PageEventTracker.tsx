'use client';

import { useEffect, useRef } from 'react';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';
import type { FunnelEventName } from '@/lib/analytics/funnelSchema';

export default function PageEventTracker({
  eventName,
  meta,
}: {
  eventName: FunnelEventName;
  meta?: Record<string, string | number | boolean | null>;
}) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    trackFunnelEvent(eventName, meta);
  }, [eventName, meta]);

  return null;
}
