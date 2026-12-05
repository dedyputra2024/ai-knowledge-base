import { z } from 'zod';
import { retrieveRelevantContext } from '@/lib/rag/retriever';

const inspectSchema = z.object({
  query: z.string().trim().min(2, 'Query must contain at least 2 characters'),
  topK: z.number().int().min(1).max(8).optional().default(4),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = inspectSchema.parse(json);
    const result = await retrieveRelevantContext(parsed.query, parsed.topK);
    return Response.json(result);
  } catch {
    return Response.json(
      { error: 'Provide a valid JSON body with { query: string }' },
      { status: 400 },
    );
  }
}
