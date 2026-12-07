"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { PackageRepository } from "../repositories/package.repository";
import { deletePackagesSchema } from "../schemas/delete-packages.schema";
import { DeletePackagesUseCase } from "../use-cases/delete-packages.use-case";

const actionClient = createSafeActionClient();

export const deletePackagesAction = actionClient
  .schema(deletePackagesSchema)
  .action(async ({ parsedInput }) => {
    const repository = new PackageRepository();
    const useCase = new DeletePackagesUseCase(repository);
    const result = await useCase.execute(parsedInput);

    revalidatePath("/");
    revalidatePath("/packages");
    revalidatePath("/admin/packages");
    revalidatePath("/admin/content/packages");

    return result;
  });
