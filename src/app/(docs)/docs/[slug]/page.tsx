import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  Tag,
} from 'lucide-react';
import {
  getAllArticles,
  getArticleBySlug,
} from '@/lib/content/repository';
import { extractHeadings } from '@/lib/toc';
import { DocRenderer } from '@/components/doc-renderer';
import { TableOfContents } from '@/components/table-of-contents';
import { Badge } from '@/components/ui/badge';

export const revalidate = 3600;

export async function generateStaticParams() {
  const articles = await getAllArticles();
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) {
    return { title: 'Document Not Found' };
  }
  return {
    title: article.title,
    description: article.summary,
  };
}

export default async function DocArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, allArticles] = await Promise.all([
    getArticleBySlug(slug),
    getAllArticles(),
  ]);

  if (!article) {
    notFound();
  }

  const headings = extractHeadings(article.bodyMarkdown);
  const currentIndex = allArticles.findIndex((a) => a.slug === article.slug);
  const prevArticle = currentIndex > 0 ? allArticles[currentIndex - 1] : null;
  const nextArticle =
    currentIndex >= 0 && currentIndex < allArticles.length - 1
      ? allArticles[currentIndex + 1]
      : null;

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(article.updatedAt));

  return (
    <div className="flex gap-10">
      <article className="min-w-0 max-w-3xl flex-1">
        {/* Breadcrumb */}
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link href="/docs" className="hover:text-foreground">
            Docs
          </Link>
          <span>/</span>
          <span className="font-medium text-indigo-600 dark:text-indigo-400">
            {article.category.title}
          </span>
        </div>

        {/* Header */}
        <header className="mb-8 space-y-4 border-b border-border pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {article.title}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {article.summary}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5 text-indigo-500" />
              {article.readTimeMinutes} min read
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5 text-indigo-500" />
              Updated {formattedDate}
            </span>
            <a
              href={article.author.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-foreground hover:text-indigo-500"
            >
              <span>{article.author.name}</span>
              <span className="text-muted-foreground">({article.author.role})</span>
              <ExternalLink className="size-3" />
            </a>
          </div>

          {article.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Tag className="mr-1 size-3.5 text-muted-foreground" />
              {article.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="font-mono text-[11px]">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </header>

        {/* Main Documentation Content */}
        <DocRenderer markdown={article.bodyMarkdown} />

        {/* Prev / Next Navigation */}
        <nav
          aria-label="Article Pagination"
          className="mt-12 grid gap-4 border-t border-border pt-6 sm:grid-cols-2"
        >
          {prevArticle ? (
            <Link
              href={`/docs/${prevArticle.slug}`}
              className="group flex flex-col rounded-xl border border-border p-4 transition-colors hover:border-indigo-500/50 hover:bg-muted/40"
            >
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <ArrowLeft className="size-3.5" />
                Previous
              </span>
              <span className="mt-1 font-medium text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                {prevArticle.title}
              </span>
            </Link>
          ) : (
            <div />
          )}

          {nextArticle && (
            <Link
              href={`/docs/${nextArticle.slug}`}
              className="group flex flex-col items-end rounded-xl border border-border p-4 text-right transition-colors hover:border-indigo-500/50 hover:bg-muted/40"
            >
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                Next
                <ArrowRight className="size-3.5" />
              </span>
              <span className="mt-1 font-medium text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                {nextArticle.title}
              </span>
            </Link>
          )}
        </nav>
      </article>

      {/* Right Scroll-Spy Table of Contents */}
      <TableOfContents headings={headings} articleTitle={article.title} />
    </div>
  );
}
