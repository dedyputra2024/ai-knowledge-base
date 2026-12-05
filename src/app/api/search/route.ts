import { searchKnowledgeBase } from '@/lib/content/repository';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q') ?? '';
  const results = await searchKnowledgeBase(query);
  return Response.json({ query, results });
}
