"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { CustomerRepository } from "../repositories/customer.repository";
import { deleteCustomersSchema } from "../schemas/delete-customers.schema";
import { DeleteCustomersUseCase } from "../use-cases/delete-customers.use-case";

const actionClient = createSafeActionClient();

export const deleteCustomersAction = actionClient
  .schema(deleteCustomersSchema)
  .action(async ({ parsedInput }) => {
    const repository = new CustomerRepository();
    const useCase = new DeleteCustomersUseCase(repository);
    const result = await useCase.execute(parsedInput);

    revalidatePath("/admin");
    revalidatePath("/admin/customers");
    revalidatePath("/admin/bookings");
    revalidatePath("/admin/calendar");

    return result;
  });
