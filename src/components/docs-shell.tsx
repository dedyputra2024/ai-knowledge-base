'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import type { Category, DocArticle } from '@/lib/types';
import { DocSidebar } from '@/components/doc-sidebar';
import { Button } from '@/components/ui/button';

interface DocsShellProps {
  categories: Category[];
  articles: DocArticle[];
  children: React.ReactNode;
}

export function DocsShell({ categories, articles, children }: DocsShellProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const handler = () => setMobileOpen((prev) => !prev);
    window.addEventListener('apexdocs:toggle-mobile-docs', handler);
    return () => window.removeEventListener('apexdocs:toggle-mobile-docs', handler);
  }, []);

  return (
    <div className="mx-auto flex max-w-7xl gap-8 px-4 py-8 sm:px-6">
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-20 hidden h-[calc(100vh-6rem)] w-64 shrink-0 overflow-y-auto pr-4 lg:block">
        <DocSidebar categories={categories} articles={articles} />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col border-r border-border bg-background p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <span className="text-sm font-semibold">Documentation</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <DocSidebar
                categories={categories}
                articles={articles}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
          </aside>
        </div>
      )}

      {/* Center + Right TOC Content Area */}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
