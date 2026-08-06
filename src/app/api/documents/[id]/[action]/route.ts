// Generic document status action route (publish / archive / restore / delete).

import { NextResponse, type NextRequest } from 'next/server';

import { recordAudit } from '@/lib/audit/log';
import { requireAdmin } from '@/lib/auth/session';
import { getDocumentById } from '@/lib/data/documents';
import { createServiceClient } from '@/lib/supabase/service';
import type { DocumentStatus } from '@/lib/supabase/types';

const ALLOWED_ACTIONS = ['publish', 'archive', 'restore', 'delete'] as const;
type Action = (typeof ALLOWED_ACTIONS)[number];

const ACTION_TO_STATUS: Partial<Record<Action, DocumentStatus>> = {
  publish: 'published',
  archive: 'archived',
  restore: 'draft',
};

const ACTION_AUDIT: Record<Action, string> = {
  publish: 'document.publish',
  archive: 'document.archive',
  restore: 'document.restore',
  delete: 'document.delete',
};

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; action: string }> }
) {
  const { id, action } = await params;
  if (!ALLOWED_ACTIONS.includes(action as Action)) {
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  }
  const act = action as Action;

  const user = await requireAdmin();

  const doc = await getDocumentById(id);
  if (!doc) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const supabase = createServiceClient();

  if (act === 'delete') {
    // Remove storage file first, then DB row.
    await supabase.storage.from('documents').remove([doc.file_path]);
    const { error } = await supabase.from('documents').delete().eq('id', doc.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const newStatus = ACTION_TO_STATUS[act];
    if (!newStatus) {
      return NextResponse.json({ error: 'Action has no target status' }, { status: 400 });
    }
    const { error } = await supabase
      .from('documents')
      .update({ status: newStatus })
      .eq('id', doc.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: ACTION_AUDIT[act],
    targetType: 'document',
    targetId: doc.id,
    targetLabel: doc.title,
    metadata: { from: doc.status, to: ACTION_TO_STATUS[act] ?? null },
  });

  return NextResponse.json({ ok: true });
}
