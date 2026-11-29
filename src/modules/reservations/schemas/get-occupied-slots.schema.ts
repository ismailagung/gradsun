import { z } from "zod";

export const getOccupiedSlotsSchema = z.object({
  date: z.string().min(1, "Date is required"), // "YYYY-MM-DD"
  studioRoomId: z.string().nullable().optional(),
});

export type GetOccupiedSlotsInput = z.infer<typeof getOccupiedSlotsSchema>;
