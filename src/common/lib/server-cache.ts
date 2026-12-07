import { unstable_cache } from "next/cache";
import { cache } from "react";

export const CACHE_TAGS = {
  content: "content-settings",
  generalSettings: "general-settings",
  packages: "packages",
  testimonials: "testimonials",
} as const;

/**
 * Wraps a server query in both Next.js Data Cache (`unstable_cache`) and React
 * request memoization (`cache`), falling back directly when run in non-Next
 * environments such as unit tests.
 */
export function createSafeTaggedCache<T>(
  fetcher: () => Promise<T>,
  keyParts: string[],
  tags: string[],
  revalidateSeconds = 1800,
): () => Promise<T> {
  const cachedFetcher = unstable_cache(fetcher, keyParts, {
    tags,
    revalidate: revalidateSeconds,
  });

  return cache(async () => {
    try {
      return await cachedFetcher();
    } catch {
      return await fetcher();
    }
  });
}
