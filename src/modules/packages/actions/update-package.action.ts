"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { CACHE_TAGS } from "@/common/lib/server-cache";
import { PackageRepository } from "../repositories/package.repository";
import { updatePackageSchema } from "../schemas/update-package.schema";
import { UpdatePackageUseCase } from "../use-cases/update-package.use-case";

const actionClient = createSafeActionClient();

export const updatePackageAction = actionClient
  .schema(updatePackageSchema)
  .action(async ({ parsedInput }) => {
    const repository = new PackageRepository();
    const useCase = new UpdatePackageUseCase(repository);
    const updated = await useCase.execute(parsedInput);

    revalidateTag(CACHE_TAGS.packages);
    revalidatePath("/");
    revalidatePath("/packages");
    revalidatePath("/admin/packages");
    revalidatePath("/admin/content/packages");

    return updated;
  });
