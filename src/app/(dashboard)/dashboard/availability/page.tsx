import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveTenantContext } from "@/lib/tenant";
import { AvailabilityManager } from "@/components/dashboard/AvailabilityManager";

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

  const { data: rules, error } = await supabase
    .from("availability_rules")
    .select("*")
    .eq("organization_id", organization.id)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) {
    throw new Error(
      `Beschikbaarheid kon niet worden geladen: ${error.message}`,
    );
  }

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

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="text-xs font-semibold text-slate-700 uppercase">
          Agenda-abonnement (.ics feed voor Google Calendar / Apple Agenda)
        </p>
        <p className="mt-1 font-mono text-xs break-all text-slate-600">
          {calendarFeedUrl}
        </p>
      </div>

      <AvailabilityManager rules={rules ?? []} />
    </div>
  );
}
