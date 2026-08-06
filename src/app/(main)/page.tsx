// Home / dashboard.

import Link from 'next/link';
import { FileText, FolderTree, Sparkles, Upload } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { LinkButton } from '@/components/ui/link-button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories } from '@/lib/data/categories';
import { getDocumentStats, getRecentDocuments } from '@/lib/data/documents';
import { requireUser } from '@/lib/auth/session';

export default async function HomePage() {
  const user = await requireUser();
  const [stats, recent, categories] = await Promise.all([
    getDocumentStats(),
    getRecentDocuments(8),
    getCategories(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6 md:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          你好，{user.fullName ?? user.email.split('@')[0]} 👋
        </h1>
        <p className="text-sm text-muted-foreground">
          Droplet AI 内部知识库 · 共 {stats.total} 篇文档
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="已发布" value={stats.published} />
        <StatCard label="草稿" value={stats.draft} />
        <StatCard label="已归档" value={stats.archived} />
        <StatCard label="分类数" value={categories.length} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">最近更新</CardTitle>
              <CardDescription>团队最近添加或修改的文档</CardDescription>
            </div>
            <LinkButton href="/documents" variant="ghost" size="sm">
              查看全部 →
            </LinkButton>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="还没有文档"
                description={user.role === 'admin' ? '上传第一篇文档开始' : '管理员稍后会发布文档'}
              />
            ) : (
              <ul className="divide-y">
                {recent.map((doc) => (
                  <li key={doc.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/documents/${doc.id}`}
                      className="flex items-center justify-between gap-4 hover:underline"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{doc.title}</span>
                          <StatusBadge status={doc.status} />
                        </div>
                        {doc.summary ? (
                          <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">
                            {doc.summary}
                          </p>
                        ) : null}
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {new Date(doc.updated_at).toLocaleDateString('zh-CN')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {user.role === 'admin' ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  快速操作
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <LinkButton href="/documents/new" className="w-full justify-start">
                  <Upload className="mr-2 h-4 w-4" />
                  上传新文档
                </LinkButton>
                <LinkButton href="/admin/settings" variant="outline" className="w-full justify-start">
                  <FolderTree className="mr-2 h-4 w-4" />
                  管理 API Key
                </LinkButton>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">分类导航</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/categories/${c.slug}`}
                  className="block text-sm hover:underline"
                >
                  {c.name_zh}
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="text-3xl font-semibold tracking-tight">{value}</div>
        <div className="text-sm text-muted-foreground mt-1">{label}</div>
      </CardContent>
    </Card>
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

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Icon className="h-10 w-10 text-muted-foreground/50" />
      <p className="mt-3 text-sm font-medium">{title}</p>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </div>
  );
}
