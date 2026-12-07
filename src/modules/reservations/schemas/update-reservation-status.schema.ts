import { z } from "zod";

export const updateReservationStatusSchema = z.object({
  code: z.string().min(1, "Booking code is required"),
  status: z.enum(["CONFIRMED", "EDITING", "COMPLETED", "CANCELLED", "SHOOTING_COMPLETED"]),
  gdriveUrl: z
    .string()
    .trim()
    .url("Please enter a valid URL starting with https://")
    .refine((val) => /^https?:\/\//i.test(val), "URL must start with https:// or http://")
    .optional()
    .or(z.literal("")),
});

export type UpdateReservationStatusInput = z.infer<typeof updateReservationStatusSchema>;
