export const DELETE_CONFIRMATION_KEYWORD = "HAPUS";

export interface DeletionCandidate {
  status: string;
  paymentStatus: string;
}

/**
 * Returns true when a reservation can be permanently deleted from booking history:
 * either cancelled (`CANCELLED`) or fully paid (`PAID_FULL`, with keyword confirmation).
 */
export function isBookingDeletionAllowed(status: string, paymentStatus: string): boolean {
  return status === "CANCELLED" || paymentStatus === "PAID_FULL";
}

/**
 * Returns true when deleting any of the selected bookings requires typing
 * the explicit `HAPUS` confirmation keyword (i.e. any record is `PAID_FULL`).
 */
export function requiresDeleteConfirmationKeyword(items: DeletionCandidate[]): boolean {
  return items.some((item) => item.paymentStatus === "PAID_FULL");
}

/** Validates whether user input matches the required confirmation keyword. */
export function matchesDeleteConfirmationKeyword(input?: string | null): boolean {
  return (input ?? "").trim().toUpperCase() === DELETE_CONFIRMATION_KEYWORD;
}
