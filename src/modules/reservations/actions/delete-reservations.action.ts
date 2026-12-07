"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { ReservationRepository } from "../repositories/reservation.repository";
import { deleteReservationsSchema } from "../schemas/delete-reservations.schema";
import { DeleteReservationsUseCase } from "../use-cases/delete-reservations.use-case";

const actionClient = createSafeActionClient();

export const deleteReservationsAction = actionClient
  .schema(deleteReservationsSchema)
  .action(async ({ parsedInput }) => {
    const repository = new ReservationRepository();
    const useCase = new DeleteReservationsUseCase(repository);
    const result = await useCase.execute(parsedInput);

    revalidatePath("/admin");
    revalidatePath("/admin/bookings");
    revalidatePath("/admin/calendar");
    revalidatePath("/admin/customers");
    revalidatePath("/admin/galleries");

    return result;
  });
