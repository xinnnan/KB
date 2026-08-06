import { redirect } from 'next/navigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/lib/auth/session';
import { getAllCategories } from '@/lib/data/categories';
import { CategoryManager } from './category-manager';

export default async function AdminCategoriesPage() {
  const user = await requireUser();
  if (user.role !== 'admin') redirect('/');

  const categories = await getAllCategories();

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">分类管理</h1>
        <p className="text-sm text-muted-foreground mt-1">
          管理文档分类的层级结构、显示顺序和图标
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">所有分类</CardTitle>
          <CardDescription>拖拽行调整显示顺序，编辑图标和文案</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryManager initialCategories={categories} />
        </CardContent>
      </Card>
    </div>
  );
}
