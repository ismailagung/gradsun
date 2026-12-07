"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { CACHE_TAGS } from "@/common/lib/server-cache";
import { GeneralSettingsRepository } from "../repositories/general-settings.repository";
import { generalSettingsSchema } from "../schemas/general-settings.schema";
import { UpdateGeneralSettingsUseCase } from "../use-cases/update-general-settings.use-case";

const actionClient = createSafeActionClient();

export const updateGeneralSettingsAction = actionClient
  .schema(generalSettingsSchema)
  .action(async ({ parsedInput }) => {
    const repository = new GeneralSettingsRepository();
    const useCase = new UpdateGeneralSettingsUseCase(repository);
    const result = await useCase.execute(parsedInput);

    revalidateTag(CACHE_TAGS.generalSettings);
    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");

    return result;
  });
