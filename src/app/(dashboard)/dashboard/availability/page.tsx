import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveTenantContext } from "@/lib/tenant";
import { AvailabilityManager } from "@/components/dashboard/AvailabilityManager";
import { CalendarConnectCard } from "@/components/dashboard/CalendarConnectCard";
import {
  DemoCalendarPreview,
  type CalendarPreviewBooking,
} from "@/components/dashboard/DemoCalendarPreview";
import type { BookingStatus } from "@/types/database";

interface BookingRow {
  id: string;
  customer_name: string;
  start_at: string;
  end_at: string;
  status: BookingStatus;
  services: { name: string } | null;
}

export default async function AvailabilityPage() {
  const context = await getActiveTenantContext();

  if (!context) {
    redirect("/login");
  }

  if (!context.activeMembership) {
    redirect("/onboarding");
  }

  const organization = context.activeMembership.organization;
  const supabase = await createClient();

  const [rulesRes, bookingsRes] = await Promise.all([
    supabase
      .from("availability_rules")
      .select("*")
      .eq("organization_id", organization.id)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("bookings")
      .select("id, customer_name, start_at, end_at, status, services(name)")
      .eq("organization_id", organization.id)
      .neq("status", "geannuleerd")
      .order("start_at", { ascending: true }),
  ]);

  if (rulesRes.error) {
    throw new Error(
      `Beschikbaarheid kon niet worden geladen: ${rulesRes.error.message}`,
    );
  }

  const rules = rulesRes.data ?? [];
  const rawBookings = (bookingsRes.data ?? []) as unknown as BookingRow[];
  const previewBookings: CalendarPreviewBooking[] = rawBookings.map((b) => ({
    id: b.id,
    customer_name: b.customer_name,
    service_name: b.services?.name ?? "Dienst",
    start_at: b.start_at,
    end_at: b.end_at,
    status: b.status,
  }));

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    "http://localhost:3000";
  const calendarFeedUrl = `${appUrl}/api/calendar/${organization.calendar_token}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Beschikbaarheid &amp; werktijden
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Stel per weekdag de beschikbare tijdvensters in voor{" "}
            <span className="font-medium text-slate-900">
              {organization.name}
            </span>
            . Alleen binnen deze vensters worden vrije tijdsloten berekend.
          </p>
        </div>
      </div>

      <CalendarConnectCard calendarFeedUrl={calendarFeedUrl} />

      <DemoCalendarPreview rules={rules} bookings={previewBookings} />

      <AvailabilityManager rules={rules} />
    </div>
  );
}
