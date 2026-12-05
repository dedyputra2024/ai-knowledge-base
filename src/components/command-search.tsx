'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { FileText, HelpCircle, MessageSquareText, Search } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface SearchResultItem {
  type: 'article' | 'faq';
  title: string;
  excerpt: string;
  slug: string;
  category: string;
}

interface CommandSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAskAI: (initialPrompt: string) => void;
}

export function CommandSearch({
  open,
  onOpenChange,
  onAskAI,
}: CommandSearchProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState<SearchResultItem[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok && active) {
          const data = (await res.json()) as { results: SearchResultItem[] };
          setResults(data.results ?? []);
        }
      } catch {
        // Ignore transient network cancel
      } finally {
        if (active) setLoading(false);
      }
    }, 120);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open]);

  const navigateTo = (slug: string) => {
    onOpenChange(false);
    router.push(`/docs/${slug}`);
  };

  const askWithQuery = () => {
    const prompt = query.trim();
    onOpenChange(false);
    onAskAI(prompt || 'Explain how the RAG citation pipeline works.');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Search Knowledge Base</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b border-border px-3.5 py-2.5">
          <Search className="mr-2.5 size-4 shrink-0 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search docs, GROQ queries, pgvector, webhooks..."
            aria-label="Search documentation"
            className="h-9 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
          />
          <kbd className="ml-2 hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {loading && results.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Searching knowledge base...
            </p>
          ) : results.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No direct documentation matches for &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={askWithQuery}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                <MessageSquareText className="size-3.5" />
                Ask Assistant instead
              </button>
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((item, idx) => (
                <li key={`${item.slug}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => navigateTo(item.slug)}
                    className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted"
                  >
                    {item.type === 'faq' ? (
                      <HelpCircle className="mt-0.5 size-4 shrink-0 text-amber-500" />
                    ) : (
                      <FileText className="mt-0.5 size-4 shrink-0 text-indigo-500" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-foreground">
                          {item.title}
                        </span>
                        <Badge variant="secondary" className="shrink-0 text-[10px]">
                          {item.category}
                        </Badge>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {item.excerpt}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-3.5 py-2 text-xs text-muted-foreground">
          <span>
            Press <kbd className="rounded border border-border px-1">Esc</kbd> to close
          </span>
          <button
            type="button"
            onClick={askWithQuery}
            className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
          >
            <MessageSquareText className="size-3.5" />
            Ask about &ldquo;{query.trim() || 'Architecture'}&rdquo;
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
