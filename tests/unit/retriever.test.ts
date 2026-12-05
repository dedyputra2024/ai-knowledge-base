import { describe, expect, it } from 'vitest';
import {
  retrieveRelevantContext,
  SIMILARITY_THRESHOLD,
} from '@/lib/rag/retriever';
import { extractHeadings } from '@/lib/toc';

describe('Hybrid RAG Retriever & Anti-Hallucination Guardrail', () => {
  it('enforces the 0.70 similarity confidence threshold', () => {
    expect(SIMILARITY_THRESHOLD).toBe(0.7);
  });

  it('retrieves relevant citations above threshold across all UI suggested prompts', async () => {
    const prompts = [
      'How does publishing in Sanity update Supabase pgvector via webhook?',
      'What chunk size and token overlap does the RAG pipeline use?',
      'How does Hybrid Search combine pgvector cosine similarity and keyword rank?',
      'Explain the 0.70 anti-hallucination guardrail threshold.',
    ];

    for (const q of prompts) {
      const res = await retrieveRelevantContext(q, 4);
      expect(res.guardrailTriggered).toBe(false);
      expect(res.topScore).toBeGreaterThanOrEqual(SIMILARITY_THRESHOLD);
      expect(res.citations.length).toBeGreaterThan(0);
    }
  });

  it('blocks off-topic queries below the 0.70 guardrail threshold', async () => {
    const res = await retrieveRelevantContext(
      'How do I book an international hotel room and flight ticket?',
      4,
    );

    expect(res.topScore).toBeLessThan(SIMILARITY_THRESHOLD);
    expect(res.guardrailTriggered).toBe(true);
  });
});

describe('Table of Contents Extractor', () => {
  it('extracts H2 and H3 headings while ignoring headings inside code blocks', () => {
    const md = [
      '## Setup Guide',
      '```bash',
      '## Not a real heading',
      '```',
      '### Environment Variables',
    ].join('\n');

    const headings = extractHeadings(md);
    expect(headings).toEqual([
      { id: 'setup-guide', text: 'Setup Guide', level: 2 },
      { id: 'environment-variables', text: 'Environment Variables', level: 3 },
    ]);
  });
});
