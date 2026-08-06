// Admin category PATCH + DELETE.

import { NextResponse, type NextRequest } from 'next/server';

import { recordAudit } from '@/lib/audit/log';
import { requireAdmin } from '@/lib/auth/session';
import { createServiceClient } from '@/lib/supabase/service';
import type { Database } from '@/lib/supabase/types';

type Update = Database['public']['Tables']['categories']['Update'];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAdmin();
  const { id } = await params;
  let body: Update;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('categories')
    .update(body)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'category.update',
    targetType: 'category',
    targetId: data.id,
    targetLabel: data.name_zh,
  });

  return NextResponse.json({ ok: true, category: data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAdmin();
  const { id } = await params;

  const supabase = createServiceClient();

  // Fetch name for audit.
  const { data: cat } = await supabase
    .from('categories')
    .select('id, name_zh')
    .eq('id', id)
    .maybeSingle();

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'category.delete',
    targetType: 'category',
    targetId: id,
    targetLabel: cat?.name_zh ?? id,
  });

  return NextResponse.json({ ok: true });
}
