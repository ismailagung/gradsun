import { z } from "zod";

export const deleteBlackoutDateSchema = z.object({
  id: z.string().min(1, "Blackout date ID is required"),
});

export type DeleteBlackoutDateInput = z.infer<typeof deleteBlackoutDateSchema>;
