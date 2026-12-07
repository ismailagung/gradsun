import { z } from "zod";

export const approveTestimonialsSchema = z.object({
  ids: z.array(z.string().trim().min(1)).min(1, "Select at least one testimonial"),
});

export const deleteTestimonialsSchema = z.object({
  ids: z.array(z.string().trim().min(1)).min(1, "Select at least one testimonial"),
  confirmationText: z.string().optional(),
});

export type ApproveTestimonialsInput = z.infer<typeof approveTestimonialsSchema>;
export type DeleteTestimonialsInput = z.infer<typeof deleteTestimonialsSchema>;
