import { NextResponse } from 'next/server';
import { FunnelEventPayloadSchema } from '@/lib/analytics/funnelSchema';
import { recordServerFunnelEvent } from '@/lib/analytics/funnelServer';

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = FunnelEventPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_EVENT_PAYLOAD' },
        { status: 400 }
      );
    }

    const result = await recordServerFunnelEvent(parsed.data);
    return NextResponse.json({
      ok: true,
      recorded: result.recorded,
    });
  } catch {
    return NextResponse.json({ ok: true, recorded: false });
  }
}
