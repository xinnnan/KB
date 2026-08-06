import Link from 'next/link';
import { Plus } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LinkButton } from '@/components/ui/link-button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getCategories } from '@/lib/data/categories';
import { getDocuments } from '@/lib/data/documents';
import { requireUser } from '@/lib/auth/session';
import { formatFileSize } from '@/lib/utils/format';

interface DocumentsPageProps {
  searchParams: Promise<{ category?: string; status?: string; q?: string; page?: string }>;
}

export default async function DocumentsPage({ searchParams }: DocumentsPageProps) {
  const user = await requireUser();
  const params = await searchParams;
  const categories = await getCategories();

  const filters: Parameters<typeof getDocuments>[0] = {
    limit: 24,
    offset: ((Number(params.page) || 1) - 1) * 24,
  };
  if (params.category && params.category !== 'all') filters.categoryId = params.category;
  if (params.status && params.status !== 'all') {
    filters.status = params.status as 'draft' | 'published' | 'archived';
  }
  if (params.q) filters.search = params.q;

  const { rows: documents, total } = await getDocuments(filters);
  const totalPages = Math.max(1, Math.ceil(total / 24));

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">所有文档</h1>
          <p className="text-sm text-muted-foreground mt-1">共 {total} 篇</p>
        </div>
        {user.role === 'admin' ? (
          <LinkButton href="/documents/new">
            <Plus className="mr-2 h-4 w-4" />
            上传文档
          </LinkButton>
        ) : null}
      </div>

      <form className="flex flex-wrap gap-3" method="get">
        <Select name="category" defaultValue={params.category ?? 'all'}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="分类" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">所有分类</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name_zh}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {user.role === 'admin' ? (
          <Select name="status" defaultValue={params.status ?? 'all'}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">所有状态</SelectItem>
              <SelectItem value="published">已发布</SelectItem>
              <SelectItem value="draft">草稿</SelectItem>
              <SelectItem value="archived">已归档</SelectItem>
            </SelectContent>
          </Select>
        ) : null}

        <Button type="submit" variant="secondary">筛选</Button>
      </form>

      {documents.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">没有匹配的文档</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {documents.map((doc) => {
            const cat = categories.find((c) => c.id === doc.category_id);
            return (
              <Link
                key={doc.id}
                href={`/documents/${doc.id}`}
                className="block rounded-lg border p-4 hover:border-primary/40 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium truncate">{doc.title}</h3>
                      <StatusBadge status={doc.status} />
                      {cat ? (
                        <Badge variant="outline" className="text-[10px]">
                          {cat.name_zh}
                        </Badge>
                      ) : null}
                    </div>
                    {doc.summary ? (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {doc.summary}
                      </p>
                    ) : null}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{doc.file_type.toUpperCase()}</span>
                      <span>{formatFileSize(doc.file_size)}</span>
                      {doc.page_count ? <span>{doc.page_count} 页</span> : null}
                      <span>更新于 {new Date(doc.updated_at).toLocaleDateString('zh-CN')}</span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const sp = new URLSearchParams();
            if (params.category) sp.set('category', params.category);
            if (params.status) sp.set('status', params.status);
            if (params.q) sp.set('q', params.q);
            sp.set('page', String(p));
            return (
              <LinkButton
                key={p}
                href={`/documents?${sp.toString()}`}
                variant={p === Number(params.page ?? 1) ? 'default' : 'outline'}
                size="sm"
              >
                {p}
              </LinkButton>
            );
          })}
        </div>
      ) : null}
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
  return <Badge variant={variant} className="text-[10px]">{label}</Badge>;
}
