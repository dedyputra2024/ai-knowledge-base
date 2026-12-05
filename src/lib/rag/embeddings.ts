import { google } from '@ai-sdk/google';
import { openai } from '@ai-sdk/openai';
import { embed, embedMany } from 'ai';

export type EmbeddingProvider = 'openai' | 'google' | 'local-hash';

export function getActiveEmbeddingProvider(): EmbeddingProvider {
  if (process.env.OPENAI_API_KEY?.trim()) return 'openai';
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) return 'google';
  return 'local-hash';
}

const LOCAL_DIM = 256;

/**
 * Deterministic hashed trigram + token projection vector used when no external
 * embedding API key is configured, ensuring zero-config local similarity scoring.
 */
export function computeLocalSemanticVector(text: string): number[] {
  const vec = new Float64Array(LOCAL_DIM);
  const normalized = text.toLowerCase().replace(/[^a-z0-9\s/_.-]+/g, ' ').trim();
  if (!normalized) return Array.from(vec);

  const tokens = normalized.split(/\s+/).filter((t) => t.length >= 2);
  for (const token of tokens) {
    // Whole-word projection
    let h = 2166136261;
    for (let i = 0; i < token.length; i++) {
      h ^= token.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % LOCAL_DIM;
    vec[idx] += 2.0;

    // Character trigram features for morphological similarity
    for (let i = 0; i <= token.length - 3; i++) {
      const tri = token.slice(i, i + 3);
      let th = 2166136261;
      for (let j = 0; j < 3; j++) {
        th ^= tri.charCodeAt(j);
        th = Math.imul(th, 16777619);
      }
      vec[Math.abs(th) % LOCAL_DIM] += 0.6;
    }
  }

  let norm = 0;
  for (let i = 0; i < LOCAL_DIM; i++) {
    norm += vec[i] * vec[i];
  }
  const denom = Math.sqrt(norm) || 1;
  return Array.from(vec, (v) => v / denom);
}

export async function embedQueryText(text: string): Promise<number[] | null> {
  const provider = getActiveEmbeddingProvider();

  if (provider === 'openai') {
    const { embedding } = await embed({
      model: openai.embeddingModel('text-embedding-3-small'),
      value: text,
    });
    return embedding;
  }

  if (provider === 'google') {
    const { embedding } = await embed({
      model: google.embeddingModel('gemini-embedding-001'),
      value: text,
      providerOptions: {
        google: {
          outputDimensionality: 1536,
          taskType: 'RETRIEVAL_QUERY',
        },
      },
    });
    return embedding;
  }

  return null;
}

export async function embedChunks(texts: string[]): Promise<number[][] | null> {
  if (texts.length === 0) return [];
  const provider = getActiveEmbeddingProvider();

  if (provider === 'openai') {
    const { embeddings } = await embedMany({
      model: openai.embeddingModel('text-embedding-3-small'),
      values: texts,
    });
    return embeddings;
  }

  if (provider === 'google') {
    const { embeddings } = await embedMany({
      model: google.embeddingModel('gemini-embedding-001'),
      values: texts,
      providerOptions: {
        google: {
          outputDimensionality: 1536,
          taskType: 'RETRIEVAL_DOCUMENT',
        },
      },
    });
    return embeddings;
  }

  return null;
}
