'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Key, Loader2, Save, Trash2, Zap, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import type { ConfigKey } from '@/lib/config/loader';
import { formatDateTime } from '@/lib/utils/format';

interface ApiKeyCardProps {
  configKey: ConfigKey;
  source: 'db' | 'env' | 'none';
  hasValue: boolean;
  updatedAt: string | null;
  description: string;
}

const LABEL_MAP: Record<ConfigKey, { name: string; placeholder: string }> = {
  openai_api_key: {
    name: 'OpenAI API Key',
    placeholder: 'sk-...',
  },
  minimax_api_key: {
    name: 'MiniMax API Key',
    placeholder: 'sk-cp-...',
  },
};

export function ApiKeyCard({
  configKey,
  source,
  hasValue,
  updatedAt,
  description,
}: ApiKeyCardProps) {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [isPending, startTransition] = useTransition();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const meta = LABEL_MAP[configKey];

  const handleSave = async () => {
    if (!value.trim()) {
      toast.error('请输入 API Key');
      return;
    }
    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key: configKey, value: value.trim() }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? 'Save failed');
        }
        toast.success('已保存');
        setValue('');
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : '保存失败');
      }
    });
  };

  const handleDelete = async () => {
    if (!confirm('确认删除？删除后将 fallback 到环境变量。')) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/config?key=${configKey}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Delete failed');
        toast.success('已删除');
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : '删除失败');
      }
    });
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`/api/admin/config/test?key=${configKey}`);
      const data = (await res.json()) as { ok: boolean; message: string };
      setTestResult(data);
    } catch (err) {
      setTestResult({ ok: false, message: err instanceof Error ? err.message : 'Test failed' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <Key className="h-4 w-4" />
              {meta.name}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <div className="flex flex-col items-end gap-1">
            {hasValue ? (
              <Badge variant="default" className="text-[10px]">
                已配置
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[10px]">
                未配置
              </Badge>
            )}
            <span className="text-[10px] text-muted-foreground">
              来源：{source === 'db' ? '数据库' : source === 'env' ? '环境变量' : '无'}
              {updatedAt ? ` · ${formatDateTime(updatedAt)}` : ''}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <div className="flex-1">
            <Label htmlFor={`key-${configKey}`} className="sr-only">
              {meta.name}
            </Label>
            <Input
              id={`key-${configKey}`}
              type="password"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={hasValue ? '输入新值以替换' : meta.placeholder}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <Button onClick={handleSave} disabled={isPending || !value.trim()}>
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            保存
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleTest} disabled={testing || !hasValue}>
            {testing ? <Loader2 className="mr-2 h-3 w-3 animate-spin" /> : <Zap className="mr-2 h-3 w-3" />}
            测试连接
          </Button>
          {source === 'db' ? (
            <Button variant="ghost" size="sm" onClick={handleDelete} disabled={isPending}>
              <Trash2 className="mr-2 h-3 w-3" />
              删除配置
            </Button>
          ) : null}
        </div>

        {testResult ? (
          <Alert variant={testResult.ok ? 'default' : 'destructive'}>
            {testResult.ok ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            <AlertTitle>{testResult.ok ? '连接成功' : '连接失败'}</AlertTitle>
            <AlertDescription className="text-xs">{testResult.message}</AlertDescription>
          </Alert>
        ) : null}

        <p className="text-xs text-muted-foreground">
          ⚠️ 为安全起见，此处只能替换 Key 不能查看原值。明文 Key 不会显示在 UI 上。
        </p>
      </CardContent>
    </Card>
  );
}
