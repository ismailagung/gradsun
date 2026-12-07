import { z } from "zod";

export const deleteReservationsSchema = z.object({
  codes: z.array(z.string().trim().min(1)).min(1, "Select at least one booking"),
  confirmationText: z.string().optional(),
});

export type DeleteReservationsInput = z.infer<typeof deleteReservationsSchema>;
