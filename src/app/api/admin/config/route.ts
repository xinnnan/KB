// Admin config management — set / delete API keys in system_config.

import { NextResponse, type NextRequest } from 'next/server';

import { recordAudit } from '@/lib/audit/log';
import { requireAdmin } from '@/lib/auth/session';
import type { ConfigKey } from '@/lib/config/loader';
import { encrypt } from '@/lib/config/encryption';
import { createServiceClient } from '@/lib/supabase/service';

const VALID_KEYS: ConfigKey[] = ['openai_api_key', 'minimax_api_key'];

function isValidKey(key: string): key is ConfigKey {
  return (VALID_KEYS as string[]).includes(key);
}

export async function POST(request: NextRequest) {
  const user = await requireAdmin();

  let body: { key?: string; value?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.key || !isValidKey(body.key)) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
  }
  if (!body.value || typeof body.value !== 'string' || body.value.trim().length === 0) {
    return NextResponse.json({ error: 'value is required' }, { status: 400 });
  }

  const enc = encrypt(body.value);
  const supabase = createServiceClient();

  const { error } = await supabase.from('system_config').upsert(
    {
      key: body.key,
      value_encrypted: enc.value,
      iv: enc.iv,
      auth_tag: enc.authTag,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'config.update',
    targetType: 'config',
    targetId: null,
    targetLabel: body.key,
    metadata: { source: 'admin_settings' },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const user = await requireAdmin();
  const key = request.nextUrl.searchParams.get('key');
  if (!key || !isValidKey(key)) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { error } = await supabase.from('system_config').delete().eq('key', key);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'config.delete',
    targetType: 'config',
    targetId: null,
    targetLabel: key,
  });

  return NextResponse.json({ ok: true });
}
