import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarClock,
  ExternalLink,
  MapPin,
  Shield,
  Wrench,
} from "lucide-react";
import {
  BookingsTable,
  type DashboardBookingRow,
} from "@/components/dashboard/BookingsTable";
import { createClient } from "@/lib/supabase/server";
import { getActiveTenantContext } from "@/lib/tenant";
import type { Booking } from "@/types/database";

interface DashboardPageProps {
  searchParams: Promise<{ org?: string }>;
}

interface BookingWithService extends Booking {
  services: { name: string; duration_min: number } | null;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const params = await searchParams;
  const context = await getActiveTenantContext(params.org ?? null);

  if (!context) {
    redirect("/login");
  }

  if (!context.activeMembership) {
    redirect("/onboarding");
  }

  const { organization, role } = context.activeMembership;
  const supabase = await createClient();

  const [servicesRes, rulesRes, bookingsRes] = await Promise.all([
    supabase
      .from("services")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organization.id),
    supabase
      .from("availability_rules")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organization.id),
    supabase
      .from("bookings")
      .select("*, services(name, duration_min)")
      .eq("organization_id", organization.id)
      .order("start_at", { ascending: false }),
  ]);

  if (bookingsRes.error) {
    throw new Error(
      `Boekingen konden niet worden geladen: ${bookingsRes.error.message}`,
    );
  }

  const servicesCount = servicesRes.count ?? 0;
  const rulesCount = rulesRes.count ?? 0;
  const rawBookings = (bookingsRes.data ?? []) as unknown as BookingWithService[];

  const bookings: DashboardBookingRow[] = rawBookings.map((row) => ({
    ...row,
    service_name: row.services?.name ?? "Onbekende dienst",
    service_duration_min: row.services?.duration_min ?? 0,
  }));

  const openBookingsCount = bookings.filter(
    (b) => b.status === "nieuw" || b.status === "bevestigd",
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {organization.name}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              <Shield className="h-3 w-3" />
              {role === "owner" ? "Eigenaar" : "Medewerker"}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600">
            {organization.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-slate-400" />
                {organization.city}
              </span>
            )}
            <span>{organization.contact_email}</span>
          </div>
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <span className="text-xs font-medium text-slate-500">
            Publieke boekingspagina
          </span>
          <Link
            href={`/b/${organization.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
          >
            /b/{organization.slug}
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-sm font-medium text-slate-500">
            Openstaande boekingen
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {openBookingsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {bookings.length} totaal geregistreerd
          </p>
        </div>

        <Link
          href="/dashboard/services"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Diensten</p>
            <Wrench className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {servicesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Beheer diensten &amp; richtprijzen →
          </p>
        </Link>

        <Link
          href="/dashboard/availability"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Beschikbaarheidsregels
            </p>
            <CalendarClock className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{rulesCount}</p>
          <p className="mt-1 text-xs text-slate-500">
            Beheer werkdagen &amp; tijden →
          </p>
        </Link>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Boekingen &amp; offerte-aanvragen
          </h2>
          <p className="text-sm text-slate-600">
            Filter op status, werk de voortgang bij of exporteer naar CSV.
          </p>
        </div>

        <BookingsTable bookings={bookings} />
      </section>
    </div>
  );
}
