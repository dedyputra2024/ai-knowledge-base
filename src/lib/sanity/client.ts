import { createClient, type SanityClient } from '@sanity/client';
import {
  isSanityConfigured,
  sanityApiVersion,
  sanityDataset,
  sanityProjectId,
} from '@/sanity/env';

let cachedClient: SanityClient | null = null;

export function getSanityClient(): SanityClient | null {
  if (!isSanityConfigured()) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient({
      projectId: sanityProjectId,
      dataset: sanityDataset,
      apiVersion: sanityApiVersion,
      useCdn: process.env.NODE_ENV === 'production',
      token: process.env.SANITY_API_READ_TOKEN,
    });
  }

  return cachedClient;
}

export async function sanityFetch<T>({
  query,
  params = {},
  tags = ['docs'],
}: {
  query: string;
  params?: Record<string, unknown>;
  tags?: string[];
}): Promise<T | null> {
  const client = getSanityClient();
  if (!client) return null;

  try {
    return await client.fetch<T>(query, params, {
      next: {
        revalidate: 3600,
        tags,
      },
    });
  } catch (error) {
    console.warn('[Sanity] Fetch failed, falling back to local seed corpus:', error);
    return null;
  }
}

interface PortableTextSpan {
  _type?: string;
  text?: string;
  marks?: string[];
}

interface PortableTextBlock {
  _type?: string;
  style?: string;
  listItem?: string;
  language?: string;
  code?: string;
  children?: PortableTextSpan[];
}

export function portableTextToMarkdown(blocks: unknown[] | undefined): string {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';

  const lines: string[] = [];

  for (const raw of blocks) {
    const block = raw as PortableTextBlock;
    if (!block) continue;

    if (block._type === 'codeBlock' && block.code) {
      const lang = block.language || 'ts';
      lines.push(`\`\`\`${lang}\n${block.code}\n\`\`\``);
      continue;
    }

    if (block._type === 'block' && Array.isArray(block.children)) {
      const text = block.children
        .map((span) => {
          const val = span.text ?? '';
          if (!span.marks || span.marks.length === 0) return val;
          if (span.marks.includes('code')) return `\`${val}\``;
          if (span.marks.includes('strong')) return `**${val}**`;
          if (span.marks.includes('em')) return `*${val}*`;
          return val;
        })
        .join('');

      if (!text.trim()) continue;

      if (block.style === 'h2') lines.push(`## ${text}`);
      else if (block.style === 'h3') lines.push(`### ${text}`);
      else if (block.style === 'blockquote') lines.push(`> ${text}`);
      else if (block.listItem === 'bullet') lines.push(`- ${text}`);
      else if (block.listItem === 'number') lines.push(`1. ${text}`);
      else lines.push(text);
    }
  }

  return lines.join('\n\n');
}
