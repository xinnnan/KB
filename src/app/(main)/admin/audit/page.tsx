import { redirect } from 'next/navigation';
import { Activity } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { requireUser } from '@/lib/auth/session';
import { createServiceClient } from '@/lib/supabase/service';
import { formatDateTime } from '@/lib/utils/format';

interface AuditPageProps {
  searchParams: Promise<{ action?: string; actor?: string; page?: string }>;
}

const PAGE_SIZE = 50;

export default async function AuditPage({ searchParams }: AuditPageProps) {
  const user = await requireUser();
  if (user.role !== 'admin') redirect('/');

  const params = await searchParams;
  const supabase = createServiceClient();

  const page = Math.max(1, Number(params.page ?? 1));
  const offset = (page - 1) * PAGE_SIZE;

  let query = supabase
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  if (params.action) query = query.eq('action', params.action);
  if (params.actor) query = query.eq('actor_email', params.actor);

  const { data, count, error } = await query;
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6 md:p-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">审计日志</h1>
          <p className="text-sm text-muted-foreground mt-1">所有关键操作都会被记录</p>
        </div>
        <Badge variant="secondary" className="text-xs">
          共 {count ?? 0} 条
        </Badge>
      </div>

      {error ? (
        <Card>
          <CardContent className="py-6 text-sm text-destructive">加载失败: {error.message}</CardContent>
        </Card>
      ) : null}

      {data && data.length > 0 ? (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-4 py-2 font-medium">时间</th>
                <th className="px-4 py-2 font-medium">操作者</th>
                <th className="px-4 py-2 font-medium">动作</th>
                <th className="px-4 py-2 font-medium">目标</th>
                <th className="px-4 py-2 font-medium">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.map((log) => (
                <tr key={log.id} className="hover:bg-muted/30">
                  <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateTime(log.created_at)}
                  </td>
                  <td className="px-4 py-2 text-xs">{log.actor_email}</td>
                  <td className="px-4 py-2">
                    <Badge variant="outline" className="text-[10px]">
                      {log.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-2 text-xs">
                    {log.target_label ? (
                      <span className="text-foreground">{log.target_label}</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {log.ip_address ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            <Activity className="mx-auto h-8 w-8 mb-2 opacity-50" />
            还没有审计记录
          </CardContent>
        </Card>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2 text-sm">
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => Math.abs(p - page) <= 2 || p === 1 || p === totalPages)
            .map((p, idx, arr) => {
              const prev = arr[idx - 1];
              const showEllipsis = prev && p - prev > 1;
              const sp = new URLSearchParams();
              if (params.action) sp.set('action', params.action);
              if (params.actor) sp.set('actor', params.actor);
              sp.set('page', String(p));
              return (
                <span key={p} className="flex items-center gap-2">
                  {showEllipsis ? <span className="text-muted-foreground">…</span> : null}
                  <a
                    href={`/admin/audit?${sp.toString()}`}
                    className={
                      p === page
                        ? 'font-semibold underline'
                        : 'text-muted-foreground hover:underline'
                    }
                  >
                    {p}
                  </a>
                </span>
              );
            })}
        </div>
      ) : null}
    </div>
  );
}
