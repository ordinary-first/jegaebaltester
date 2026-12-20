import { NextResponse } from 'next/server';
import { handleLatpeedWebhook } from '@/lib/payment/webhookHandler';

export async function POST(req: Request) {
  const rawBody = await req.text();
  const res = await handleLatpeedWebhook(rawBody, req.headers);
  return NextResponse.json(res.body, { status: res.status });
}
