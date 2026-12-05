'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Menu, MessageSquareText, Search } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';

interface NavbarProps {
  onOpenSearch: () => void;
  onOpenAI: () => void;
  onOpenMobileMenu?: () => void;
  showMobileMenu?: boolean;
}

const NAV_LINKS = [
  { href: '/docs', label: 'Docs' },
  { href: '/architecture', label: 'Playground' },
  { href: '/studio', label: 'Studio' },
];

export function Navbar({
  onOpenSearch,
  onOpenAI,
  onOpenMobileMenu,
  showMobileMenu,
}: NavbarProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {showMobileMenu && onOpenMobileMenu && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onOpenMobileMenu}
              aria-label="Toggle documentation menu"
              className="lg:hidden"
            >
              <Menu className="size-4" />
            </Button>
          )}

          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="flex size-6 items-center justify-center rounded-md border border-border bg-foreground text-background">
              <BookOpen className="size-3.5" />
            </span>
            <span className="text-sm tracking-tight text-foreground">
              ApexDocs
            </span>
          </Link>

          <nav aria-label="Primary" className="ml-4 hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === '/docs'
                  ? pathname.startsWith('/docs')
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-md px-2.5 py-1.5 text-sm transition-colors',
                    active
                      ? 'font-medium text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden h-8 w-52 items-center justify-between rounded-md border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted sm:inline-flex"
          >
            <span className="inline-flex items-center gap-1.5">
              <Search className="size-3.5" />
              <span>Search docs...</span>
            </span>
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenSearch}
            aria-label="Open search"
            className="sm:hidden"
          >
            <Search className="size-4" />
          </Button>

          <ThemeToggle />

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onOpenAI}
            className="h-8 gap-1.5 rounded-md px-2.5 text-xs font-medium"
          >
            <MessageSquareText className="size-3.5 text-muted-foreground" />
            <span>Ask AI</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
