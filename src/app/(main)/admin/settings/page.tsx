import { redirect } from 'next/navigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/lib/auth/session';
import { listConfigSummary } from '@/lib/config/loader';
import { ApiKeyCard } from './api-key-card';

export default async function SettingsPage() {
  const user = await requireUser();
  if (user.role !== 'admin') redirect('/');

  const configs = await listConfigSummary();

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">系统设置</h1>
        <p className="text-sm text-muted-foreground mt-1">
          管理 API Key、集成服务。这些 key 加密存储，修改后立即生效。
        </p>
      </div>

      <div className="space-y-4">
        {configs.map((cfg) => (
          <ApiKeyCard
            key={cfg.key}
            configKey={cfg.key}
            source={cfg.source}
            hasValue={cfg.hasValue}
            updatedAt={cfg.updatedAt}
            description={cfg.description}
          />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">环境变量说明</CardTitle>
          <CardDescription>
            所有 API Key 优先从系统配置读取（管理员配置）；如果未配置，会 fallback 到 Vercel 环境变量。
            紧急情况下，运维可以临时通过环境变量覆盖。
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm space-y-2 text-muted-foreground">
          <p>
            加密主密钥：<code className="text-xs">CONFIG_ENCRYPTION_KEY</code>（仅环境变量，存 32 字节 hex）
          </p>
          <p>
            允许登录域名：<code className="text-xs">NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN</code> ={' '}
            dropletai.services
          </p>
          <p>
            Admin 邮箱白名单：<code className="text-xs">ADMIN_EMAILS</code> = nathan.cao, yibo.wang,
            operation
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
