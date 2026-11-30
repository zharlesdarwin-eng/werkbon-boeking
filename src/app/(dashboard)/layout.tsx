import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarCheck2,
  ClipboardList,
  Clock,
  LogOut,
  Wrench,
} from "lucide-react";
import { getActiveTenantContext } from "@/lib/tenant";
import { signOutAction } from "@/app/(dashboard)/actions";
import { TenantSelector } from "@/components/dashboard/TenantSelector";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const context = await getActiveTenantContext();

  if (!context) {
    redirect("/login");
  }

  const activeOrg = context.activeMembership?.organization ?? null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 text-slate-900"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <CalendarCheck2 className="h-4 w-4" />
              </div>
              <span className="text-base font-semibold tracking-tight">
                WerkBon &amp; Boeking
              </span>
            </Link>

            {activeOrg && (
              <nav className="hidden items-center gap-1 md:flex">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <ClipboardList className="h-4 w-4 text-slate-500" />
                  Boekingen
                </Link>
                <Link
                  href="/dashboard/services"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Wrench className="h-4 w-4 text-slate-500" />
                  Diensten
                </Link>
                <Link
                  href="/dashboard/availability"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Clock className="h-4 w-4 text-slate-500" />
                  Beschikbaarheid
                </Link>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {activeOrg && (
              <TenantSelector
                memberships={context.memberships}
                activeOrganizationId={activeOrg.id}
              />
            )}

            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                Uitloggen
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
