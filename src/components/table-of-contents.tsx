'use client';

import * as React from 'react';
import { MessageSquareText } from 'lucide-react';
import { cn } from 'cn';
import type { TocHeading } from '@/lib/toc';
import { Button } from '@/components/ui/button';

interface TableOfContentsProps {
  headings: TocHeading[];
  articleTitle: string;
}

export function TableOfContents({ headings, articleTitle }: TableOfContentsProps) {
  const [activeId, setActiveId] = React.useState<string>(headings[0]?.id ?? '');

  React.useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-80px 0px -70% 0px' },
    );

    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  const askAboutDoc = () => {
    window.dispatchEvent(
      new CustomEvent('apexdocs:open-ai', {
        detail: {
          prompt: `Summarize the key architecture details and code patterns in "${articleTitle}".`,
        },
      }),
    );
  };

  return (
    <aside className="sticky top-20 hidden w-60 shrink-0 xl:block">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          On This Page
        </p>

        {headings.length > 0 ? (
          <nav aria-label="Table of contents" className="space-y-1 border-l border-border">
            {headings.map((heading) => (
              <a
                key={heading.id}
                href={`#${heading.id}`}
                onClick={() => setActiveId(heading.id)}
                className={cn(
                  '-ml-px block border-l-2 py-1 text-xs transition-colors',
                  heading.level === 3 ? 'pl-6' : 'pl-3.5',
                  activeId === heading.id
                    ? 'border-indigo-500 font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground',
                )}
              >
                {heading.text}
              </a>
            ))}
          </nav>
        ) : (
          <p className="text-xs text-muted-foreground">No subsections</p>
        )}

        <div className="rounded-lg border border-border bg-muted/30 p-3.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-foreground">
            <MessageSquareText className="size-3.5 text-muted-foreground" />
            <span>Questions on this page?</span>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
            Ask the documentation assistant with source citations.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full justify-center rounded-md text-xs"
            onClick={askAboutDoc}
          >
            Ask about this guide
          </Button>
        </div>
      </div>
    </aside>
  );
}
