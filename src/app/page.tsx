import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Cpu,
  FileCode2,
  GitBranch,
  Lock,
  Terminal,
  Webhook,
} from 'lucide-react';
import { getAllArticles, getAllCategories } from '@/lib/content/repository';
import { HeroActions } from '@/components/hero-actions';

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Rocket: BookOpen,
  Cpu,
  Webhook,
  Terminal,
  ShieldCheck: Lock,
};

export default async function HomePage() {
  const [categories, articles] = await Promise.all([
    getAllCategories(),
    getAllArticles(),
  ]);

  return (
    <div className="flex flex-col">
      {/* Editorial Hero — Clean Typography, No Gradient Blobs */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-20">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-md border border-border bg-muted/50 px-2.5 py-1 font-mono text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>v1.0 &bull; Next.js 15 / Sanity / pgvector</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
              Technical documentation with verifiable answers.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              Browse structured engineering guides or ask questions in plain language.
              Every assistant response is retrieved from indexed documentation chunks,
              gated at a 0.70 confidence threshold, and linked directly to its source.
            </p>

            <HeroActions />
          </div>

          {/* Grounded Code/Architecture Card (Realistic Developer Docs Style) */}
          <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
            <div className="flex items-center justify-between border-b border-border bg-muted/60 px-3.5 py-2 text-xs text-muted-foreground">
              <span className="font-mono">src/lib/rag/retriever.ts</span>
              <span className="font-mono text-[11px]">TypeScript</span>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-foreground">
              <code>{`export const SIMILARITY_THRESHOLD = 0.70;

const context = await retrieveRelevantContext(query, 4);

if (context.guardrailTriggered) {
  return refuseWithoutSpeculation(context.topScore);
}

return streamGroundedAnswer({
  citations: context.citations, // linked /docs/[slug]
  model: selectProvider(),
});`}</code>
            </pre>
            <div className="flex items-center justify-between border-t border-border bg-background/60 px-3.5 py-2 text-[11px] text-muted-foreground">
              <span>Hybrid Fusion: 75% Cosine + 25% Full-Text</span>
              <Link
                href="/architecture"
                className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
              >
                Inspect live
                <ArrowRight className="size-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Documentation Categories Directory */}
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Documentation Topics
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {articles.length} guides across {categories.length} core domains.
            </p>
          </div>
          <Link
            href="/docs"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:underline"
          >
            All documentation
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] ?? BookOpen;
            const catArticles = articles.filter((a) => a.category._id === cat._id);
            const firstArticle = catArticles[0];

            return (
              <div
                key={cat._id}
                className="flex flex-col justify-between rounded-lg border border-border bg-card p-5 transition-colors hover:border-foreground/25"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex size-8 items-center justify-center rounded-md border border-border bg-muted/50 text-foreground">
                      <Icon className="size-4" />
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {catArticles.length} docs
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {cat.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {cat.description}
                  </p>
                </div>

                {firstArticle && (
                  <div className="mt-4 border-t border-border pt-3">
                    <Link
                      href={`/docs/${firstArticle.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:underline"
                    >
                      <span className="truncate">{firstArticle.title}</span>
                      <ArrowRight className="size-3 shrink-0" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}

          {/* Developer Tools Card */}
          <div className="flex flex-col justify-between rounded-lg border border-dashed border-border bg-muted/20 p-5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex size-8 items-center justify-center rounded-md border border-border bg-background text-foreground">
                  <FileCode2 className="size-4" />
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  Tools
                </span>
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Schema &amp; Retrieval Tools
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Test chunk scoring in the RAG Playground or inspect TypeScript Sanity
                schemas and webhook revalidation in CMS Studio.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-4 border-t border-border pt-3 text-xs font-medium">
              <Link href="/architecture" className="text-foreground hover:underline">
                Playground &rarr;
              </Link>
              <Link href="/studio" className="text-muted-foreground hover:text-foreground">
                Studio &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="mt-auto border-t border-border bg-muted/20 py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <GitBranch className="size-3.5" />
            <span>
              Maintained by <strong className="font-medium text-foreground">Dedy Saputra</strong>
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/docs" className="hover:text-foreground">
              Documentation
            </Link>
            <Link href="/architecture" className="hover:text-foreground">
              Playground
            </Link>
            <Link href="/studio" className="hover:text-foreground">
              Studio
            </Link>
            <a
              href="https://github.com/dedyputra2024"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
