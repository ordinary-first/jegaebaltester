import { NextResponse } from 'next/server';
import { z } from 'zod';
import { executeFreeLookup } from '@/lib/external/lookupService';

const LookupRequestSchema = z.object({
  address: z.string().min(2, '서울특별시 주소를 입력해 주세요.').max(200),
  unitName: z.string().max(50).optional().default(''),
  simulateHubTimeout: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = LookupRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? '입력값이 올바르지 않습니다.',
        },
        { status: 400 }
      );
    }

    const result = await executeFreeLookup(parsed.data);
    return NextResponse.json(result.body, { status: result.status });
  } catch {
    return NextResponse.json(
      {
        error: 'LOOKUP_INTERNAL_ERROR',
        message: '1차 구역 조회 중 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      },
      { status: 500 }
    );
  }
}
