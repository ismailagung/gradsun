"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { CACHE_TAGS } from "@/common/lib/server-cache";
import { PackageRepository } from "../repositories/package.repository";
import { deletePackageSchema } from "../schemas/delete-package.schema";
import { DeletePackageUseCase } from "../use-cases/delete-package.use-case";

const actionClient = createSafeActionClient();

export const deletePackageAction = actionClient
  .schema(deletePackageSchema)
  .action(async ({ parsedInput }) => {
    const repository = new PackageRepository();
    const useCase = new DeletePackageUseCase(repository);
    await useCase.execute(parsedInput);

    revalidateTag(CACHE_TAGS.packages);
    revalidatePath("/");
    revalidatePath("/packages");
    revalidatePath("/admin/packages");
    revalidatePath("/admin/content/packages");

    return { success: true };
  });
