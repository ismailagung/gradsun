"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { CACHE_TAGS } from "@/common/lib/server-cache";
import { PackageRepository } from "../repositories/package.repository";
import { createPackageSchema } from "../schemas/create-package.schema";
import { CreatePackageUseCase } from "../use-cases/create-package.use-case";

const actionClient = createSafeActionClient();

export const createPackageAction = actionClient
  .schema(createPackageSchema)
  .action(async ({ parsedInput }) => {
    const repository = new PackageRepository();
    const useCase = new CreatePackageUseCase(repository);
    const created = await useCase.execute(parsedInput);

    revalidateTag(CACHE_TAGS.packages);
    revalidatePath("/");
    revalidatePath("/packages");
    revalidatePath("/admin/packages");
    revalidatePath("/admin/content/packages");

    return created;
  });
