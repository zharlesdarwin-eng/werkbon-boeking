"use client";

import { useMemo, useState, useTransition } from "react";
import { Download, Loader2, Save, Search, X } from "lucide-react";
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
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    null,
  );
  const [notesDraft, setNotesDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState<BookingStatus>("nieuw");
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

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) ?? null,
    [bookings, selectedBookingId],
  );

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

  function openSheet(booking: DashboardBookingRow) {
    setFeedbackError(null);
    setSelectedBookingId(booking.id);
    setStatusDraft(booking.status);
    setNotesDraft(booking.internal_notes ?? "");
  }

  function handleSaveSheet() {
    if (!selectedBooking) return;
    setFeedbackError(null);
    startTransition(async () => {
      const result = await updateBookingAction({
        bookingId: selectedBooking.id,
        status: statusDraft,
        internalNotes: notesDraft,
      });
      if (result.error) {
        setFeedbackError(result.error);
      } else {
        setSelectedBookingId(null);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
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
              className="w-full rounded-lg border border-slate-200 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
            />
          </div>

          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-slate-500" />
            CSV-export
          </a>
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-slate-900">
            Geen boekingen gevonden
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Pas uw zoekopdracht of statusfilter aan.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Werkbon &amp; Tijdslot</th>
                  <th className="px-4 py-3">Klant</th>
                  <th className="px-4 py-3">Dienst</th>
                  <th className="px-4 py-3">Richtprijs</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredBookings.map((booking) => {
                  const refCode = `WB-${booking.id.slice(0, 8).toUpperCase()}`;

                  return (
                    <tr
                      key={booking.id}
                      onClick={() => openSheet(booking)}
                      className="cursor-pointer transition hover:bg-slate-50"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="tabular-nums font-mono text-xs font-semibold text-slate-900">
                          {refCode}
                        </p>
                        <p className="tabular-nums mt-0.5 text-xs text-slate-600">
                          {formatDateTime(booking.start_at)} –{" "}
                          {formatTime(booking.end_at)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">
                          {booking.customer_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {booking.customer_email}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-slate-700">
                        {booking.service_name}
                      </td>

                      <td className="tabular-nums px-4 py-3.5 font-semibold whitespace-nowrap text-slate-900">
                        {formatEur(Number(booking.estimated_price_eur))}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <BookingStatusBadge status={booking.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slide-over Sheet aan de rechterkant */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/20 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-md flex-col justify-between border-l border-slate-200 bg-white p-6">
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="tabular-nums font-mono text-xs font-semibold text-slate-500">
                    WB-{selectedBooking.id.slice(0, 8).toUpperCase()}
                  </p>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                    {selectedBooking.customer_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBookingId(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {feedbackError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {feedbackError}
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Dienst</span>
                  <span className="font-semibold text-slate-900">
                    {selectedBooking.service_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tijdslot</span>
                  <span className="tabular-nums font-medium text-slate-900">
                    {formatDateTime(selectedBooking.start_at)} –{" "}
                    {formatTime(selectedBooking.end_at)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Richtprijs</span>
                  <span className="tabular-nums font-bold text-slate-900">
                    {formatEur(Number(selectedBooking.estimated_price_eur))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">E-mail</span>
                  <span className="text-slate-900">
                    {selectedBooking.customer_email}
                  </span>
                </div>
                {selectedBooking.customer_phone && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Telefoon</span>
                    <span className="tabular-nums text-slate-900">
                      {selectedBooking.customer_phone}
                    </span>
                  </div>
                )}
              </div>

              {selectedBooking.notes && (
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Klantomschrijving
                  </p>
                  <p className="mt-1 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
                    {selectedBooking.notes}
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="sheet-status"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Status
                </label>
                <select
                  id="sheet-status"
                  value={statusDraft}
                  onChange={(e) =>
                    setStatusDraft(e.target.value as BookingStatus)
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
                >
                  {BOOKING_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sheet-notes"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Interne werkbon-notities
                </label>
                <textarea
                  id="sheet-notes"
                  rows={4}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Notities voor uzelf of uw monteur..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setSelectedBookingId(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Sluiten
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleSaveSheet}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Opslaan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
