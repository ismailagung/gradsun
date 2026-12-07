import { z } from "zod";

export const deleteGalleriesSchema = z.object({
  ids: z.array(z.string().trim().min(1)).min(1, "Select at least one gallery"),
  confirmationText: z.string(),
});

export type DeleteGalleriesInput = z.infer<typeof deleteGalleriesSchema>;
