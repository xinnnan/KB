'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, Download, Edit, MoreVertical, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LinkButton } from '@/components/ui/link-button';
import type { DocumentStatus } from '@/lib/supabase/types';

interface DocumentActionsProps {
  documentId: string;
  filePath: string;
  status: DocumentStatus;
}

export function DocumentActions({ documentId, status }: DocumentActionsProps) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loading, setLoading] = useState(false);

  const callAction = async (action: 'publish' | 'archive' | 'restore' | 'delete') => {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/${action}`, {
        method: 'POST',
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Action failed: ${res.status}`);
      }
      const labels = {
        publish: '已发布',
        archive: '已归档',
        restore: '已恢复为草稿',
        delete: '已删除',
      };
      toast.success(labels[action]);
      setConfirmDelete(false);
      router.refresh();
      if (action === 'delete') {
        router.push('/documents');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '操作失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <LinkButton href={`/api/documents/${documentId}/download`}>
          <Download className="mr-2 h-4 w-4" />
          下载
        </LinkButton>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="icon" />}>
            <MoreVertical className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuLabel>操作</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {status === 'draft' ? (
              <DropdownMenuItem onClick={() => callAction('publish')}>
                <Send className="mr-2 h-4 w-4" />
                发布
              </DropdownMenuItem>
            ) : null}
            {status === 'published' ? (
              <DropdownMenuItem onClick={() => callAction('archive')}>
                <Archive className="mr-2 h-4 w-4" />
                归档
              </DropdownMenuItem>
            ) : null}
            {status === 'archived' ? (
              <DropdownMenuItem onClick={() => callAction('restore')}>
                <Edit className="mr-2 h-4 w-4" />
                恢复为草稿
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem disabled>
              <Edit className="mr-2 h-4 w-4" />
              编辑元信息
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              删除
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除？</DialogTitle>
            <DialogDescription>
              此操作不可撤销。文档及其所有版本将从知识库中永久移除。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(false)} disabled={loading}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => callAction('delete')}
              disabled={loading}
            >
              {loading ? '删除中…' : '确认删除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
