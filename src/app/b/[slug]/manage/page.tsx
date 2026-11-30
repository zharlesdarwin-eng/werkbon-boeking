import Link from "next/link";
import { CalendarCheck2, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { verifyBookingManageToken } from "@/lib/tokens";
import { formatEur } from "@/lib/pricing";
import { BookingStatusBadge } from "@/components/dashboard/BookingStatusBadge";
import { CancelBookingButton } from "@/components/booking/CancelBookingButton";

export const dynamic = "force-dynamic";

interface ManageBookingPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default async function ManageBookingPage({
  params,
  searchParams,
}: ManageBookingPageProps) {
  const { slug } = await params;
  const { token } = await searchParams;

  const bookingId = token ? verifyBookingManageToken(token) : null;

  if (!bookingId || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
          <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Ongeldige beheerlink
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Deze link is ongeldig of beschadigd. Controleer uw bevestigingsmail
            of maak een nieuwe afspraak.
          </p>
          <Link
            href={`/b/${slug}`}
            className="mt-5 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Terug naar boekingspagina
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: rows, error } = await supabase.rpc("get_booking_for_manage", {
    p_booking_id: bookingId,
  });

  const booking = rows?.[0] ?? null;

  if (error || !booking || booking.organization_slug !== slug) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <h1 className="text-lg font-bold text-slate-900">
            Afspraak niet gevonden
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            We konden deze afspraak niet terugvinden.
          </p>
          <Link
            href={`/b/${slug}`}
            className="mt-5 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Terug naar boekingspagina
          </Link>
        </div>
      </div>
    );
  }

  const referenceCode = `WB-${booking.id.slice(0, 8).toUpperCase()}`;
  const isCancellable =
    (booking.status === "nieuw" || booking.status === "bevestigd") &&
    new Date(booking.start_at).getTime() > Date.now() + 24 * 60 * 60 * 1000;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                {booking.organization_name}
              </p>
              <h1 className="text-lg font-bold text-slate-900">
                Afspraak {referenceCode}
              </h1>
            </div>
          </div>

          <BookingStatusBadge status={booking.status} />
        </div>

        <div className="mt-5 divide-y divide-slate-100 text-sm">
          <div className="flex justify-between py-3">
            <span className="text-slate-500">Klant</span>
            <span className="font-medium text-slate-900">
              {booking.customer_name}
            </span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-slate-500">Dienst</span>
            <span className="font-medium text-slate-900">
              {booking.service_name} ({booking.duration_min} min)
            </span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-slate-500">Tijdslot</span>
            <span className="font-medium text-slate-900">
              {formatDateTime(booking.start_at)}
            </span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-slate-500">Richtprijs</span>
            <span className="font-bold text-slate-900">
              {formatEur(Number(booking.estimated_price_eur))}
            </span>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-6">
          {isCancellable ? (
            <CancelBookingButton token={token} slug={slug} />
          ) : booking.status === "geannuleerd" ? (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              Deze afspraak is geannuleerd.
            </p>
          ) : (
            <p className="rounded-lg bg-slate-100 px-4 py-3 text-xs text-slate-600">
              Online annuleren is alleen mogelijk tot 24 uur voor aanvang van
              de afspraak. Neem rechtstreeks contact op met{" "}
              {booking.organization_name} bij wijzigingen.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
