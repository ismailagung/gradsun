import { z } from "zod";

export const deletePackagesSchema = z.object({
  ids: z.array(z.string().trim().min(1)).min(1, "Select at least one package"),
  confirmationText: z.string(),
});

export type DeletePackagesInput = z.infer<typeof deletePackagesSchema>;
