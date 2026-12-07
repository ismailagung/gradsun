import { z } from "zod";

export const createManualReservationSchema = z.object({
  packageId: z.string().min(1, "Package is required"),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Session date must be YYYY-MM-DD"),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid start time format (HH:mm)"),
  clientName: z.string().trim().min(2, "Client name is required").max(100),
  clientPhone: z.string().trim().min(8, "Valid phone number is required").max(20),
  clientEmail: z.string().email("Invalid email format").nullable().optional().or(z.literal("")),
  instagramHandle: z.string().nullable().optional(),
  campusName: z.string().nullable().optional(),
  status: z.enum(["PENDING_CONFIRMATION", "CONFIRMED"]).default("CONFIRMED"),
  paymentStatus: z.enum(["UNPAID", "DP_PAID", "PAID_FULL"]).default("DP_PAID"),
});

export type CreateManualReservationInput = z.infer<typeof createManualReservationSchema>;
