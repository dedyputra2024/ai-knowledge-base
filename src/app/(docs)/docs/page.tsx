import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, BookOpen, HelpCircle } from 'lucide-react';
import {
  getAllArticles,
  getAllCategories,
  getFaqSnippets,
} from '@/lib/content/repository';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Documentation',
  description:
    'Browse ApexDocs AI architectural guides, Sanity CMS schemas, pgvector hybrid search specifications, and API endpoints.',
};

export default async function DocsIndexPage() {
  const [categories, articles, faqs] = await Promise.all([
    getAllCategories(),
    getAllArticles(),
    getFaqSnippets(),
  ]);

  return (
    <div className="max-w-4xl space-y-12">
      <section className="space-y-3 border-b border-border pb-8">
        <Badge variant="secondary" className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
          Knowledge Base Index &bull; {articles.length} Verified Guides
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          ApexDocs AI Documentation
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          Production reference covering Sanity Headless CMS Schema-as-Code, webhook-driven
          pgvector indexing, hybrid semantic retrieval, and anti-hallucination guardrails.
        </p>
      </section>

      <section className="space-y-8">
        {categories.map((category) => {
          const catArticles = articles.filter((a) => a.category._id === category._id);
          if (catArticles.length === 0) return null;
          return (
            <div key={category._id} className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {category.title}
                </h2>
                <p className="text-sm text-muted-foreground">{category.description}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {catArticles.map((article) => (
                  <Link
                    key={article._id}
                    href={`/docs/${article.slug}`}
                    className="group block"
                  >
                    <Card className="h-full transition-colors group-hover:border-indigo-500/50 group-hover:bg-muted/30">
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                          <BookOpen className="size-4 text-indigo-500" />
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {article.readTimeMinutes} min read
                          </span>
                        </div>
                        <CardTitle className="mt-1.5 flex items-center justify-between gap-2 text-base group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                          <span>{article.title}</span>
                          <ArrowRight className="size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                        </CardTitle>
                        <CardDescription className="line-clamp-2 text-xs leading-relaxed">
                          {article.summary}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="space-y-4 border-t border-border pt-8">
        <div className="flex items-center gap-2">
          <HelpCircle className="size-5 text-indigo-500" />
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Frequently Asked Engineering Questions
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {faqs.map((faq) => (
            <Card key={faq._id} size="sm" className="bg-muted/20">
              <CardHeader>
                <CardTitle className="text-sm">{faq.question}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <p className="leading-relaxed">{faq.shortAnswer}</p>
                <Link
                  href={`/docs/${faq.relatedArticleSlug}`}
                  className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Read: {faq.relatedArticleTitle}
                  <ArrowRight className="size-3" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
