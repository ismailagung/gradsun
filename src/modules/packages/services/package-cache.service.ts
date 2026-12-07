import { CACHE_TAGS, createSafeTaggedCache } from "@/common/lib/server-cache";
import { PackageRepository } from "../repositories/package.repository";

export const getCachedActivePackages = createSafeTaggedCache(
  () => new PackageRepository().findActivePackages(),
  ["public-active-packages"],
  [CACHE_TAGS.packages],
  1800,
);
