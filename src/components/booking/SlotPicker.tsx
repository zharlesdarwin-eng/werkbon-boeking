"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Calendar, Clock, Loader2 } from "lucide-react";
import type { AvailableSlot } from "@/lib/availability";

interface SlotPickerProps {
  organizationId: string;
  serviceDurationMin: number | null;
  selectedDate: string;
  onDateChange: (date: string) => void;
  selectedSlotStartAt: string;
  onSelectSlot: (slot: AvailableSlot | null) => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          2. Kies datum &amp; tijdslot
        </h2>
        <p className="mt-0.5 text-sm text-slate-600">
          Alleen vrije tijdsloten die passen bij de duur van de dienst worden
          getoond.
        </p>
      </div>

      <div className="max-w-xs">
        <label
          htmlFor="booking-date"
          className="block text-xs font-medium text-slate-700"
        >
          Gewenste datum
        </label>
        <div className="relative mt-1.5">
          <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="booking-date"
            type="date"
            min={minDate}
            value={selectedDate}
            onChange={(e) => {
              onDateChange(e.target.value);
              onSelectSlot(null);
            }}
            className="block w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
        </div>
      </div>

      {!serviceDurationMin ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          Kies eerst een dienst om beschikbare tijdsloten te zien.
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-8 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          Beschikbare tijdsloten laden...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : slots.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
          <p>
            Geen vrije tijdsloten beschikbaar op deze datum. Kies een andere
            dag.
          </p>
          {nextAvailableDate && (
            <button
              type="button"
              onClick={() => {
                onDateChange(nextAvailableDate);
                onSelectSlot(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Ga naar eerstvolgende beschikbare dag ({nextAvailableDate})
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {slots.map((slot) => {
            const isSelected = slot.startAt === selectedSlotStartAt;
            return (
              <button
                key={slot.startAt}
                type="button"
                onClick={() => onSelectSlot(slot)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-medium transition ${
                  isSelected
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-800 hover:border-slate-400"
                }`}
              >
                <Clock className="h-3.5 w-3.5 opacity-75" />
                {slot.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
