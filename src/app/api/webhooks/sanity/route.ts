import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import { portableTextToMarkdown } from '@/lib/sanity/client';
import { chunkDocument } from '@/lib/rag/chunker';
import { embedChunks } from '@/lib/rag/embeddings';
import {
  deleteDocumentChunks,
  isSupabaseConfigured,
  upsertDocumentChunks,
} from '@/lib/supabase/client';

const webhookPayloadSchema = z.object({
  _id: z.string().min(1),
  _type: z.string().default('docArticle'),
  title: z.string().min(1).default('Untitled Document'),
  slug: z.union([z.string(), z.object({ current: z.string() })]),
  category: z.string().optional().default('General'),
  status: z.enum(['published', 'draft', 'archived']).optional().default('published'),
  operation: z.enum(['create', 'update', 'upsert', 'delete']).optional().default('upsert'),
  summary: z.string().optional().default(''),
  markdown: z.string().optional(),
  body: z.array(z.any()).optional(),
});

function verifyWebhookSecret(req: Request): boolean {
  const configuredSecret = process.env.SANITY_WEBHOOK_SECRET?.trim();
  if (!configuredSecret) {
    // Allow local demo webhook testing when secret env is unset
    return process.env.NODE_ENV !== 'production';
  }

  const headerSecret =
    req.headers.get('x-sanity-webhook-secret') ||
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
    '';

  const a = Buffer.from(configuredSecret);
  const b = Buffer.from(headerSecret);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!verifyWebhookSecret(req)) {
    return Response.json(
      { ok: false, error: 'Unauthorized webhook signature' },
      { status: 401 },
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await req.json();
  } catch {
    return Response.json(
      { ok: false, error: 'Malformed JSON body' },
      { status: 400 },
    );
  }

  const parsed = webhookPayloadSchema.safeParse(rawJson);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: 'Validation failed', issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const payload = parsed.data;
  const slug =
    typeof payload.slug === 'string' ? payload.slug : payload.slug.current;

  const shouldDelete =
    payload.operation === 'delete' || payload.status !== 'published';

  let chunksProcessed = 0;
  let vectorStore: 'supabase-pgvector' | 'local-only' = 'local-only';

  if (shouldDelete) {
    if (isSupabaseConfigured()) {
      await deleteDocumentChunks(payload._id);
      vectorStore = 'supabase-pgvector';
    }
  } else {
    const markdownBody =
      payload.markdown ||
      portableTextToMarkdown(payload.body) ||
      payload.summary;

    const chunks = chunkDocument({
      documentId: payload._id,
      title: payload.title,
      slug,
      category: payload.category,
      markdown: `${payload.summary}\n\n${markdownBody}`.trim(),
    });

    chunksProcessed = chunks.length;

    if (isSupabaseConfigured() && chunks.length > 0) {
      const embeddings = await embedChunks(chunks.map((c) => c.content));
      if (embeddings && embeddings.length === chunks.length) {
        const stored = await upsertDocumentChunks(payload._id, chunks, embeddings);
        if (stored) {
          vectorStore = 'supabase-pgvector';
        }
      }
    }
  }

  // Trigger On-Demand Cache Revalidation across documentation routes
  const revalidatedPaths = ['/docs', `/docs/${slug}`];
  try {
    revalidateTag('docs');
    revalidateTag(`doc:${slug}`);
    for (const p of revalidatedPaths) {
      revalidatePath(p);
    }
  } catch (err) {
    console.warn('[Webhook] Revalidate skipped outside Next server runtime:', err);
  }

  return Response.json({
    ok: true,
    operation: shouldDelete ? 'delete' : 'upsert',
    documentId: payload._id,
    slug,
    chunksProcessed,
    vectorStore,
    revalidatedPaths,
  });
}
