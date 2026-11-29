export type OrderLifecycleStatus =
  | "PENDING_APPROVAL"
  | "CONFIRMED"
  | "IN_SESSION"
  | "SHOOTING_COMPLETED"
  | "IN_EDITING"
  | "COMPLETED"
  | "CANCELLED";

export interface CalculateOrderLifecycleInput {
  status: string;
  paymentStatus?: string | null;
  sessionDate: Date | string;
  startTime?: string | null;
  durationMinutes?: number | null;
  now?: Date;
}

export interface OrderLifecycleResult {
  status: OrderLifecycleStatus;
  currentStepIndex: number;
  statusKey: string;
  descriptionKey: string;
}

/**
 * Combines a Date object or ISO string with an HH:MM time string into a Date in local time.
 */
export function combineDateAndTime(dateInput: Date | string, timeStr?: string | null): Date {
  const base = new Date(dateInput);
  const result = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, 0, 0, 0);

  if (timeStr?.includes(":")) {
    const [hours, minutes] = timeStr.split(":").map((v) => Number.parseInt(v, 10));
    if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
      result.setHours(hours, minutes, 0, 0);
      return result;
    }
  }

  // Default to 08:00 if no valid time provided
  result.setHours(8, 0, 0, 0);
  return result;
}

/**
 * Calculates the operational order lifecycle status and tracking step.
 * Seamlessly blends time-based graduation session triggers with staff-driven manual controls.
 */
export function calculateOrderLifecycle(input: CalculateOrderLifecycleInput): OrderLifecycleResult {
  const rawStatus = (input.status || "").toUpperCase();

  // 1. Cancelled
  if (rawStatus === "CANCELLED") {
    return {
      status: "CANCELLED",
      currentStepIndex: 0,
      statusKey: "statusCancelled",
      descriptionKey: "statusCancelledDesc",
    };
  }

  // 2. Order Finished & Delivered
  if (rawStatus === "COMPLETED") {
    return {
      status: "COMPLETED",
      currentStepIndex: 5,
      statusKey: "statusCompleted",
      descriptionKey: "statusCompletedDesc",
    };
  }

  // 3. In Editing Phase (Admin-driven)
  if (rawStatus === "EDITING" || rawStatus === "IN_EDITING") {
    return {
      status: "IN_EDITING",
      currentStepIndex: 4,
      statusKey: "statusInEditing",
      descriptionKey: "statusInEditingDesc",
    };
  }

  // 4. Pending Admin Approval (Initial booking state)
  if (
    rawStatus === "PENDING" ||
    rawStatus === "PENDING_CONFIRMATION" ||
    rawStatus === "PENDING_APPROVAL"
  ) {
    return {
      status: "PENDING_APPROVAL",
      currentStepIndex: 0,
      statusKey: "statusPendingApproval",
      descriptionKey: "statusPendingApprovalDesc",
    };
  }

  // 5. Confirmed or Ongoing Photoshoot Session (Time-based triggers)
  const duration = input.durationMinutes || 60;
  const sessionStart = combineDateAndTime(input.sessionDate, input.startTime);
  const sessionEnd = new Date(sessionStart.getTime() + duration * 60 * 1000);
  const now = input.now || new Date();

  if (now < sessionStart) {
    return {
      status: "CONFIRMED",
      currentStepIndex: 1,
      statusKey: "statusScheduled",
      descriptionKey: "statusScheduledDesc",
    };
  }

  if (now >= sessionStart && now <= sessionEnd) {
    return {
      status: "IN_SESSION",
      currentStepIndex: 2,
      statusKey: "statusInSession",
      descriptionKey: "statusInSessionDesc",
    };
  }

  // Session window has ended, now waiting for staff to initiate photo retouching
  return {
    status: "SHOOTING_COMPLETED",
    currentStepIndex: 3,
    statusKey: "statusShootingCompleted",
    descriptionKey: "statusShootingCompletedDesc",
  };
}
