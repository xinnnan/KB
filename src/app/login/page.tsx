import { LoginForm } from './login-form';

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = params.next ?? '/';
  const error = params.error;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-4">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border bg-card p-8 shadow-sm">
          <div className="flex flex-col items-center gap-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground font-semibold text-lg">
              KB
            </div>
            <div className="text-center space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight">Droplet KB</h1>
              <p className="text-sm text-muted-foreground">Droplet AI 内部知识库</p>
            </div>

            {error ? (
              <div className="w-full rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {decodeURIComponent(error)}
              </div>
            ) : null}

            <LoginForm nextPath={nextPath} />

            <p className="text-xs text-muted-foreground text-center">
              仅限公司邮箱 (@dropletai.services) 登录
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
