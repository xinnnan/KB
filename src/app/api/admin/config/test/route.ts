// Test admin-config API key connectivity.

import { NextResponse, type NextRequest } from 'next/server';

import { requireAdmin } from '@/lib/auth/session';
import { testOpenAIConnection } from '@/lib/ai/openai';
import { testMinimaxConnection } from '@/lib/ai/minimax';

export async function GET(request: NextRequest) {
  await requireAdmin();
  const key = request.nextUrl.searchParams.get('key');

  if (key === 'openai_api_key') {
    const result = await testOpenAIConnection();
    return NextResponse.json(result);
  }
  if (key === 'minimax_api_key') {
    const result = await testMinimaxConnection();
    return NextResponse.json(result);
  }
  return NextResponse.json({ ok: false, message: 'Unknown key' }, { status: 400 });
}
