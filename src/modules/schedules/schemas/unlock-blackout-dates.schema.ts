import { z } from "zod";

export const unlockBlackoutDatesSchema = z.object({
  dates: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Each date must be YYYY-MM-DD"))
    .min(1, "Select at least one date to unlock"),
});

export type UnlockBlackoutDatesInput = z.infer<typeof unlockBlackoutDatesSchema>;
