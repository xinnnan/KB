import { notFound } from 'next/navigation';
import { ArrowLeft, Download, FileText, Calendar, User as UserIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { LinkButton } from '@/components/ui/link-button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories } from '@/lib/data/categories';
import { getDocumentById } from '@/lib/data/documents';
import { requireUser } from '@/lib/auth/session';
import { createServiceClient } from '@/lib/supabase/service';
import { formatDate, formatFileSize } from '@/lib/utils/format';
import { DocumentActions } from './document-actions';

interface DocumentDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentDetailPage({ params }: DocumentDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const [doc, categories] = await Promise.all([
    getDocumentById(id),
    getCategories(),
  ]);
  if (!doc) notFound();

  const category = categories.find((c) => c.id === doc.category_id);

  // Get uploader info (via service to bypass potential RLS on profiles)
  const supabase = createServiceClient();
  const { data: uploader } = await supabase
    .from('profiles')
    .select('id, email, full_name')
    .eq('id', doc.uploaded_by)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 md:p-8">
      <div>
        <LinkButton href="/documents" variant="ghost" size="sm" className="-ml-2 mb-3">
          <ArrowLeft className="mr-1 h-4 w-4" />
          返回文档列表
        </LinkButton>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-semibold tracking-tight">{doc.title}</h1>
              <StatusBadge status={doc.status} />
            </div>
            {doc.summary ? (
              <p className="text-muted-foreground">{doc.summary}</p>
            ) : null}
          </div>

          {user.role === 'admin' ? (
            <DocumentActions
              documentId={doc.id}
              filePath={doc.file_path}
              status={doc.status}
            />
          ) : (
            <LinkButton href={`/api/documents/${doc.id}/download`}>
              <Download className="mr-2 h-4 w-4" />
              下载
            </LinkButton>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">文档信息</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <InfoItem icon={FileText} label="格式" value={doc.file_type.toUpperCase()} />
          <InfoItem icon={FileText} label="大小" value={formatFileSize(doc.file_size)} />
          <InfoItem
            icon={Calendar}
            label="更新于"
            value={formatDate(doc.updated_at)}
          />
          <InfoItem
            icon={UserIcon}
            label="上传者"
            value={uploader?.full_name ?? uploader?.email ?? '未知'}
          />
          {category ? (
            <InfoItem icon={FileText} label="分类" value={category.name_zh} />
          ) : null}
          {doc.page_count ? (
            <InfoItem icon={FileText} label="页数" value={`${doc.page_count} 页`} />
          ) : null}
          {doc.tags.length > 0 ? (
            <div className="col-span-2 md:col-span-4 flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">标签：</span>
              {doc.tags.map((t) => (
                <Badge key={t} variant="secondary" className="text-[10px]">
                  {t}
                </Badge>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div>
      <div className="text-xs text-muted-foreground flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="mt-0.5 font-medium">{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: 'draft' | 'published' | 'archived' }) {
  const map = {
    draft: { label: '草稿', variant: 'secondary' as const },
    published: { label: '已发布', variant: 'default' as const },
    archived: { label: '已归档', variant: 'outline' as const },
  };
  const { label, variant } = map[status];
  return <Badge variant={variant}>{label}</Badge>;
}
