import { z } from "zod";

export const submitTestimonialSchema = z.object({
  authorName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must not exceed 80 characters"),
  university: z
    .string()
    .trim()
    .min(2, "University must be at least 2 characters")
    .max(120, "University must not exceed 120 characters"),
  comment: z
    .string()
    .trim()
    .min(10, "Comment must be at least 10 characters")
    .max(600, "Comment must not exceed 600 characters"),
  website: z.string().optional(),
});

export type SubmitTestimonialInput = z.infer<typeof submitTestimonialSchema>;
