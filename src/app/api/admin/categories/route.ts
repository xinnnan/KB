// Admin categories CRUD — create + list.

import { NextResponse, type NextRequest } from 'next/server';

import { recordAudit } from '@/lib/audit/log';
import { requireAdmin } from '@/lib/auth/session';
import { createServiceClient } from '@/lib/supabase/service';
import type { Database } from '@/lib/supabase/types';

type Insert = Database['public']['Tables']['categories']['Insert'];

const ICON_PATTERN = /^[a-z0-9_-]+$|^$/;
const SLUG_PATTERN = /^[a-z0-9-]+$/;

export async function POST(request: NextRequest) {
  const user = await requireAdmin();
  let body: Partial<Insert>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.slug || !body.name_zh || !body.name_en) {
    return NextResponse.json({ error: 'slug, name_zh, name_en are required' }, { status: 400 });
  }
  if (!SLUG_PATTERN.test(body.slug)) {
    return NextResponse.json({ error: 'slug must be lowercase letters, numbers, hyphens' }, { status: 400 });
  }
  if (body.icon && !ICON_PATTERN.test(body.icon)) {
    return NextResponse.json({ error: 'icon must be lowercase letters or hyphens' }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('categories')
    .insert({
      slug: body.slug,
      name_zh: body.name_zh,
      name_en: body.name_en,
      description: body.description ?? null,
      icon: body.icon ?? null,
      parent_id: body.parent_id ?? null,
      sort_order: body.sort_order ?? 0,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'category.create',
    targetType: 'category',
    targetId: data.id,
    targetLabel: data.name_zh,
  });

  return NextResponse.json({ ok: true, category: data });
}
