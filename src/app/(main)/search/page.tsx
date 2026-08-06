import Link from 'next/link';
import { Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getDocuments } from '@/lib/data/documents';
import { formatDate, formatFileSize } from '@/lib/utils/format';

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const q = (params.q ?? '').trim();
  const { rows: docs, total } = q
    ? await getDocuments({ search: q, limit: 50 })
    : { rows: [], total: 0 };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">搜索</h1>
        <p className="text-sm text-muted-foreground mt-1">
          基于 Postgres 全文搜索，支持中英文混合查询
        </p>
      </div>

      <form action="/search" method="get" className="flex gap-2">
        <Input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="输入关键词…"
          className="flex-1"
        />
        <Button type="submit">
          <Search className="mr-2 h-4 w-4" />
          搜索
        </Button>
      </form>

      {q ? (
        <p className="text-sm text-muted-foreground">
          关键词 <span className="font-medium text-foreground">&ldquo;{q}&rdquo;</span> · 命中 {total} 条
        </p>
      ) : null}

      {q && docs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            没有找到匹配的文档
          </CardContent>
        </Card>
      ) : null}

      {docs.length > 0 ? (
        <div className="space-y-3">
          {docs.map((doc) => (
            <Link
              key={doc.id}
              href={`/documents/${doc.id}`}
              className="block rounded-lg border p-4 hover:border-primary/40 hover:bg-muted/30 transition-colors"
            >
              <h3 className="font-medium">{doc.title}</h3>
              {doc.summary ? (
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                  {doc.summary}
                </p>
              ) : null}
              <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                <Badge variant="outline" className="text-[10px]">
                  {doc.file_type.toUpperCase()}
                </Badge>
                <span>{formatFileSize(doc.file_size)}</span>
                <span>{formatDate(doc.updated_at)}</span>
                {doc.tags.slice(0, 3).map((t) => (
                  <Badge key={t} variant="secondary" className="text-[10px]">
                    {t}
                  </Badge>
                ))}
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
