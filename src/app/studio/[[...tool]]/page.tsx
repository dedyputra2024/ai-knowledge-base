import type { Metadata } from 'next';
import { getAllArticles } from '@/lib/content/repository';
import { isSanityConfigured } from '@/sanity/env';
import { StudioClient } from '@/components/studio-client';

export const metadata: Metadata = {
  title: 'Sanity CMS Studio',
  description:
    'Embedded Sanity v4 Studio and interactive Schema-as-Code inspector for ApexDocs AI.',
};

export default async function StudioPage() {
  const [sanityEnabled, articles] = await Promise.all([
    Promise.resolve(isSanityConfigured()),
    getAllArticles(),
  ]);

  return <StudioClient sanityEnabled={sanityEnabled} articles={articles} />;
}
