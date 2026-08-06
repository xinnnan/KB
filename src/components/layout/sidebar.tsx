import Link from 'next/link';
import { BookOpen, Briefcase, Code, FolderTree, Home, Lightbulb, Package, Search, Shield, Settings, FileText, History } from 'lucide-react';

import { getCategories } from '@/lib/data/categories';
import type { UserRole } from '@/lib/supabase/types';
import { cn } from '@/lib/utils';

interface SidebarProps {
  role: UserRole;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  briefcase: Briefcase,
  package: Package,
  lightbulb: Lightbulb,
  code: Code,
  'book-open': BookOpen,
};

export async function Sidebar({ role }: SidebarProps) {
  const categories = await getCategories();

  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6 text-sm">
      <div className="space-y-1">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <Home className="h-4 w-4" />
          首页
        </Link>
        <Link
          href="/documents"
          className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <FileText className="h-4 w-4" />
          所有文档
        </Link>
        <Link
          href="/search"
          className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <Search className="h-4 w-4" />
          搜索
        </Link>
        <Link
          href="/chat"
          className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <History className="h-4 w-4" />
          智能问答
        </Link>
      </div>

      <div>
        <div className="px-2 mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          分类
        </div>
        <div className="space-y-0.5">
          {categories.map((cat) => {
            const Icon = cat.icon ? ICON_MAP[cat.icon] ?? FolderTree : FolderTree;
            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1.5',
                  'hover:bg-accent hover:text-accent-foreground transition-colors'
                )}
              >
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1 truncate">{cat.name_zh}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {role === 'admin' && (
        <div>
          <div className="px-2 mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Shield className="h-3 w-3" />
            管理
          </div>
          <div className="space-y-0.5">
            <Link
              href="/admin/settings"
              className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <Settings className="h-4 w-4" />
              API 配置
            </Link>
            <Link
              href="/admin/categories"
              className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <FolderTree className="h-4 w-4" />
              分类管理
            </Link>
            <Link
              href="/admin/audit"
              className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <History className="h-4 w-4" />
              审计日志
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
