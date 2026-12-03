"use client";

import { CalendarDays, Clock } from "lucide-react";
import { BookingStatusBadge } from "@/components/dashboard/BookingStatusBadge";
import type { AvailabilityRule, BookingStatus } from "@/types/database";

export interface CalendarPreviewBooking {
  id: string;
  customer_name: string;
  service_name: string;
  start_at: string;
  end_at: string;
  status: BookingStatus;
}

interface DemoCalendarPreviewProps {
  rules: AvailabilityRule[];
  bookings: CalendarPreviewBooking[];
}

function getNextSevenDays(): Array<{
  dateStr: string;
  dayOfWeek: number;
  dayLabel: string;
  dateLabel: string;
}> {
  const result: Array<{
    dateStr: string;
    dayOfWeek: number;
    dayLabel: string;
    dateLabel: string;
  }> = [];

  const base = new Date();
  for (let i = 0; i < 7; i++) {
    const dt = new Date(base);
    dt.setDate(base.getDate() + i);
    const dateStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Amsterdam",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(dt);
    const dayLabel = new Intl.DateTimeFormat("nl-NL", {
      timeZone: "Europe/Amsterdam",
      weekday: "short",
    }).format(dt);
    const dateLabel = new Intl.DateTimeFormat("nl-NL", {
      timeZone: "Europe/Amsterdam",
      day: "numeric",
      month: "short",
    }).format(dt);

    result.push({
      dateStr,
      dayOfWeek: dt.getDay(),
      dayLabel,
      dateLabel,
    });
  }
  return result;
}

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function getAmsterdamDateStr(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function DemoCalendarPreview({
  rules,
  bookings,
}: DemoCalendarPreviewProps) {
  const days = getNextSevenDays();

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            Weekoverzicht agenda (komende 7 dagen)
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          Live weergave van werktijden &amp; geplande afspraken
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((day) => {
          const dayRules = rules.filter((r) => r.day_of_week === day.dayOfWeek);
          const dayBookings = bookings.filter(
            (b) =>
              b.status !== "geannuleerd" &&
              getAmsterdamDateStr(b.start_at) === day.dateStr,
          );

          return (
            <div
              key={day.dateStr}
              className={`flex min-h-[150px] flex-col rounded-lg border p-3 ${
                dayRules.length > 0
                  ? "border-slate-200 bg-slate-50/60"
                  : "border-slate-100 bg-slate-50/30 opacity-70"
              }`}
            >
              <div className="border-b border-slate-200 pb-2">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  {day.dayLabel}
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {day.dateLabel}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {dayRules.length > 0
                    ? dayRules
                        .map(
                          (r) =>
                            `${r.start_time.slice(0, 5)}–${r.end_time.slice(0, 5)}`,
                        )
                        .join(", ")
                    : "Gesloten"}
                </p>
              </div>

              <div className="mt-2.5 flex-1 space-y-2">
                {dayBookings.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    {dayRules.length > 0 ? "Nog geen afspraken" : "—"}
                  </p>
                ) : (
                  dayBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="rounded-md border border-slate-200 bg-white p-2 shadow-2xs"
                    >
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-900">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {formatTime(booking.start_at)}–
                        {formatTime(booking.end_at)}
                      </div>
                      <p className="mt-0.5 truncate text-xs font-medium text-slate-800">
                        {booking.customer_name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {booking.service_name}
                      </p>
                      <div className="mt-1.5">
                        <BookingStatusBadge status={booking.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
