// Upload a new document (admin only).
// Accepts multipart/form-data with fields:
//   - file: the binary
//   - title: string
//   - summary: string (optional)
//   - categoryId: string (optional)
//   - tags: string (optional, comma-separated)
//   - status: 'draft' | 'published' (default 'draft')

import { NextResponse, type NextRequest } from 'next/server';

import { recordAudit } from '@/lib/audit/log';
import { requireAdmin } from '@/lib/auth/session';
import { createServiceClient } from '@/lib/supabase/service';
import type { FileType, Lang } from '@/lib/supabase/types';
import { slugify } from '@/lib/utils/format';

const ALLOWED_MIME_TO_TYPE: Record<string, FileType> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-excel': 'xlsx',
  'application/msword': 'docx',
  'text/markdown': 'md',
  'text/plain': 'txt',
};

const EXT_TO_TYPE: Record<string, FileType> = {
  pdf: 'pdf',
  docx: 'docx',
  xlsx: 'xlsx',
  md: 'md',
  markdown: 'md',
  txt: 'txt',
};

function detectFileType(file: File): FileType | null {
  const fromMime = ALLOWED_MIME_TO_TYPE[file.type];
  if (fromMime) return fromMime;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return EXT_TO_TYPE[ext] ?? null;
}

export async function POST(request: NextRequest) {
  const user = await requireAdmin();

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file');
  const title = String(formData.get('title') ?? '').trim();
  const summary = String(formData.get('summary') ?? '').trim() || null;
  const categoryId = String(formData.get('categoryId') ?? '').trim() || null;
  const tagsRaw = String(formData.get('tags') ?? '').trim();
  const status = (String(formData.get('status') ?? 'draft') === 'published' ? 'published' : 'draft') as
    | 'draft'
    | 'published';
  const sourceLang = (String(formData.get('sourceLang') ?? 'zh') === 'en' ? 'en' : 'zh') as Lang;

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing file' }, { status: 400 });
  }
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 });
  }

  const fileType = detectFileType(file);
  if (!fileType) {
    return NextResponse.json(
      { error: 'Unsupported file type. Allowed: PDF, Word, Excel, Markdown, plain text.' },
      { status: 400 }
    );
  }

  const supabase = createServiceClient();

  // Create the document row first to get an ID.
  const slug = `${slugify(title) || 'untitled'}-${Date.now().toString(36)}`;
  const tags = tagsRaw
    ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean)
    : [];

  const { data: doc, error: insertError } = await supabase
    .from('documents')
    .insert({
      title,
      slug,
      summary,
      category_id: categoryId,
      source_lang: sourceLang,
      file_path: '', // placeholder; updated after upload
      file_type: fileType,
      file_size: file.size,
      status,
      tags,
      uploaded_by: user.id,
    })
    .select('*')
    .single();

  if (insertError || !doc) {
    console.error('[upload] insert failed:', insertError);
    return NextResponse.json(
      { error: insertError?.message ?? 'Insert failed' },
      { status: 500 }
    );
  }

  // Upload to Storage.
  const filePath = `${doc.id}/${file.name}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(filePath, buffer, {
      contentType: file.type || 'application/octet-stream',
      upsert: true,
    });

  if (uploadError) {
    console.error('[upload] storage failed:', uploadError);
    // Best-effort rollback.
    await supabase.from('documents').delete().eq('id', doc.id);
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  // Update file_path.
  const { error: updateError } = await supabase
    .from('documents')
    .update({ file_path: filePath })
    .eq('id', doc.id);

  if (updateError) {
    console.error('[upload] update file_path failed:', updateError);
  }

  // Insert initial version.
  await supabase.from('document_versions').insert({
    document_id: doc.id,
    version_no: 1,
    file_path: filePath,
    file_size: file.size,
    change_note: 'Initial upload',
    created_by: user.id,
  });

  await recordAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'document.create',
    targetType: 'document',
    targetId: doc.id,
    targetLabel: title,
    metadata: { file_type: fileType, file_size: file.size, status },
  });

  return NextResponse.json({ ok: true, id: doc.id });
}
