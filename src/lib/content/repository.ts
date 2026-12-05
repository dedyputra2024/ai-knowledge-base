import {
  SEED_ARTICLES,
  SEED_CATEGORIES,
  SEED_FAQS,
} from '@/lib/content/seed-data';
import { portableTextToMarkdown, sanityFetch } from '@/lib/sanity/client';
import {
  ALL_ARTICLES_QUERY,
  ALL_CATEGORIES_QUERY,
  ARTICLE_BY_SLUG_QUERY,
  FAQ_SNIPPETS_QUERY,
} from '@/lib/sanity/queries';
import type { Category, DocArticle, FaqSnippet } from '@/lib/types';

interface SanityRawArticle extends Omit<DocArticle, 'bodyMarkdown' | 'readTimeMinutes'> {
  body?: unknown[];
}

function estimateReadTime(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

function normalizeSanityArticle(raw: SanityRawArticle): DocArticle {
  const md = portableTextToMarkdown(raw.body) || raw.summary;
  return {
    ...raw,
    bodyMarkdown: md,
    bodyPortableText: raw.body,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    readTimeMinutes: estimateReadTime(md),
  };
}

export async function getAllCategories(): Promise<Category[]> {
  const live = await sanityFetch<Category[]>({
    query: ALL_CATEGORIES_QUERY,
    tags: ['docs', 'categories'],
  });
  if (live && live.length > 0) {
    return live;
  }
  return [...SEED_CATEGORIES].sort((a, b) => a.order - b.order);
}

export async function getAllArticles(): Promise<DocArticle[]> {
  const live = await sanityFetch<SanityRawArticle[]>({
    query: ALL_ARTICLES_QUERY,
    tags: ['docs'],
  });
  if (live && live.length > 0) {
    return live.map(normalizeSanityArticle);
  }
  return SEED_ARTICLES;
}

export async function getArticleBySlug(slug: string): Promise<DocArticle | null> {
  const live = await sanityFetch<SanityRawArticle>({
    query: ARTICLE_BY_SLUG_QUERY,
    params: { slug },
    tags: ['docs', `doc:${slug}`],
  });
  if (live) {
    return normalizeSanityArticle(live);
  }
  return SEED_ARTICLES.find((a) => a.slug === slug) ?? null;
}

export async function getFaqSnippets(): Promise<FaqSnippet[]> {
  const live = await sanityFetch<FaqSnippet[]>({
    query: FAQ_SNIPPETS_QUERY,
    tags: ['docs', 'faqs'],
  });
  if (live && live.length > 0) {
    return live;
  }
  return SEED_FAQS;
}

export interface SearchHit {
  type: 'article' | 'faq';
  title: string;
  excerpt: string;
  slug: string;
  category: string;
}

export async function searchKnowledgeBase(query: string): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase();
  const [articles, faqs] = await Promise.all([
    getAllArticles(),
    getFaqSnippets(),
  ]);

  if (!q) {
    return articles.slice(0, 6).map((a) => ({
      type: 'article',
      title: a.title,
      excerpt: a.summary,
      slug: a.slug,
      category: a.category.title,
    }));
  }

  const hits: Array<SearchHit & { score: number }> = [];

  for (const article of articles) {
    let score = 0;
    if (article.title.toLowerCase().includes(q)) score += 10;
    if (article.summary.toLowerCase().includes(q)) score += 6;
    if (article.tags.some((t) => t.toLowerCase().includes(q))) score += 5;
    if (article.bodyMarkdown.toLowerCase().includes(q)) score += 3;

    if (score > 0) {
      hits.push({
        type: 'article',
        title: article.title,
        excerpt: article.summary,
        slug: article.slug,
        category: article.category.title,
        score,
      });
    }
  }

  for (const faq of faqs) {
    let score = 0;
    if (faq.question.toLowerCase().includes(q)) score += 8;
    if (faq.shortAnswer.toLowerCase().includes(q)) score += 4;
    if (score > 0) {
      hits.push({
        type: 'faq',
        title: faq.question,
        excerpt: faq.shortAnswer,
        slug: faq.relatedArticleSlug,
        category: 'FAQ Snippet',
        score,
      });
    }
  }

  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ type, title, excerpt, slug, category }) => ({
      type,
      title,
      excerpt,
      slug,
      category,
    }));
}
