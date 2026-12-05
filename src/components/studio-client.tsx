'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  CheckCircle2,
  Code2,
  Database,
  Play,
  RefreshCw,
  Webhook,
} from 'lucide-react';
import sanityConfig from '@/sanity/config';
import { schemaMetadata } from '@/sanity/schemaTypes';
import type { DocArticle } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const NextStudio = dynamic(
  () => import('next-sanity/studio').then((mod) => mod.NextStudio),
  { ssr: false },
);

interface StudioClientProps {
  sanityEnabled: boolean;
  articles: DocArticle[];
}

export function StudioClient({ sanityEnabled, articles }: StudioClientProps) {
  const [selectedDocId, setSelectedDocId] = React.useState(articles[0]?._id ?? '');
  const [webhookResult, setWebhookResult] = React.useState<string | null>(null);
  const [syncing, setSyncing] = React.useState(false);

  if (sanityEnabled) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)]">
        <NextStudio config={sanityConfig} />
      </div>
    );
  }

  const selectedArticle =
    articles.find((a) => a._id === selectedDocId) ?? articles[0];

  const simulateWebhook = async () => {
    if (!selectedArticle || syncing) return;
    setSyncing(true);
    setWebhookResult(null);
    try {
      const res = await fetch('/api/studio/simulate-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          _id: selectedArticle._id,
          title: selectedArticle.title,
          slug: selectedArticle.slug,
          category: selectedArticle.category.title,
          summary: selectedArticle.summary,
          markdown: selectedArticle.bodyMarkdown,
        }),
      });
      const json = await res.json();
      setWebhookResult(JSON.stringify(json, null, 2));
    } catch (error) {
      setWebhookResult(
        JSON.stringify(
          {
            ok: false,
            error: error instanceof Error ? error.message : 'Request failed',
          },
          null,
          2,
        ),
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <Badge
            variant="secondary"
            className="font-mono text-xs text-indigo-600 dark:text-indigo-400"
          >
            Embedded Sanity Studio v4 &bull; Interactive Schema Mode
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            CMS Studio &amp; Webhook Simulator
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            <code>NEXT_PUBLIC_SANITY_PROJECT_ID</code> is not set in{' '}
            <code>.env.local</code>, so <code>/studio</code> is running in local Schema
            &amp; Webhook Inspector mode. Add your Sanity project ID to mount live{' '}
            <code>NextStudio</code> editing.
          </p>
        </div>

        <Link
          href="/docs/sanity-schema-as-code"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-medium hover:bg-muted"
        >
          <Code2 className="size-3.5 text-indigo-500" />
          View Schema Guide
        </Link>
      </div>

      {/* Schema-as-Code Cards */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Database className="size-4 text-indigo-500" />
          <h2 className="text-lg font-semibold text-foreground">
            TypeScript Schema-as-Code Entities (src/sanity/schemaTypes/)
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {schemaMetadata.map((schema) => (
            <Card key={schema.name}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="font-mono text-sm text-indigo-600 dark:text-indigo-400">
                    {schema.name}
                  </CardTitle>
                  <Badge variant="outline" className="text-[10px]">
                    defineType
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  {schema.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {schema.fields.map((field) => (
                    <code
                      key={field}
                      className="rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {field}
                    </code>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Interactive Webhook & Revalidation Trigger */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Webhook className="size-4 text-indigo-500" />
          <h2 className="text-lg font-semibold text-foreground">
            Test Sanity Publish Webhook (/api/webhooks/sanity)
          </h2>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Simulate On-Demand Chunking &amp; Cache Revalidation
            </CardTitle>
            <CardDescription className="text-xs">
              Select a published article to dispatch a live POST payload that splits
              Markdown into 500–800 token chunks and revalidates Next.js ISR cache tags.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                aria-label="Select documentation article"
                className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
              >
                {articles.map((article) => (
                  <option key={article._id} value={article._id}>
                    {article.title} ({article.category.title})
                  </option>
                ))}
              </select>

              <Button
                type="button"
                onClick={simulateWebhook}
                disabled={syncing}
                className="gap-1.5"
              >
                {syncing ? (
                  <RefreshCw className="size-3.5 animate-spin" />
                ) : (
                  <Play className="size-3.5" />
                )}
                <span>Trigger Publish Webhook</span>
              </Button>
            </div>

            {webhookResult && (
              <div className="overflow-hidden rounded-xl border border-emerald-500/30 bg-emerald-500/5">
                <div className="flex items-center gap-2 border-b border-emerald-500/20 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" />
                  <span>Webhook Response</span>
                </div>
                <pre className="overflow-x-auto p-3.5 font-mono text-xs text-foreground">
                  {webhookResult}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
