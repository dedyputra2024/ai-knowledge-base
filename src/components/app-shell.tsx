'use client';

import * as React from 'react';
import { Navbar } from '@/components/navbar';
import { CommandSearch } from '@/components/command-search';
import { AIChatDrawer } from '@/components/ai-chat-drawer';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [aiOpen, setAiOpen] = React.useState(false);
  const [aiPrompt, setAiPrompt] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setAiOpen((prev) => !prev);
      }
    };

    const onOpenAiEvent = (e: Event) => {
      const custom = e as CustomEvent<{ prompt?: string }>;
      if (custom.detail?.prompt) {
        setAiPrompt(custom.detail.prompt);
      }
      setAiOpen(true);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('apexdocs:open-ai', onOpenAiEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('apexdocs:open-ai', onOpenAiEvent);
    };
  }, []);

  const openMobileDocsDrawer = () => {
    window.dispatchEvent(new CustomEvent('apexdocs:toggle-mobile-docs'));
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAI={() => {
          setAiPrompt(undefined);
          setAiOpen(true);
        }}
        onOpenMobileMenu={openMobileDocsDrawer}
        showMobileMenu
      />

      <main className="flex-1">{children}</main>

      <CommandSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        onAskAI={(prompt) => {
          setAiPrompt(prompt);
          setAiOpen(true);
        }}
      />

      <AIChatDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        initialPrompt={aiPrompt}
      />
    </div>
  );
}
