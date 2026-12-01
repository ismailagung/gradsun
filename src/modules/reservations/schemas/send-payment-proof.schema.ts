import { z } from "zod";

export const MAX_PAYMENT_PROOF_BYTES = 4 * 1024 * 1024;
export const ALLOWED_PAYMENT_PROOF_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const sendPaymentProofSchema = z.object({
  bookingCode: z.string().trim().min(1, "Booking code is required"),
  fileName: z.string().trim().min(1, "File name is required"),
  mimeType: z
    .string()
    .refine(
      (type) => ALLOWED_PAYMENT_PROOF_MIME_TYPES.has(type),
      "Only JPG, PNG, or WebP images are supported",
    ),
  fileSize: z
    .number()
    .int()
    .positive("File cannot be empty")
    .max(MAX_PAYMENT_PROOF_BYTES, "Payment proof image must be 4 MB or smaller"),
  fileBytes: z.instanceof(Uint8Array),
});

export type SendPaymentProofInput = z.infer<typeof sendPaymentProofSchema>;

export const sendPaymentProofFormSchema = z.instanceof(FormData).superRefine((fd, ctx) => {
  const bookingCode = fd.get("bookingCode");
  const file = fd.get("file");

  if (typeof bookingCode !== "string" || bookingCode.trim().length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["bookingCode"],
      message: "Booking code is required",
    });
  }

  if (!(file instanceof File)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["file"],
      message: "Payment proof image file is required",
    });
    return;
  }

  if (!ALLOWED_PAYMENT_PROOF_MIME_TYPES.has(file.type)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["file"],
      message: "Only JPG, PNG, or WebP images are supported",
    });
  }

  if (file.size <= 0 || file.size > MAX_PAYMENT_PROOF_BYTES) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["file"],
      message: "Payment proof image must be 4 MB or smaller",
    });
  }
});
