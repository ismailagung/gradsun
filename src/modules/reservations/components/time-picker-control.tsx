"use client";

import { cn } from "cn";
import { Check, Clock, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  calculateAvailableHours,
  isMinuteWithinOperatingHours,
} from "../services/slot-calculator.service";

export interface TimePickerControlLabels {
  sessionStartTimeLabel: string;
  hour: string;
  minute: string;
  period?: string;
  bufferTitle: string;
  bufferDesc: string;
  statusAvailable: string;
  statusConflict: string;
  statusDetail: string;
  conflictDetail: string;
  durationEst: string;
  bookedBadge: string;
  availableBadge: string;
  placeholder: string;
}

export interface OccupiedSessionSlot {
  startTime: string;
  endTime: string;
  status?: string;
}

interface TimePickerControlProps {
  initialHour?: string;
  initialMinute?: string;
  initialHasSelected?: boolean;
  labels: TimePickerControlLabels;
  onChange?: (time: string) => void;
  operatingHoursStart?: string;
  operatingHoursEnd?: string;
  occupiedSlots?: OccupiedSessionSlot[];
  durationMinutes?: number;
}

const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

function parseTimeToMinutes(timeStr: string): number {
  const [h = "0", m = "0"] = timeStr.split(":");
  return Number.parseInt(h, 10) * 60 + Number.parseInt(m, 10);
}

function checkSlotConflict(
  proposedTime: string,
  durationMinutes: number,
  occupiedSlots: OccupiedSessionSlot[],
): boolean {
  if (!occupiedSlots || occupiedSlots.length === 0) return false;
  const startMin = parseTimeToMinutes(proposedTime);
  const endMin = startMin + durationMinutes;

  return occupiedSlots.some((slot) => {
    const sStart = parseTimeToMinutes(slot.startTime);
    const sEnd = parseTimeToMinutes(slot.endTime);
    return Math.max(startMin, sStart) < Math.min(endMin, sEnd);
  });
}

