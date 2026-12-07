import { CACHE_TAGS, createSafeTaggedCache } from "@/common/lib/server-cache";
import { GeneralSettingsRepository } from "../repositories/general-settings.repository";
import { GetGeneralSettingsUseCase } from "../use-cases/get-general-settings.use-case";

export const getCachedGeneralSettings = createSafeTaggedCache(
  () => new GetGeneralSettingsUseCase(new GeneralSettingsRepository()).execute(),
  ["public-general-settings"],
  [CACHE_TAGS.generalSettings],
  1800,
);
