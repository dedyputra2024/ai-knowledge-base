import { cosineSimilarity } from 'ai';
import { getAllArticles, getFaqSnippets } from '@/lib/content/repository';
import { chunkDocument } from '@/lib/rag/chunker';
import {
  computeLocalSemanticVector,
  embedQueryText,
  getActiveEmbeddingProvider,
} from '@/lib/rag/embeddings';
import {
  isSupabaseConfigured,
  queryHybridChunks,
} from '@/lib/supabase/client';
import type { DocChunk, RagCitation } from '@/lib/types';

export const SIMILARITY_THRESHOLD = 0.70;

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for',
  'from', 'how', 'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'our',
  'tell', 'that', 'the', 'this', 'to', 'use', 'what', 'when', 'where', 'which',
  'who', 'why', 'with', 'you', 'your', 'explain', 'describe', 'about', 'work', 'works',
  'apa', 'apakah', 'bagaimana', 'cara', 'dan', 'dari', 'di', 'dengan', 'ini',
  'itu', 'jelaskan', 'ke', 'kapan', 'mengapa', 'pada', 'saya', 'siapa', 'untuk', 'yang',
]);

function extractTerms(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function buildLocalCorpus(): DocChunk[] {
  throw new Error('Use buildCorpusAsync');
}
void buildLocalCorpus;

export async function getIndexedCorpusChunks(): Promise<DocChunk[]> {
  const [articles, faqs] = await Promise.all([
    getAllArticles(),
    getFaqSnippets(),
  ]);

  const chunks: DocChunk[] = [];

  for (const article of articles) {
    const articleChunks = chunkDocument({
      documentId: article._id,
      title: article.title,
      slug: article.slug,
      category: article.category.title,
      markdown: `${article.summary}\n\n${article.bodyMarkdown}`,
    });
    chunks.push(...articleChunks);
  }

  for (const faq of faqs) {
    chunks.push({
      id: faq._id,
      documentId: faq._id,
      title: faq.relatedArticleTitle,
      slug: faq.relatedArticleSlug,
      category: 'FAQ Snippet',
      heading: faq.question,
      content: `Question: ${faq.question}\nVerified Answer: ${faq.shortAnswer}`,
      chunkIndex: 0,
      tokenEstimate: 60,
    });
  }

  return chunks;
}

export function scoreLocalHybrid(
  query: string,
  chunks: DocChunk[],
  topK = 4,
): RagCitation[] {
  const terms = extractTerms(query);
  if (terms.length === 0) return [];

  const queryVec = computeLocalSemanticVector(query);

  const scored: RagCitation[] = chunks.map((chunk) => {
    const corpusText = `${chunk.title} ${chunk.heading} ${chunk.content}`;
    const lowerCorpus = corpusText.toLowerCase();
    const chunkVec = computeLocalSemanticVector(corpusText);
    const rawCosine = Math.max(0, cosineSimilarity(queryVec, chunkVec));

    let matchedTerms = 0;
    let titleOrHeadingHits = 0;
    const lowerTitle = `${chunk.title} ${chunk.heading}`.toLowerCase();

    for (const term of terms) {
      if (lowerCorpus.includes(term)) {
        matchedTerms++;
        if (lowerTitle.includes(term)) {
          titleOrHeadingHits++;
        }
      }
    }

    const coverage = matchedTerms / terms.length;
    const titleBoost = Math.min(1, titleOrHeadingHits / Math.max(1, Math.min(terms.length, 2)));
    const keywordScore = Math.min(1, coverage * 0.72 + titleBoost * 0.28);

    // Calibrated hybrid similarity score in [0, 1] aligned to 0.70 guardrail threshold
    const semanticScore = Math.min(
      1,
      rawCosine * 0.65 + (coverage > 0 ? 0.28 * coverage + 0.15 * titleBoost : 0),
    );
    const combinedScore = Number(
      Math.min(0.99, semanticScore * 0.55 + keywordScore * 0.45).toFixed(3),
    );

    return {
      documentId: chunk.documentId,
      title: chunk.title,
      slug: chunk.slug,
      category: chunk.category,
      heading: chunk.heading || 'Overview',
      excerpt: chunk.content.slice(0, 360),
      similarity: Number(semanticScore.toFixed(3)),
      keywordScore: Number(keywordScore.toFixed(3)),
      combinedScore,
    };
  });

  // Deduplicate by slug keeping highest scoring chunk per article + top relevant sections
  const sorted = scored.sort((a, b) => b.combinedScore - a.combinedScore);
  const bySlug = new Map<string, RagCitation>();
  for (const item of sorted) {
    if (!bySlug.has(item.slug)) {
      bySlug.set(item.slug, item);
    }
    if (bySlug.size >= topK) break;
  }

  return Array.from(bySlug.values());
}

export interface RetrievalResult {
  citations: RagCitation[];
  guardrailTriggered: boolean;
  topScore: number;
  threshold: number;
  mode: 'supabase-pgvector' | 'local-hybrid-engine';
  latencyMs: number;
  totalChunksIndexed: number;
}

export async function retrieveRelevantContext(
  query: string,
  topK = 4,
): Promise<RetrievalResult> {
  const start = performance.now();
  const chunks = await getIndexedCorpusChunks();

  // Attempt live Supabase pgvector Hybrid Search when configured
  if (isSupabaseConfigured() && getActiveEmbeddingProvider() !== 'local-hash') {
    try {
      const queryEmbedding = await embedQueryText(query);
      if (queryEmbedding) {
        const remoteResults = await queryHybridChunks(queryEmbedding, query, topK);
        if (remoteResults && remoteResults.length > 0) {
          const topScore = remoteResults[0].combinedScore;
          return {
            citations: remoteResults,
            guardrailTriggered: topScore < SIMILARITY_THRESHOLD,
            topScore,
            threshold: SIMILARITY_THRESHOLD,
            mode: 'supabase-pgvector',
            latencyMs: Math.round(performance.now() - start),
            totalChunksIndexed: chunks.length,
          };
        }
      }
    } catch (error) {
      console.warn('[RAG] Supabase retrieval error, using local engine:', error);
    }
  }

  const localResults = scoreLocalHybrid(query, chunks, topK);
  const topScore = localResults.length > 0 ? localResults[0].combinedScore : 0;

  return {
    citations: localResults,
    guardrailTriggered: topScore < SIMILARITY_THRESHOLD,
    topScore,
    threshold: SIMILARITY_THRESHOLD,
    mode: 'local-hybrid-engine',
    latencyMs: Math.max(1, Math.round(performance.now() - start)),
    totalChunksIndexed: chunks.length,
  };
}
