import { z } from "zod";

export const updateOwnProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(80, "Display name must not exceed 80 characters"),
});

export type UpdateOwnProfileInput = z.infer<typeof updateOwnProfileSchema>;
