// Download a document via a signed URL (proxied through the server).

import { NextResponse, type NextRequest } from 'next/server';

import { recordAudit } from '@/lib/audit/log';
import { getCurrentUser } from '@/lib/auth/session';
import { getDocumentById } from '@/lib/data/documents';
import { createServiceClient } from '@/lib/supabase/service';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const doc = await getDocumentById(id);
  if (!doc) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // RLS already enforces published-only for non-admins, but double-check.
  if (user.role !== 'admin' && doc.status !== 'published') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(doc.file_path, 60, { download: doc.title });

  if (error || !data) {
    console.error('[download] signed URL failed:', error);
    return NextResponse.json({ error: 'Download failed' }, { status: 500 });
  }

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'document.download',
    targetType: 'document',
    targetId: doc.id,
    targetLabel: doc.title,
  });

  return NextResponse.redirect(data.signedUrl);
}
