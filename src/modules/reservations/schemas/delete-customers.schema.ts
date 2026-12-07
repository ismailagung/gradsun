import { z } from "zod";

export const deleteCustomersSchema = z.object({
  customerIds: z.array(z.string().trim().min(1)).min(1, "Select at least one customer"),
  confirmationText: z.string(),
});

export type DeleteCustomersInput = z.infer<typeof deleteCustomersSchema>;
