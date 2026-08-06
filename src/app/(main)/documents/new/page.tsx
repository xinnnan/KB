import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { LinkButton } from '@/components/ui/link-button';
import { getCategories } from '@/lib/data/categories';
import { requireAdmin } from '@/lib/auth/session';
import { UploadForm } from './upload-form';

export default async function NewDocumentPage() {
  // Admin-only page.
  const user = await requireAdmin();
  if (user.role !== 'admin') redirect('/documents');

  const categories = await getCategories();

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 md:p-8">
      <div>
        <LinkButton href="/documents" variant="ghost" size="sm" className="-ml-2 mb-3">
          <ArrowLeft className="mr-1 h-4 w-4" />
          返回文档列表
        </LinkButton>
        <h1 className="text-2xl font-semibold tracking-tight">上传新文档</h1>
        <p className="text-sm text-muted-foreground mt-1">
          支持 PDF、Word、Excel、Markdown、纯文本
        </p>
      </div>

      <UploadForm categories={categories} />
    </div>
  );
}
