import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { sanityDataset, sanityProjectId } from './env';
import { schema } from './schemaTypes';

export default defineConfig({
  basePath: '/studio',
  projectId: sanityProjectId || 'demo-project',
  dataset: sanityDataset,
  title: 'ApexDocs AI — Knowledge Studio',
  plugins: [structureTool()],
  schema,
});