export function TimePickerControl({
  initialHour = "16",
  initialMinute = "30",
  initialHasSelected = false,
  labels,
  onChange,
  operatingHoursStart = "08:00",
  operatingHoursEnd = "18:00",
  occupiedSlots = [],
  durationMinutes = 60,
}: TimePickerControlProps) {
  const availableHours = calculateAvailableHours(operatingHoursStart, operatingHoursEnd);

  const defaultHour = availableHours.includes(initialHour)
    ? initialHour
    : availableHours[availableHours.length - 1] || "08";

  const [isOpen, setIsOpen] = useState(false);
  const [hasSelected, setHasSelected] = useState(initialHasSelected);
  const [selectedHour, setSelectedHour] = useState(defaultHour);
  const [selectedMinute, setSelectedMinute] = useState(initialMinute);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync selectedHour if availableHours changes (e.g. settings change)
  useEffect(() => {
    if (!availableHours.includes(selectedHour)) {
      const fallback = availableHours[availableHours.length - 1] || "08";
      setSelectedHour(fallback);
      onChange?.(`${fallback}:${selectedMinute}`);
    }
  }, [availableHours, selectedHour, selectedMinute, onChange]);

  const isCurrentConflict =
    !isMinuteWithinOperatingHours(
      selectedHour,
      selectedMinute,
      operatingHoursStart,
      operatingHoursEnd,
    ) || checkSlotConflict(`${selectedHour}:${selectedMinute}`, durationMinutes, occupiedSlots);

  const startTotalMinutes = parseTimeToMinutes(`${selectedHour}:${selectedMinute}`);
  const endTotalMinutes = startTotalMinutes + durationMinutes;
  const endHour = Math.floor(endTotalMinutes / 60);
  const endMinute = endTotalMinutes % 60;
  const formattedEndTime = `${String(endHour).padStart(2, "0")}:${String(endMinute).padStart(2, "0")} WIB`;

  // Close popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const formattedTime = `${selectedHour}:${selectedMinute} WIB`;

  return (
    <div ref={containerRef} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: Input Trigger & Floating Popover (5 cols) */}
        <div className="md:col-span-5 flex flex-col gap-1.5 relative">
          {/* Label matching screenshot */}
          <div className="flex items-center gap-1">
            <span className="text-xs font-bold text-foreground tracking-wider uppercase font-serif">
              {labels.sessionStartTimeLabel}
            </span>
            <span className="text-destructive font-bold text-sm leading-none">{"*"}</span>
          </div>

          {/* Input Box Trigger (as in user screenshot) */}
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsOpen((prev) => !prev)}
            className={cn(
              "relative flex items-center justify-between h-11 md:h-10 w-full px-3.5 rounded-xl border border-border bg-card cursor-pointer select-none transition-all shadow-2xs hover:border-primary/50 text-foreground font-normal",
              isOpen && "border-primary ring-2 ring-primary/20",
              isCurrentConflict &&
                "border-destructive text-destructive ring-1 ring-destructive/40 bg-destructive/5 hover:border-destructive/60",
            )}
          >
            <Clock
              className={cn(
                "size-4 shrink-0",
                isCurrentConflict ? "text-destructive" : "text-muted-foreground",
              )}
            />
            <span
              className={cn(
                "font-mono text-xs font-semibold tracking-wider",
                isCurrentConflict && "text-destructive line-through",
                !isCurrentConflict && hasSelected && "text-foreground",
                !hasSelected && "text-muted-foreground",
              )}
            >
              {hasSelected ? formattedTime : "-- : --"}
            </span>
            {isCurrentConflict ? (
              <X className="size-4 text-destructive shrink-0" />
            ) : (
              <Clock className="size-4 text-muted-foreground shrink-0" />
            )}
          </Button>

          {/* Floating 2-Column 24-Hour Time Picker (ONLY opens when clicked!) */}
          {isOpen && (
            <div className="absolute z-50 top-full mt-2 left-0 w-64 max-w-[calc(100vw-3rem)] rounded-2xl border border-border bg-card/95 backdrop-blur-md p-3 shadow-xl animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/60">
                <span className="text-[11px] font-semibold text-foreground font-serif">
                  {labels.sessionStartTimeLabel}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setIsOpen(false)}
                  className="size-5 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </Button>
              </div>

              {/* 2 Columns: Hour (00-23) & Minute (00-55) */}
              <div className="grid grid-cols-2 gap-2">
                {/* Column 1: Hour (00-23) */}
                <div className="flex flex-col">
                  <span className="text-[10px] font-semibold text-center text-muted-foreground uppercase tracking-wider pb-1.5 border-b border-border/50">
                    {labels.hour}
                  </span>
                  <div className="flex flex-col gap-1 max-h-48 overflow-y-auto py-1 pr-1">
                    {availableHours.map((hr) => {
                      const isSelected = selectedHour === hr;
                      const isHourFullyBooked = MINUTES.every((m) => {
                        const isWithinHours = isMinuteWithinOperatingHours(
                          hr,
                          m,
                          operatingHoursStart,
                          operatingHoursEnd,
                        );
                        return (
                          !isWithinHours ||
                          checkSlotConflict(`${hr}:${m}`, durationMinutes, occupiedSlots)
                        );
                      });

                      return (
                        <Button
                          key={hr}
                          type="button"
                          variant={
                            isHourFullyBooked && isSelected
                              ? "destructive"
                              : isSelected
                                ? "default"
                                : "ghost"
                          }
                          size="sm"
                          title={isHourFullyBooked ? labels.bookedBadge : undefined}
                          onClick={() => {
                            setSelectedHour(hr);
                            setHasSelected(true);
                            let nextMinute = selectedMinute;
                            if (
                              !isMinuteWithinOperatingHours(
                                hr,
                                selectedMinute,
                                operatingHoursStart,
                                operatingHoursEnd,
                              )
                            ) {
                              const validMin =
                                MINUTES.find((m) =>
                                  isMinuteWithinOperatingHours(
                                    hr,
                                    m,
                                    operatingHoursStart,
                                    operatingHoursEnd,
                                  ),
                                ) || "00";
                              nextMinute = validMin;
                              setSelectedMinute(validMin);
                            }
                            onChange?.(`${hr}:${nextMinute}`);
                          }}
                          className={cn(
                            "h-8 w-full font-mono text-xs justify-center transition-colors cursor-pointer",
                            isHourFullyBooked &&
                              isSelected &&
                              "bg-destructive text-destructive-foreground line-through font-bold shadow-xs hover:bg-destructive/90",
                            isHourFullyBooked &&
                              !isSelected &&
                              "line-through text-destructive/80 bg-destructive/5 hover:bg-destructive/15",
                            !isHourFullyBooked &&
                              isSelected &&
                              "bg-primary text-primary-foreground font-bold shadow-xs hover:bg-primary/90",
                            !isHourFullyBooked &&
                              !isSelected &&
                              "hover:bg-secondary text-foreground",
                          )}
                        >
                          <span>{hr}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>

                {/* Column 2: Minute (00-55) */}
                <div className="flex flex-col border-l border-border/50 pl-2">
                  <span className="text-[10px] font-semibold text-center text-muted-foreground uppercase tracking-wider pb-1.5 border-b border-border/50">
                    {labels.minute}
                  </span>
                  <div className="flex flex-col gap-1 max-h-48 overflow-y-auto py-1 pr-0.5">
                    {MINUTES.map((min) => {
                      const isSelected = selectedMinute === min;
                      const isWithinHours = isMinuteWithinOperatingHours(
                        selectedHour,
                        min,
                        operatingHoursStart,
                        operatingHoursEnd,
                      );
                      const isMinuteBooked = checkSlotConflict(
                        `${selectedHour}:${min}`,
                        durationMinutes,
                        occupiedSlots,
                      );

                      return (
                        <Button
                          key={min}
                          type="button"
                          variant={
                            isMinuteBooked && isSelected
                              ? "destructive"
                              : isSelected && isWithinHours
                                ? "default"
                                : "ghost"
                          }
                          size="sm"
                          disabled={!isWithinHours}
                          title={isMinuteBooked ? labels.bookedBadge : undefined}
                          onClick={() => {
                            setSelectedMinute(min);
                            setHasSelected(true);
                            onChange?.(`${selectedHour}:${min}`);
                          }}
                          className={cn(
                            "h-8 w-full font-mono text-xs justify-center transition-colors",
                            !isWithinHours &&
                              "opacity-30 cursor-not-allowed text-muted-foreground hover:bg-transparent",
                            isWithinHours &&
                              isMinuteBooked &&
                              isSelected &&
                              "cursor-pointer bg-destructive text-destructive-foreground line-through font-bold shadow-xs hover:bg-destructive/90",
                            isWithinHours &&
                              isMinuteBooked &&
                              !isSelected &&
                              "cursor-pointer line-through text-destructive/80 bg-destructive/5 hover:bg-destructive/15",
                            isWithinHours &&
                              !isMinuteBooked &&
                              isSelected &&
                              "bg-primary text-primary-foreground font-bold shadow-xs hover:bg-primary/90",
                            isWithinHours &&
                              !isMinuteBooked &&
                              !isSelected &&
                              "hover:bg-secondary text-foreground",
                          )}
                        >
                          <span>{min}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Popover footer: booked explanation or confirm available */}
              <div className="pt-2 mt-2 border-t border-border/50 space-y-2">
                {isCurrentConflict && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-2 text-[10px] leading-relaxed text-destructive">
                    <div className="font-semibold flex items-center gap-1 mb-0.5">
                      <X className="size-3 shrink-0" />
                      <span>{labels.bookedBadge}</span>
                    </div>
                    <p>{labels.conflictDetail}</p>
                  </div>
                )}
                <Button
                  type="button"
                  variant={isCurrentConflict ? "outline" : "default"}
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "w-full text-xs font-medium h-7",
                    isCurrentConflict &&
                      "border-destructive/40 text-destructive hover:bg-destructive/10",
                  )}
                >
                  {isCurrentConflict ? (
                    <X className="size-3 mr-1" />
                  ) : (
                    <Check className="size-3 mr-1" />
                  )}
                  <span>{isCurrentConflict ? labels.statusConflict : labels.availableBadge}</span>
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Buffer Warning Callout & Confirmation Box (7 cols) */}
        <div className="md:col-span-7 flex flex-col gap-3">
          {/* Yellow Buffer Callout Box */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <Clock className="size-4 shrink-0" />
              <span className="text-xs font-bold font-serif">{labels.bufferTitle}</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-900/80 dark:text-amber-200/80">
              {labels.bufferDesc}
            </p>
          </div>

          {/* Status Confirmation / Conflict Box */}
          {hasSelected &&
            (isCurrentConflict ? (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 flex flex-col gap-2 animate-in fade-in">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-destructive">
                    <X className="size-4 shrink-0" />
                    <span className="text-xs font-bold font-serif">{labels.statusConflict}</span>
                  </div>
                  <Badge variant="destructive" className="text-[10px] font-semibold shrink-0">
                    {labels.bookedBadge}
                  </Badge>
                </div>
                <p className="text-[11px] leading-relaxed text-destructive font-medium">
                  {labels.conflictDetail}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex flex-col gap-2 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <Check className="size-4 shrink-0" />
                    <span className="text-xs font-bold font-serif">{labels.statusAvailable}</span>
                  </div>
                  <Badge className="text-[10px] bg-emerald-600 text-white dark:bg-emerald-500 font-semibold">
                    {labels.availableBadge}
                  </Badge>
                </div>
                <p className="text-[11px] leading-relaxed text-emerald-900/80 dark:text-emerald-200/80 font-medium">
                  {`${formattedTime} • `}
                  {labels.statusDetail}
                </p>
                <div className="pt-2 border-t border-emerald-500/20 flex items-center gap-1.5 text-[10px] text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="size-3 shrink-0" />
                  <span>
                    {`${formattedTime} – ${formattedEndTime} (${durationMinutes} ${labels.minute})`}
                  </span>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
