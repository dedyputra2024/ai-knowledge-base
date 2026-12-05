import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DocChunk, RagCitation } from '@/lib/types';

let cachedAdminClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(url && key && url.startsWith('http'));
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;

  if (!cachedAdminClient) {
    cachedAdminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );
  }

  return cachedAdminClient;
}

export async function deleteDocumentChunks(documentId: string): Promise<boolean> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from('doc_chunks')
    .delete()
    .eq('document_id', documentId);

  if (error) {
    console.error('[Supabase] Failed deleting old chunks:', error.message);
    return false;
  }

  return true;
}

export async function upsertDocumentChunks(
  documentId: string,
  chunks: DocChunk[],
  embeddings: number[][],
): Promise<boolean> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;

  await deleteDocumentChunks(documentId);

  if (chunks.length === 0) return true;

  const rows = chunks.map((chunk, index) => ({
    document_id: chunk.documentId,
    slug: chunk.slug,
    title: chunk.title,
    category: chunk.category,
    heading: chunk.heading,
    chunk_index: chunk.chunkIndex,
    content: chunk.content,
    token_estimate: chunk.tokenEstimate,
    embedding: embeddings[index],
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase.from('doc_chunks').insert(rows);
  if (error) {
    console.error('[Supabase] Failed inserting chunks:', error.message);
    return false;
  }

  return true;
}

interface HybridRpcRow {
  document_id: string;
  slug: string;
  title: string;
  category: string;
  heading: string;
  content: string;
  similarity: number;
  keyword_score: number;
  combined_score: number;
}

export async function queryHybridChunks(
  queryEmbedding: number[],
  queryText: string,
  limit = 5,
): Promise<RagCitation[] | null> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc('match_doc_chunks', {
    query_embedding: queryEmbedding,
    query_text: queryText,
    match_count: limit,
    match_threshold: 0.0,
  });

  if (error || !Array.isArray(data)) {
    console.warn('[Supabase] Hybrid RPC fallback triggered:', error?.message);
    return null;
  }

  return (data as HybridRpcRow[]).map((row) => ({
    documentId: row.document_id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    heading: row.heading || 'Overview',
    excerpt: row.content,
    similarity: Number(row.similarity.toFixed(3)),
    keywordScore: Number(row.keyword_score.toFixed(3)),
    combinedScore: Number(row.combined_score.toFixed(3)),
  }));
}
