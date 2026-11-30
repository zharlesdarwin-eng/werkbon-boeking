"use client";

import { useMemo, useState, useTransition } from "react";
import { Download, Loader2, Save, Search, StickyNote } from "lucide-react";
import { updateBookingAction } from "@/app/(dashboard)/dashboard/actions";
import { BookingStatusBadge } from "@/components/dashboard/BookingStatusBadge";
import { formatEur } from "@/lib/pricing";
import { BOOKING_STATUSES } from "@/lib/validators/booking";
import type { Booking, BookingStatus } from "@/types/database";

export interface DashboardBookingRow extends Booking {
  service_name: string;
  service_duration_min: number;
}

interface BookingsTableProps {
  bookings: DashboardBookingRow[];
}

type StatusFilter = "alle" | BookingStatus;

const FILTER_OPTIONS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "alle", label: "Alle" },
  { value: "nieuw", label: "Nieuw" },
  { value: "bevestigd", label: "Bevestigd" },
  { value: "afgerond", label: "Afgerond" },
  { value: "geannuleerd", label: "Geannuleerd" },
];

const STATUS_LABELS: Record<BookingStatus, string> = {
  nieuw: "Nieuw",
  bevestigd: "Bevestigd",
  afgerond: "Afgerond",
  geannuleerd: "Geannuleerd",
};

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function BookingsTable({ bookings }: BookingsTableProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("alle");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredBookings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (statusFilter !== "alle" && booking.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      const refCode = `wb-${booking.id.slice(0, 8).toLowerCase()}`;
      return (
        booking.customer_name.toLowerCase().includes(query) ||
        booking.customer_email.toLowerCase().includes(query) ||
        refCode.includes(query)
      );
    });
  }, [bookings, statusFilter, searchQuery]);

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (statusFilter !== "alle") {
      params.set("status", statusFilter);
    }
    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    const qs = params.toString();
    return qs ? `/api/bookings/export?${qs}` : "/api/bookings/export";
  }, [statusFilter, searchQuery]);

  function handleStatusChange(booking: DashboardBookingRow, nextStatus: BookingStatus) {
    setFeedbackError(null);
    startTransition(async () => {
      const result = await updateBookingAction({
        bookingId: booking.id,
        status: nextStatus,
      });
      if (result.error) {
        setFeedbackError(result.error);
      }
    });
  }

  function handleSaveNotes(booking: DashboardBookingRow) {
    setFeedbackError(null);
    const draft = notesDrafts[booking.id] ?? booking.internal_notes ?? "";
    startTransition(async () => {
      const result = await updateBookingAction({
        bookingId: booking.id,
        status: booking.status,
        internalNotes: draft,
      });
      if (result.error) {
        setFeedbackError(result.error);
      } else {
        setEditingNotesId(null);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Zoek op klant, e-mail of ref..."
              className="w-full rounded-lg border border-slate-300 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-slate-500" />
            CSV-export
          </a>
        </div>
      </div>

      {feedbackError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {feedbackError}
        </div>
      )}

      {filteredBookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-slate-900">
            Geen boekingen gevonden
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Pas uw zoekopdracht of statusfilter aan, of deel uw publieke
            boekingslink met klanten.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Tijdslot &amp; Ref</th>
                  <th className="px-4 py-3">Klant</th>
                  <th className="px-4 py-3">Dienst &amp; Notities</th>
                  <th className="px-4 py-3">Richtprijs</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Acties</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredBookings.map((booking) => {
                  const refCode = `WB-${booking.id.slice(0, 8).toUpperCase()}`;
                  const isEditingNotes = editingNotesId === booking.id;
                  const noteValue =
                    notesDrafts[booking.id] ?? booking.internal_notes ?? "";

                  return (
                    <tr key={booking.id} className="align-top hover:bg-slate-50/60">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <p className="font-medium text-slate-900">
                          {formatDateTime(booking.start_at)} –{" "}
                          {formatTime(booking.end_at)}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-slate-500">
                          {refCode}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-900">
                          {booking.customer_name}
                        </p>
                        <p className="text-xs text-slate-600">
                          {booking.customer_email}
                        </p>
                        {booking.customer_phone && (
                          <p className="text-xs text-slate-500">
                            {booking.customer_phone}
                          </p>
                        )}
                      </td>

                      <td className="max-w-xs px-4 py-4">
                        <p className="font-medium text-slate-900">
                          {booking.service_name}
                        </p>
                        {booking.notes && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                            {booking.notes}
                          </p>
                        )}

                        {isEditingNotes ? (
                          <div className="mt-2 space-y-2">
                            <textarea
                              rows={2}
                              value={noteValue}
                              onChange={(e) =>
                                setNotesDrafts((prev) => ({
                                  ...prev,
                                  [booking.id]: e.target.value,
                                }))
                              }
                              placeholder="Interne werkbon-notitie..."
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleSaveNotes(booking)}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                              >
                                {isPending ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Save className="h-3 w-3" />
                                )}
                                Opslaan
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingNotesId(null)}
                                className="rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                              >
                                Annuleren
                              </button>
                            </div>
                          </div>
                        ) : (
                          booking.internal_notes && (
                            <p className="mt-1.5 rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">
                              <strong>Intern:</strong> {booking.internal_notes}
                            </p>
                          )
                        )}
                      </td>

                      <td className="px-4 py-4 font-semibold whitespace-nowrap text-slate-900">
                        {formatEur(Number(booking.estimated_price_eur))}
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <BookingStatusBadge status={booking.status} />
                      </td>

                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <select
                            aria-label={`Status voor ${booking.customer_name}`}
                            disabled={isPending}
                            value={booking.status}
                            onChange={(e) =>
                              handleStatusChange(
                                booking,
                                e.target.value as BookingStatus,
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none disabled:opacity-50"
                          >
                            {BOOKING_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {STATUS_LABELS[status]}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              setNotesDrafts((prev) => ({
                                ...prev,
                                [booking.id]: booking.internal_notes ?? "",
                              }));
                              setEditingNotesId(
                                isEditingNotes ? null : booking.id,
                              );
                            }}
                            title="Interne notitie bewerken"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                          >
                            <StickyNote className="h-3.5 w-3.5" />
                            Notitie
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
