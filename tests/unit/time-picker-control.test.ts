import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("TimePickerControl Booked Slot Interaction (TDD)", () => {
  const controlPath = path.join(
    process.cwd(),
    "src/modules/reservations/components/time-picker-control.tsx",
  );

  it("keeps booked hours and booked minutes clickable so clients can inspect conflict details", () => {
    const content = fs.readFileSync(controlPath, "utf-8");

    expect(content).not.toContain("disabled={isHourFullyBooked}");
    expect(content).not.toContain("disabled={isMinuteDisabled}");
    expect(content).toContain("disabled={!isWithinHours}");
  });

  it("displays conflict explanation inside the popover when a booked time is selected", () => {
    const content = fs.readFileSync(controlPath, "utf-8");

    expect(content).toContain("{isCurrentConflict &&");
    expect(content).toContain("labels.conflictDetail");
  });

  it("does not render the 15-minute arrival buffer warning box inside TimePickerControl", () => {
    const content = fs.readFileSync(controlPath, "utf-8");

    expect(content).not.toContain("bufferTitle");
    expect(content).not.toContain("bufferDesc");
    expect(content).not.toContain("bg-amber-500/10");
  });
});
