'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  ChevronRight,
  Cpu,
  Rocket,
  ShieldCheck,
  Terminal,
  Webhook,
} from 'lucide-react';
import { cn } from 'cn';
import type { Category, DocArticle } from '@/lib/types';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Rocket,
  Cpu,
  Webhook,
  Terminal,
  ShieldCheck,
  BookOpen,
};

interface DocSidebarProps {
  categories: Category[];
  articles: DocArticle[];
  onNavigate?: () => void;
}

export function DocSidebar({ categories, articles, onNavigate }: DocSidebarProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Documentation Navigation" className="space-y-6">
      {categories.map((cat) => {
        const Icon = ICONS[cat.icon] ?? BookOpen;
        const catArticles = articles.filter((a) => a.category._id === cat._id);
        if (catArticles.length === 0) return null;

        return (
          <div key={cat._id} className="space-y-1.5">
            <div className="flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Icon className="size-3.5 text-indigo-500" />
              <span>{cat.title}</span>
            </div>
            <ul className="space-y-0.5">
              {catArticles.map((article) => {
                const href = `/docs/${article.slug}`;
                const active = pathname === href;
                return (
                  <li key={article._id}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      className={cn(
                        'flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition-colors',
                        active
                          ? 'bg-indigo-500/10 font-medium text-indigo-600 dark:text-indigo-400'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      <span className="truncate">{article.title}</span>
                      {active && <ChevronRight className="size-3.5 shrink-0" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
