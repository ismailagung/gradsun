import { z } from "zod";

export const updateReservationStatusSchema = z.object({
  code: z.string().min(1, "Booking code is required"),
  status: z.enum(["CONFIRMED", "EDITING", "COMPLETED", "CANCELLED", "SHOOTING_COMPLETED"]),
});

export type UpdateReservationStatusInput = z.infer<typeof updateReservationStatusSchema>;
