"use server";

import { createSafeActionClient } from "next-safe-action";
import { hasAnyPermission, STAFF_OPERATIONAL_PERMISSIONS } from "@/infrastructure/auth/permissions";
import { getAuthenticatedStaffContext } from "@/modules/auth/services/session-context.service";
import { FinanceRepository } from "../repositories/finance.repository";
import { getFinancialRecapSchema } from "../schemas/financial-recap.schema";
import { GetFinancialRecapUseCase } from "../use-cases/get-financial-recap.use-case";

const actionClient = createSafeActionClient({
  handleServerError(error) {
    return error instanceof Error ? error.message : "Failed to load financial recap";
  },
});

export const getFinancialRecapAction = actionClient
  .schema(getFinancialRecapSchema)
  .action(async ({ parsedInput }) => {
    const context = await getAuthenticatedStaffContext();
    if (!context || !hasAnyPermission(context.permissions, STAFF_OPERATIONAL_PERMISSIONS)) {
      throw new Error("Unauthorized: staff session required");
    }

    const repository = new FinanceRepository();
    const useCase = new GetFinancialRecapUseCase(repository);

    return await useCase.execute(parsedInput);
  });
