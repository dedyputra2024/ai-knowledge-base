'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, MessageSquareText } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function HeroActions() {
  const openAiDrawer = () => {
    window.dispatchEvent(
      new CustomEvent('apexdocs:open-ai', {
        detail: {
          prompt: 'How does Sanity webhook update Supabase pgvector?',
        },
      }),
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <Link
        href="/docs/platform-overview"
        className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <span>Read Documentation</span>
        <ArrowRight className="size-3.5" />
      </Link>

      <Button
        type="button"
        variant="outline"
        onClick={openAiDrawer}
        className="h-9 gap-2 rounded-md px-4 text-sm"
      >
        <MessageSquareText className="size-3.5 text-muted-foreground" />
        <span>Ask Assistant</span>
      </Button>
    </div>
  );
}
