import { getAllArticles, getAllCategories } from '@/lib/content/repository';
import { DocsShell } from '@/components/docs-shell';

export default async function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categories, articles] = await Promise.all([
    getAllCategories(),
    getAllArticles(),
  ]);

  return (
    <DocsShell categories={categories} articles={articles}>
      {children}
    </DocsShell>
  );
}
