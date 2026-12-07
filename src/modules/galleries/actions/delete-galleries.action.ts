"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { GalleryRepository } from "../repositories/gallery.repository";
import { deleteGalleriesSchema } from "../schemas/delete-galleries.schema";
import { DeleteGalleriesUseCase } from "../use-cases/delete-galleries.use-case";

const actionClient = createSafeActionClient();

export const deleteGalleriesAction = actionClient
  .schema(deleteGalleriesSchema)
  .action(async ({ parsedInput }) => {
    const repository = new GalleryRepository();
    const useCase = new DeleteGalleriesUseCase(repository);
    const result = await useCase.execute(parsedInput);

    revalidatePath("/admin/galleries");
    revalidatePath("/admin/bookings");
    revalidatePath("/track-order");

    return result;
  });
