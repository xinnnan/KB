'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Edit, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import type { Database } from '@/lib/supabase/types';

type Category = Database['public']['Tables']['categories']['Row'];

interface CategoryManagerProps {
  initialCategories: Category[];
}

const ICON_OPTIONS = [
  'briefcase',
  'package',
  'lightbulb',
  'code',
  'book-open',
  'folder',
  'star',
  'wrench',
  'shield',
];

export function CategoryManager({ initialCategories }: CategoryManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确认删除分类"${name}"？该分类下的文档将变成"无分类"。`)) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? 'Delete failed');
        }
        toast.success('已删除');
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : '删除失败');
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setCreating(true)} disabled={creating}>
          <Plus className="mr-2 h-4 w-4" />
          新建分类
        </Button>
      </div>

      {creating ? (
        <CategoryForm
          onCancel={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            router.refresh();
          }}
        />
      ) : null}

      <div className="divide-y rounded-lg border">
        {initialCategories.map((cat) =>
          editing === cat.id ? (
            <div key={cat.id} className="p-4 bg-muted/30">
              <CategoryForm
                category={cat}
                onCancel={() => setEditing(null)}
                onSaved={() => {
                  setEditing(null);
                  router.refresh();
                }}
              />
            </div>
          ) : (
            <div key={cat.id} className="flex items-center gap-3 p-4">
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{cat.name_zh}</span>
                  <span className="text-xs text-muted-foreground">/ {cat.name_en}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {cat.slug}
                  </Badge>
                  {cat.icon ? (
                    <Badge variant="secondary" className="text-[10px]">
                      {cat.icon}
                    </Badge>
                  ) : null}
                </div>
                {cat.description ? (
                  <p className="text-sm text-muted-foreground line-clamp-1">
                    {cat.description}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setEditing(cat.id)}
                  disabled={isPending}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(cat.id, cat.name_zh)}
                  disabled={isPending}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

interface CategoryFormProps {
  category?: Category;
  onCancel: () => void;
  onSaved: () => void;
}

function CategoryForm({ category, onCancel, onSaved }: CategoryFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const isEdit = !!category;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const payload = {
      slug: String(formData.get('slug') ?? '').trim(),
      name_zh: String(formData.get('name_zh') ?? '').trim(),
      name_en: String(formData.get('name_en') ?? '').trim(),
      description: String(formData.get('description') ?? '').trim() || null,
      icon: String(formData.get('icon') ?? '').trim() || null,
      sort_order: Number(formData.get('sort_order') ?? 0),
    };

    try {
      const url = isEdit ? `/api/admin/categories/${category.id}` : '/api/admin/categories';
      const method = isEdit ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Save failed');
      }
      toast.success(isEdit ? '已更新' : '已创建');
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="name_zh">中文名 *</Label>
          <Input
            id="name_zh"
            name="name_zh"
            defaultValue={category?.name_zh}
            required
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="name_en">English *</Label>
          <Input
            id="name_en"
            name="name_en"
            defaultValue={category?.name_en}
            required
            className="mt-1"
          />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label htmlFor="slug">Slug *</Label>
          <Input
            id="slug"
            name="slug"
            defaultValue={category?.slug}
            required
            pattern="[a-z0-9-]+"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="icon">图标</Label>
          <select
            id="icon"
            name="icon"
            defaultValue={category?.icon ?? ''}
            className="mt-1 w-full h-9 rounded-md border bg-background px-2 text-sm"
          >
            <option value="">无</option>
            {ICON_OPTIONS.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="sort_order">排序</Label>
          <Input
            id="sort_order"
            name="sort_order"
            type="number"
            defaultValue={category?.sort_order ?? 0}
            className="mt-1"
          />
        </div>
      </div>
      <div>
        <Label htmlFor="description">描述</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={category?.description ?? ''}
          rows={2}
          className="mt-1"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          <X className="mr-1 h-4 w-4" />
          取消
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          保存
        </Button>
      </div>
    </form>
  );
}
