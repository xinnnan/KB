import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { getCategories, getCategoryBySlug } from '@/lib/data/categories';
import { getDocuments } from '@/lib/data/documents';
import { formatDate, formatFileSize } from '@/lib/utils/format';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [{ rows: docs }, allCategories] = await Promise.all([
    getDocuments({ categoryId: category.id, limit: 100 }),
    getCategories(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 md:p-8">
      <div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/documents" className="hover:underline">所有文档</Link>
          <span>/</span>
          <span>{category.name_zh}</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">{category.name_zh}</h1>
        {category.description ? (
          <p className="text-sm text-muted-foreground mt-1">{category.description}</p>
        ) : null}
      </div>

      {docs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            该分类下还没有文档
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {docs.map((doc) => {
            const cat = allCategories.find((c) => c.id === doc.category_id);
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
                      <span>{formatDate(doc.updated_at)}</span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
