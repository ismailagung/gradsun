import { CACHE_TAGS, createSafeTaggedCache } from "@/common/lib/server-cache";
import { ContentRepository } from "../repositories/content.repository";
import { GetContentSettingsUseCase } from "../use-cases/get-content-settings.use-case";

export const getCachedContentSettings = createSafeTaggedCache(
  () => new GetContentSettingsUseCase(new ContentRepository()).execute(),
  ["public-content-settings"],
  [CACHE_TAGS.content],
  1800,
);
