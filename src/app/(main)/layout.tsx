// Main authenticated app layout — sidebar + topnav + content.

import { redirect } from 'next/navigation';
import Link from 'next/link';

import { Sidebar } from '@/components/layout/sidebar';
import { Topnav } from '@/components/layout/topnav';
import { getCurrentUser } from '@/lib/auth/session';

export default async function MainLayout({ children }: LayoutProps<'/'>) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="hidden md:flex md:w-64 md:flex-col border-r bg-muted/30">
        <div className="flex h-14 items-center border-b px-4">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground text-xs">
              KB
            </div>
            <span>Droplet KB</span>
          </Link>
        </div>
        <Sidebar role={user.role} />
      </aside>
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topnav user={user} />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
