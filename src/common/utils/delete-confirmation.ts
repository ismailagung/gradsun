export const DELETE_CONFIRMATION_KEYWORD = "HAPUS";

/** Validates whether user input matches the required confirmation keyword (`HAPUS`). */
export function matchesDeleteConfirmationKeyword(input?: string | null): boolean {
  return (input ?? "").trim().toUpperCase() === DELETE_CONFIRMATION_KEYWORD;
}
