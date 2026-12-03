"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
} from "lucide-react";
import type { AvailableSlot } from "@/lib/availability";

interface SlotPickerProps {
  organizationId: string;
  serviceDurationMin: number | null;
  selectedDate: string;
  onDateChange: (date: string) => void;
  selectedSlotStartAt: string;
  onSelectSlot: (slot: AvailableSlot | null) => void;
}

const WEEKDAY_HEADERS = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"] as const;

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toDateStr(year: number, monthZeroBased: number, day: number): string {
  return `${year}-${String(monthZeroBased + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function SlotPicker({
  organizationId,
  serviceDurationMin,
  selectedDate,
  onDateChange,
  selectedSlotStartAt,
  onSelectSlot,
}: SlotPickerProps) {
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [nextAvailableDate, setNextAvailableDate] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const minDate = getTodayDateString();

  const initialMonth = useMemo(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    return {
      year: y ?? new Date().getFullYear(),
      month: (m ?? new Date().getMonth() + 1) - 1,
    };
  }, [selectedDate]);

  const [viewMonth, setViewMonth] = useState(initialMonth);

  useEffect(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    if (y && m) {
      setViewMonth({ year: y, month: m - 1 });
    }
  }, [selectedDate]);

  useEffect(() => {
    if (!serviceDurationMin || !selectedDate) {
      setSlots([]);
      setNextAvailableDate(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setNextAvailableDate(null);

    const params = new URLSearchParams({
      orgId: organizationId,
      date: selectedDate,
      durationMin: String(serviceDurationMin),
      findNext: "1",
    });

    fetch(`/api/availability?${params.toString()}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = (await res.json()) as {
          slots?: AvailableSlot[];
          nextAvailableDate?: string | null;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(body.error ?? "Kon tijdsloten niet ophalen.");
        }
        return {
          slots: body.slots ?? [],
          nextAvailableDate: body.nextAvailableDate ?? null,
        };
      })
      .then(({ slots: fetchedSlots, nextAvailableDate: nextDate }) => {
        setSlots(fetchedSlots);
        setNextAvailableDate(nextDate);
        if (
          selectedSlotStartAt &&
          !fetchedSlots.some((s) => s.startAt === selectedSlotStartAt)
        ) {
          onSelectSlot(null);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Tijdsloten konden niet worden geladen.",
        );
        setSlots([]);
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, [organizationId, serviceDurationMin, selectedDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const monthLabel = new Intl.DateTimeFormat("nl-NL", {
    month: "long",
    year: "numeric",
  }).format(new Date(viewMonth.year, viewMonth.month, 1));

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewMonth.year, viewMonth.month, 1);
    const daysInMonth = new Date(
      viewMonth.year,
      viewMonth.month + 1,
      0,
    ).getDate();
    // Maandag = 0 .. Zondag = 6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{ day: number; dateStr: string } | null> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        day,
        dateStr: toDateStr(viewMonth.year, viewMonth.month, day),
      });
    }
    return cells;
  }, [viewMonth]);

  function shiftMonth(delta: number) {
    setViewMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 capitalize">
            {monthLabel}
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Vorige maand"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Volgende maand"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500">
          {WEEKDAY_HEADERS.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }
            const isPast = cell.dateStr < minDate;
            const isSelected = cell.dateStr === selectedDate;

            return (
              <button
                key={cell.dateStr}
                type="button"
                disabled={isPast}
                onClick={() => {
                  onDateChange(cell.dateStr);
                  onSelectSlot(null);
                }}
                className={`tabular-nums flex h-9 items-center justify-center rounded-lg text-xs font-medium transition ${
                  isSelected
                    ? "bg-blue-700 font-semibold text-white"
                    : isPast
                      ? "cursor-not-allowed text-slate-300"
                      : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-4">
        <p className="mb-2.5 text-xs font-semibold text-slate-700 uppercase">
          Beschikbare tijdsloten
        </p>

        {!serviceDurationMin ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
            Kies eerst een dienst links.
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-xs text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin" />
            Tijdsloten laden...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        ) : slots.length === 0 ? (
          <div className="space-y-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
            <p>Geen vrije tijdsloten op deze datum.</p>
            {nextAvailableDate && (
              <button
                type="button"
                onClick={() => {
                  onDateChange(nextAvailableDate);
                  onSelectSlot(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-800"
              >
                Eerstvolgende vrije dag ({nextAvailableDate})
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pr-1">
            {slots.map((slot) => {
              const isSelected = slot.startAt === selectedSlotStartAt;
              return (
                <button
                  key={slot.startAt}
                  type="button"
                  onClick={() => onSelectSlot(slot)}
                  className={`tabular-nums inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                    isSelected
                      ? "border-blue-700 bg-blue-700 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/40"
                  }`}
                >
                  <Clock className="h-3 w-3 opacity-75" />
                  {slot.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
