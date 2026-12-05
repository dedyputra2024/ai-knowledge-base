'use client';

import * as React from 'react';
import Link from 'next/link';
import { useChat } from '@ai-sdk/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Database,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { cn } from 'cn';
import type { KnowledgeUIMessage, RagStatusPart } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface AIChatDrawerProps {
  open: boolean;
  onClose: () => void;
  initialPrompt?: string;
}

const SUGGESTED_QUESTIONS = [
  {
    label: 'Sanity → pgvector Sync',
    prompt: 'How does publishing in Sanity update Supabase pgvector via webhook?',
    isGuardrailTest: false,
  },
  {
    label: 'Chunking & Overlap',
    prompt: 'What chunk size and token overlap does the RAG pipeline use?',
    isGuardrailTest: false,
  },
  {
    label: 'Hybrid Search Scoring',
    prompt: 'How does Hybrid Search combine pgvector cosine similarity and keyword rank?',
    isGuardrailTest: false,
  },
  {
    label: 'Test Guardrail (<0.70)',
    prompt: 'How do I book an international flight ticket?',
    isGuardrailTest: true,
  },
];

export function AIChatDrawer({ open, onClose, initialPrompt }: AIChatDrawerProps) {
  const [input, setInput] = React.useState('');
  const [liveStatus, setLiveStatus] = React.useState<RagStatusPart | null>(null);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);
  const consumedPromptRef = React.useRef<string | undefined>(undefined);

  const { messages, sendMessage, setMessages, status, error, stop } =
    useChat<KnowledgeUIMessage>({
      onData: (dataPart) => {
        if (dataPart.type === 'data-status') {
          setLiveStatus(dataPart.data);
        }
      },
    });

  const isBusy = status === 'submitted' || status === 'streaming';

  React.useEffect(() => {
    if (
      open &&
      initialPrompt &&
      initialPrompt !== consumedPromptRef.current &&
      !isBusy
    ) {
      consumedPromptRef.current = initialPrompt;
      void sendMessage({ text: initialPrompt });
    }
  }, [open, initialPrompt, isBusy, sendMessage]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isBusy) return;
    setInput('');
    await sendMessage({ text });
  };

  const triggerPrompt = async (prompt: string) => {
    if (isBusy) return;
    await sendMessage({ text: prompt });
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="AI Documentation Assistant"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-background shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md border border-border bg-muted text-foreground">
              <MessageSquareText className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Documentation Assistant
                </h2>
                <Badge variant="outline" className="font-mono text-[10px]">
                  &ge; 0.70 gate
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Answers grounded in indexed markdown &amp; FAQs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Clear conversation"
                aria-label="Clear conversation"
                onClick={() => {
                  setMessages([]);
                  setLiveStatus(null);
                }}
              >
                <RotateCcw className="size-3.5" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close AI assistant"
              onClick={onClose}
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Retrieval Telemetry Status Bar */}
        {liveStatus && (
          <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-1.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Database className="size-3 text-indigo-500" />
              <span>{liveStatus.message}</span>
            </span>
            <span className="font-mono">
              {liveStatus.mode === 'supabase-pgvector' ? 'pgvector' : 'Hybrid-Local'} &bull;{' '}
              {liveStatus.latencyMs}ms
            </span>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 space-y-4 overflow-x-hidden overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="space-y-5 py-4">
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <p className="text-sm font-medium text-foreground">
                  Ask anything about the architecture or APIs
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  The RAG pipeline embeds your query, executes Hybrid Search, verifies
                  the confidence threshold (&ge; 0.70), and attaches clickable citations.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Sample queries
                </p>
                <div className="grid gap-2">
                  {SUGGESTED_QUESTIONS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => void triggerPrompt(item.prompt)}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
                        item.isGuardrailTest
                          ? 'border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10'
                          : 'border-border bg-card hover:bg-muted/60',
                      )}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          {item.isGuardrailTest && (
                            <ShieldAlert className="size-3.5 text-amber-500" />
                          )}
                          <span>{item.label}</span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {item.prompt}
                        </p>
                      </div>
                      <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((message) => {
              const isUser = message.role === 'user';
              const textParts = message.parts.filter((p) => p.type === 'text');
              const citationParts = message.parts.filter(
                (p) => p.type === 'data-citations',
              );

              return (
                <div
                  key={message.id}
                  className={cn(
                    'flex gap-2.5',
                    isUser ? 'flex-row-reverse' : 'flex-row',
                  )}
                >
                  <div
                    className={cn(
                      'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border',
                      isUser
                        ? 'border-border bg-muted text-foreground'
                        : 'border-indigo-500/30 bg-indigo-600 text-white',
                    )}
                  >
                    {isUser ? <User className="size-3.5" /> : <Bot className="size-3.5" />}
                  </div>

                  <div
                    className={cn(
                      'min-w-0 max-w-[calc(100%-2.5rem)] flex-1 space-y-2.5',
                      isUser ? 'flex flex-col items-end text-right' : 'items-start text-left',
                    )}
                  >
                    {textParts.length > 0 && (
                      <div
                        className={cn(
                          'max-w-full overflow-x-auto break-words rounded-xl px-3.5 py-2.5 text-sm leading-relaxed',
                          isUser
                            ? 'bg-primary text-primary-foreground'
                            : 'border border-border bg-card text-card-foreground',
                        )}
                      >
                        {isUser ? (
                          textParts.map((part, i) => (
                            <span key={i}>{part.text}</span>
                          ))
                        ) : (
                          <div className="space-y-2 [&>h3]:font-semibold [&>ol]:list-decimal [&>ol]:pl-5 [&>p]:leading-6 [&>ul]:list-disc [&>ul]:pl-5">
                            {textParts.map((part, i) => (
                              <ReactMarkdown key={i} remarkPlugins={[remarkGfm]}>
                                {part.text}
                              </ReactMarkdown>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Persistent Citation Cards & Guardrail Notice */}
                    {citationParts.map((part, idx) => {
                      const payload = part.data;
                      return (
                        <div key={idx} className="space-y-2 text-left">
                          {payload.guardrailTriggered ? (
                            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                              <div>
                                <p className="font-semibold">
                                  Guardrail Triggered (Top score{' '}
                                  {Math.round(payload.topScore * 100)}% &lt;{' '}
                                  {Math.round(payload.threshold * 100)}%)
                                </p>
                                <p className="mt-0.5 opacity-90">
                                  No high-confidence source found. Open-ended LLM
                                  generation was blocked to prevent hallucination.
                                </p>
                              </div>
                            </div>
                          ) : payload.items.length > 0 ? (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                <span className="font-semibold uppercase tracking-wider">
                                  Verified Sources ({payload.items.length})
                                </span>
                                <span className="font-mono text-[10px]">
                                  {payload.llmProvider}
                                </span>
                              </div>
                              <div className="grid gap-1.5">
                                {payload.items.map((cite) => (
                                  <Link
                                    key={`${cite.documentId}-${cite.heading}`}
                                    href={`/docs/${cite.slug}`}
                                    onClick={onClose}
                                    className="group flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs transition-colors hover:border-indigo-500/50 hover:bg-muted"
                                  >
                                    <div className="min-w-0 pr-2">
                                      <p className="truncate font-medium text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                                        {cite.title}
                                      </p>
                                      <p className="truncate text-[11px] text-muted-foreground">
                                        {cite.category} &bull; {cite.heading}
                                      </p>
                                    </div>
                                    <Badge
                                      variant="secondary"
                                      className="shrink-0 font-mono text-[10px]"
                                    >
                                      {Math.round(cite.combinedScore * 100)}% match
                                    </Badge>
                                  </Link>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}

          {isBusy && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin text-indigo-500" />
              <span>Searching knowledge chunks &amp; synthesizing response...</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
              Error: {error.message || 'Unable to process AI request.'}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Footer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-border bg-muted/20 p-3.5"
        >
          <div className="flex items-center gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a technical question..."
              aria-label="Ask AI Assistant"
              disabled={isBusy}
              className="h-10 bg-background text-sm"
            />
            {isBusy ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => void stop()}
                aria-label="Stop generation"
                className="size-10 shrink-0"
              >
                <X className="size-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim()}
                aria-label="Send question"
                className="size-10 shrink-0"
              >
                <Send className="size-4" />
              </Button>
            )}
          </div>
        </form>
      </aside>
    </div>
  );
}
