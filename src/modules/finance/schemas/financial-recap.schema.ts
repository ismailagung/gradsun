import { z } from "zod";

export const DATE_BASIS_OPTIONS = ["sessionDate", "createdAt"] as const;
export const PAYMENT_FILTER_OPTIONS = ["ALL", "PAID_FULL", "DP_PAID", "UNPAID"] as const;

export const getFinancialRecapSchema = z
  .object({
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD"),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be YYYY-MM-DD"),
    dateBasis: z.enum(DATE_BASIS_OPTIONS).default("sessionDate"),
    paymentFilter: z.enum(PAYMENT_FILTER_OPTIONS).default("ALL"),
  })
  .refine((data) => data.startDate <= data.endDate, {
    path: ["endDate"],
    message: "Start date cannot be after end date",
  });

export type GetFinancialRecapInput = z.infer<typeof getFinancialRecapSchema>;
