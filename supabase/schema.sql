-- Supabase PostgreSQL + pgvector Hybrid Search Schema for ApexDocs AI
-- Execute in Supabase Dashboard -> SQL Editor

create extension if not exists vector;

create table if not exists public.doc_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id text not null,
  slug text not null,
  title text not null,
  category text not null,
  heading text not null default '',
  chunk_index integer not null,
  content text not null,
  token_estimate integer not null,
  embedding vector(1536),
  fts tsvector generated always as (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' || coalesce(heading, '') || ' ' || content
    )
  ) stored,
  updated_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

-- Fast Approximate Nearest Neighbor (HNSW Cosine Similarity)
create index if not exists doc_chunks_embedding_hnsw
  on public.doc_chunks
  using hnsw (embedding vector_cosine_ops);

-- Fast Full-Text Keyword Index (GIN)
create index if not exists doc_chunks_fts_gin
  on public.doc_chunks
  using gin (fts);

create index if not exists doc_chunks_document_id_idx
  on public.doc_chunks (document_id);

-- Hybrid Search RPC: 75% Semantic Cosine Similarity + 25% Normalized Keyword Rank
create or replace function public.match_doc_chunks(
  query_embedding vector(1536),
  query_text text,
  match_count int default 5,
  match_threshold float default 0.0
)
returns table (
  id uuid,
  document_id text,
  slug text,
  title text,
  category text,
  heading text,
  chunk_index integer,
  content text,
  token_estimate integer,
  similarity float,
  keyword_score float,
  combined_score float
)
language sql
stable
as $$
  with candidates as (
    select
      c.id,
      c.document_id,
      c.slug,
      c.title,
      c.category,
      c.heading,
      c.chunk_index,
      c.content,
      c.token_estimate,
      (1 - (c.embedding <=> query_embedding))::float as similarity,
      coalesce(
        least(1.0, ts_rank_cd(c.fts, plainto_tsquery('english', query_text)) * 1.5),
        0.0
      )::float as keyword_score
    from public.doc_chunks c
    where c.embedding is not null
  )
  select
    id,
    document_id,
    slug,
    title,
    category,
    heading,
    chunk_index,
    content,
    token_estimate,
    similarity,
    keyword_score,
    (similarity * 0.75 + keyword_score * 0.25)::float as combined_score
  from candidates
  where (similarity * 0.75 + keyword_score * 0.25) >= match_threshold
  order by combined_score desc
  limit match_count;
$$;
