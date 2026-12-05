import { defineField, defineType } from 'sanity';

export const faqSnippetType = defineType({
  name: 'faqSnippet',
  title: 'FAQ Snippet',
  type: 'document',
  fields: [
    defineField({
      name: 'question',
      title: 'Frequently Asked Question',
      type: 'string',
      validation: (rule) => rule.required().min(10),
    }),
    defineField({
      name: 'shortAnswer',
      title: 'Verified Short Answer',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.required().min(20),
    }),
    defineField({
      name: 'relatedArticle',
      title: 'Canonical Documentation Article',
      type: 'reference',
      to: [{ type: 'docArticle' }],
      validation: (rule) => rule.required(),
    }),
  ],
});
