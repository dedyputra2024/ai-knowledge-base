import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import { isSanityConfigured } from '@/sanity/env';
import { chunkDocument } from '@/lib/rag/chunker';

const simulateSchema = z.object({
  _id: z.string().min(1),
  title: z.string().min(1),
  slug: z.string().min(1),
  category: z.string().default('General'),
  summary: z.string().default(''),
  markdown: z.string().default(''),
});

/**
 * Sandbox-safe webhook ingestion simulator for Interactive Demo Studio (/studio).
 * Disabled whenever live Sanity CMS or SANITY_WEBHOOK_SECRET is configured.
 */
export async function POST(req: Request) {
  if (isSanityConfigured() || process.env.SANITY_WEBHOOK_SECRET?.trim()) {
    return Response.json(
      {
        ok: false,
        error:
          'Interactive simulator is disabled when live Sanity CMS credentials are configured. Send signed webhooks to /api/webhooks/sanity instead.',
      },
      { status: 403 },
    );
  }

  try {
    const json = await req.json();
    const payload = simulateSchema.parse(json);

    const chunks = chunkDocument({
      documentId: payload._id,
      title: payload.title,
      slug: payload.slug,
      category: payload.category,
      markdown: `${payload.summary}\n\n${payload.markdown}`.trim(),
    });

    const revalidatedPaths = ['/docs', `/docs/${payload.slug}`];
    revalidateTag('docs');
    revalidateTag(`doc:${payload.slug}`);
    for (const p of revalidatedPaths) {
      revalidatePath(p);
    }

    return Response.json({
      ok: true,
      mode: 'interactive-studio-simulator',
      targetProductionEndpoint: '/api/webhooks/sanity',
      operation: 'upsert',
      documentId: payload._id,
      slug: payload.slug,
      chunksProcessed: chunks.length,
      tokenEstimates: chunks.map((c) => c.tokenEstimate),
      vectorStore: 'local-hybrid-engine',
      revalidatedPaths,
    });
  } catch {
    return Response.json(
      { ok: false, error: 'Invalid simulation payload' },
      { status: 400 },
    );
  }
}
