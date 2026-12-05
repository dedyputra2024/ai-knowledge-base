'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Gauge,
  MessageSquareText,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { RagCitation } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface InspectResponse {
  citations: RagCitation[];
  guardrailTriggered: boolean;
  topScore: number;
  threshold: number;
  mode: 'supabase-pgvector' | 'local-hybrid-engine';
  latencyMs: number;
  totalChunksIndexed: number;
}

const SAMPLE_PROBES = [
  {
    label: 'Chunking & Overlap',
    query: 'What chunk size and token overlap does the RAG pipeline use?',
  },
  {
    label: 'Webhook Sync',
    query: 'How does Sanity webhook update Supabase pgvector and revalidate cache?',
  },
  {
    label: 'Off-Topic Guardrail Test',
    query: 'How do I book an international hotel room and flight ticket?',
  },
];

export default function ArchitecturePlaygroundPage() {
  const [query, setQuery] = React.useState(SAMPLE_PROBES[0].query);
  const [data, setData] = React.useState<InspectResponse | null>(null);
  const [loading, setLoading] = React.useState(false);

  const runProbe = React.useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const res = await fetch('/api/rag/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, topK: 4 }),
      });
      if (res.ok) {
        const json = (await res.json()) as InspectResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void runProbe(SAMPLE_PROBES[0].query);
  }, [runProbe]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <Badge
            variant="secondary"
            className="gap-1.5 font-mono text-xs text-indigo-600 dark:text-indigo-400"
          >
            <Cpu className="size-3.5" />
            <span>RAG Evaluation &amp; Retrieval Inspector</span>
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Interactive Hybrid Search Playground
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Inspect raw cosine semantic scores, lexical keyword rankings, retrieval
            latency, and our strict{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              &lt; 0.70
            </code>{' '}
            anti-hallucination guardrail before the LLM ever runs.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent('apexdocs:open-ai', { detail: { prompt: query } }),
            )
          }
          className="gap-1.5"
        >
          <MessageSquareText className="size-4" />
          <span>Open in Assistant</span>
        </Button>
      </div>

      {/* Probe Input Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Run Live Retrieval Diagnostic</CardTitle>
          <CardDescription className="text-xs">
            Enter a technical or off-topic query to inspect chunk scoring in real time.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runProbe(query);
            }}
            className="flex flex-wrap gap-2"
          >
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter query to inspect chunk similarity..."
              className="h-10 flex-1"
            />
            <Button type="submit" disabled={loading} className="h-10 gap-1.5">
              <Search className="size-4" />
              <span>{loading ? 'Scoring...' : 'Inspect Retrieval'}</span>
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Presets:</span>
            {SAMPLE_PROBES.map((probe) => (
              <button
                key={probe.label}
                type="button"
                onClick={() => {
                  setQuery(probe.query);
                  void runProbe(probe.query);
                }}
                className="rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                {probe.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Telemetry Summary & Chunk Breakdown */}
      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card size="sm">
              <CardHeader>
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <ShieldCheck className="size-3.5 text-indigo-500" />
                  Guardrail Decision
                </CardDescription>
                <CardTitle className="flex items-center gap-2 text-base">
                  {data.guardrailTriggered ? (
                    <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="size-4" />
                      BLOCKED (&lt; 0.70)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="size-4" />
                      PASSED (&ge; 0.70)
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <Gauge className="size-3.5 text-indigo-500" />
                  Top Hybrid Score
                </CardDescription>
                <CardTitle className="font-mono text-base">
                  {(data.topScore * 100).toFixed(1)}% ({data.topScore})
                </CardTitle>
              </CardHeader>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <Database className="size-3.5 text-indigo-500" />
                  Vector Backend
                </CardDescription>
                <CardTitle className="font-mono text-sm">{data.mode}</CardTitle>
              </CardHeader>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardDescription className="text-xs">
                  Latency &amp; Corpus
                </CardDescription>
                <CardTitle className="font-mono text-base">
                  {data.latencyMs}ms &bull; {data.totalChunksIndexed} chunks
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              Ranked Retrieved Chunks (Top {data.citations.length})
            </h2>

            <div className="grid gap-3">
              {data.citations.map((item, idx) => (
                <Card key={`${item.documentId}-${idx}`}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Link
                          href={`/docs/${item.slug}`}
                          className="text-sm font-semibold text-foreground hover:text-indigo-500"
                        >
                          #{idx + 1} {item.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {item.category} &bull; Section: {item.heading}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                        <Badge variant="outline">
                          Semantic: {(item.similarity * 100).toFixed(1)}%
                        </Badge>
                        <Badge variant="outline">
                          Keyword: {(item.keywordScore * 100).toFixed(1)}%
                        </Badge>
                        <Badge
                          variant={
                            item.combinedScore >= data.threshold
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          Combined: {(item.combinedScore * 100).toFixed(1)}%
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-muted-foreground">
                      {item.excerpt}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
