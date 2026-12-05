import { type SchemaTypeDefinition } from 'sanity';
import { authorType } from './author';
import { categoryType } from './category';
import { docArticleType } from './docArticle';
import { faqSnippetType } from './faqSnippet';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [docArticleType, categoryType, authorType, faqSnippetType],
};

export const schemaMetadata = [
  {
    name: 'docArticle',
    title: 'Documentation Article',
    description: 'Canonical technical documentation entries tokenized and embedded into Supabase pgvector.',
    fields: ['title (string)', 'slug (slug)', 'summary (text)', 'body (Portable Text)', 'category (ref)', 'author (ref)', 'status (enum)', 'updatedAt (datetime)'],
  },
  {
    name: 'category',
    title: 'Category',
    description: 'Hierarchical sidebar navigation grouping for documentation domains.',
    fields: ['title (string)', 'slug (slug)', 'icon (string)', 'description (text)', 'order (number)'],
  },
  {
    name: 'author',
    title: 'Author',
    description: 'Engineering contributor profile linked to published knowledge base docs.',
    fields: ['name (string)', 'role (string)', 'avatar (image)', 'githubUrl (url)'],
  },
  {
    name: 'faqSnippet',
    title: 'FAQ Snippet',
    description: 'High-signal question/answer pairs indexed alongside article chunks to boost RAG precision.',
    fields: ['question (string)', 'shortAnswer (text)', 'relatedArticle (ref -> docArticle)'],
  },
] as const;
