'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { Database } from '@/lib/supabase/types';

type Category = Database['public']['Tables']['categories']['Row'];

interface UploadFormProps {
  categories: Category[];
}

const ACCEPTED = '.pdf,.docx,.xlsx,.md,.markdown,.txt';

export function UploadForm({ categories }: UploadFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) {
      toast.error('请选择文件');
      return;
    }

    const formData = new FormData(e.currentTarget);
    formData.set('file', file);

    setLoading(true);
    try {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Upload failed: ${res.status}`);
      }
      const data = (await res.json()) as { id: string };
      toast.success('上传成功');
      router.push(`/documents/${data.id}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '上传失败');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card>
        <CardContent className="p-6 space-y-4">
          <div>
            <Label htmlFor="file">文件 *</Label>
            <div className="mt-2 flex items-center gap-3">
              <Input
                id="file"
                type="file"
                accept={ACCEPTED}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                disabled={loading}
                required
              />
            </div>
            {file ? (
              <p className="text-xs text-muted-foreground mt-2">
                {file.name} · {(file.size / 1024).toFixed(1)} KB
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="title">标题 *</Label>
            <Input
              id="title"
              name="title"
              required
              placeholder="文档标题"
              disabled={loading}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="summary">摘要</Label>
            <Textarea
              id="summary"
              name="summary"
              placeholder="一句话说明这个文档讲什么"
              rows={3}
              disabled={loading}
              className="mt-2"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="categoryId">分类</Label>
              <Select name="categoryId" disabled={loading}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="选择分类" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name_zh}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="sourceLang">原文语言</Label>
              <Select name="sourceLang" defaultValue="zh" disabled={loading}>
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="zh">中文</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="status">发布状态</Label>
              <Select name="status" defaultValue="draft" disabled={loading}>
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">保存为草稿</SelectItem>
                  <SelectItem value="published">直接发布</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="tags">标签</Label>
            <Input
              id="tags"
              name="tags"
              placeholder="逗号分隔，如：安全, SOP, Q3"
              disabled={loading}
              className="mt-2"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
          取消
        </Button>
        <Button type="submit" disabled={loading || !file}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              上传中…
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              上传
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
