import { describe, expect, it } from 'vitest';
import { chunkDocument, estimateTokens } from '@/lib/rag/chunker';

describe('Token-Aware Markdown Chunker', () => {
  it('estimates tokens deterministically', () => {
    expect(estimateTokens('')).toBe(0);
    expect(estimateTokens('Next.js App Router')).toBeGreaterThanOrEqual(3);
  });

  it('splits large markdown into chunks respecting maxTokens and preserves overlap', () => {
    const paragraph =
      'Supabase pgvector executes fast approximate nearest neighbor search across 1536-dimensional embeddings while PostgreSQL tsvector indexes guarantee exact API symbol matching across technical guides. ';
    const longMarkdown = [
      '## Vector Storage',
      paragraph.repeat(18),
      '## Streaming Protocol',
      paragraph.repeat(18),
    ].join('\n\n');

    const chunks = chunkDocument(
      {
        documentId: 'doc-test-1',
        title: 'Hybrid Vector Search',
        slug: 'hybrid-vector-search',
        category: 'Architecture & RAG',
        markdown: longMarkdown,
      },
      { targetTokens: 600, maxTokens: 800, overlapTokens: 100 },
    );

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    for (const chunk of chunks) {
      expect(chunk.tokenEstimate).toBeLessThanOrEqual(800);
      expect(chunk.documentId).toBe('doc-test-1');
      expect(chunk.slug).toBe('hybrid-vector-search');
    }

    // Verify sliding overlap carries trailing words into the next chunk
    const firstWords = chunks[0].content.split(/\s+/).slice(-12);
    const tailOverlapSlice = firstWords.slice(0, 6).join(' ');
    expect(chunks[1].content).toContain(tailOverlapSlice);
  });
});
