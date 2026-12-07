"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { CACHE_TAGS } from "@/common/lib/server-cache";
import { ContentRepository } from "../repositories/content.repository";
import { packagesCmsSchema } from "../schemas/content-settings.schema";
import { UpdatePackagesContentUseCase } from "../use-cases/update-packages-content.use-case";

const actionClient = createSafeActionClient();

export const updatePackagesContentAction = actionClient
  .schema(packagesCmsSchema)
  .action(async ({ parsedInput }) => {
    const repository = new ContentRepository();
    const useCase = new UpdatePackagesContentUseCase(repository);
    const result = await useCase.execute(parsedInput);

    revalidateTag(CACHE_TAGS.content);
    revalidatePath("/");
    revalidatePath("/packages");
    revalidatePath("/admin/content");
    revalidatePath("/admin/content/packages");

    return result;
  });
