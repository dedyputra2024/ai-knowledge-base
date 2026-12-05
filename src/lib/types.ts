import type { UIMessage } from 'ai';

export interface Author {
  _id: string;
  name: string;
  role: string;
  avatarUrl?: string;
  githubUrl: string;
}

export interface Category {
  _id: string;
  title: string;
  slug: string;
  icon: string;
  description: string;
  order: number;
}

export type ArticleStatus = 'published' | 'draft' | 'archived';

export interface DocArticle {
  _id: string;
  title: string;
  slug: string;
  summary: string;
  bodyMarkdown: string;
  bodyPortableText?: unknown[];
  status: ArticleStatus;
  updatedAt: string;
  category: Category;
  author: Author;
  readTimeMinutes: number;
  tags: string[];
}

export interface FaqSnippet {
  _id: string;
  question: string;
  shortAnswer: string;
  relatedArticleSlug: string;
  relatedArticleTitle: string;
}

export interface DocChunk {
  id: string;
  documentId: string;
  title: string;
  slug: string;
  category: string;
  heading: string;
  content: string;
  chunkIndex: number;
  tokenEstimate: number;
}

export interface RagCitation {
  documentId: string;
  title: string;
  slug: string;
  category: string;
  heading: string;
  excerpt: string;
  similarity: number;
  keywordScore: number;
  combinedScore: number;
}

export interface RagStatusPart {
  step: 'retrieving' | 'generating' | 'complete' | 'guardrail';
  message: string;
  mode: 'supabase-pgvector' | 'local-hybrid-engine';
  latencyMs: number;
  chunkCount: number;
}

export interface RagCitationsPart {
  items: RagCitation[];
  guardrailTriggered: boolean;
  topScore: number;
  threshold: number;
  llmProvider: 'google-gemini' | 'openai' | 'grounded-demo-synthesizer';
}

export type KnowledgeUIMessage = UIMessage<
  never,
  {
    status: RagStatusPart;
    citations: RagCitationsPart;
  }
>;
