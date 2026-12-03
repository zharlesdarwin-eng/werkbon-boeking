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
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Vaste linker zijbalk (desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white lg:flex">
        <div className="space-y-6 p-5">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-slate-900"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white">
              <CalendarCheck2 className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight">
              WerkBon &amp; Boeking
            </span>
          </Link>

          {activeOrg && (
            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Organisatie
              </p>
              <TenantSelector
                memberships={context.memberships}
                activeOrganizationId={activeOrg.id}
              />
            </div>
          )}

          {activeOrg && (
            <nav className="space-y-1">
              <Link
                href="/dashboard"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <ClipboardList className="h-4 w-4 text-slate-500" />
                Overzicht &amp; Werkbonnen
              </Link>
              <Link
                href="/dashboard/services"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <Wrench className="h-4 w-4 text-slate-500" />
                Diensten &amp; Tarieven
              </Link>
              <Link
                href="/dashboard/availability"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <Clock className="h-4 w-4 text-slate-500" />
                Agenda &amp; Beschikbaarheid
              </Link>
            </nav>
          )}
        </div>

        <div className="border-t border-slate-200 p-4">
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Uitloggen
            </button>
          </form>
        </div>
      </aside>

      {/* Mobiele header */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-slate-200 bg-white lg:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-slate-900"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white">
                <CalendarCheck2 className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold">
                WerkBon &amp; Boeking
              </span>
            </Link>

            <div className="flex items-center gap-2">
              {activeOrg && (
                <TenantSelector
                  memberships={context.memberships}
                  activeOrganizationId={activeOrg.id}
                />
              )}
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>

          {activeOrg && (
            <nav className="flex gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs font-medium">
              <Link
                href="/dashboard"
                className="rounded-lg px-2.5 py-1 text-slate-700 hover:bg-slate-100"
              >
                Overzicht
              </Link>
              <Link
                href="/dashboard/services"
                className="rounded-lg px-2.5 py-1 text-slate-700 hover:bg-slate-100"
              >
                Diensten
              </Link>
              <Link
                href="/dashboard/availability"
                className="rounded-lg px-2.5 py-1 text-slate-700 hover:bg-slate-100"
              >
                Beschikbaarheid
              </Link>
            </nav>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
