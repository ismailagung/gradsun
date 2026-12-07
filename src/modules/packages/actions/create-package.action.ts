"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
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

    revalidatePath("/");
    revalidatePath("/packages");
    revalidatePath("/admin/packages");
    revalidatePath("/admin/content/packages");

    return created;
  });
