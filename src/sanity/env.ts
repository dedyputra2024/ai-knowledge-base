export const sanityApiVersion =
  process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2025-10-01';

export const sanityDataset =
  process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';

export const sanityProjectId =
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '';

export function isSanityConfigured(): boolean {
  return (
    sanityProjectId.trim().length > 0 &&
    /^[a-z0-9-]+$/.test(sanityProjectId.trim())
  );
}
