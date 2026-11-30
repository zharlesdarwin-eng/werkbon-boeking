import { notFound } from "next/navigation";
import { CalendarCheck2, MapPin, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PublicBookingFlow } from "@/components/booking/PublicBookingFlow";

export const dynamic = "force-dynamic";

interface PublicBookingPageProps {
  params: Promise<{ slug: string }>;
}

export default async function PublicBookingPage({
  params,
}: PublicBookingPageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: orgRows, error: orgError } = await supabase.rpc(
    "get_public_organization_by_slug",
    { target_slug: slug },
  );

  const organization = orgRows?.[0] ?? null;

  if (orgError || !organization) {
    notFound();
  }

  const { data: services, error: servicesError } = await supabase
    .from("services")
    .select("*")
    .eq("organization_id", organization.id)
    .eq("is_active", true)
    .order("base_price_eur", { ascending: true });

  if (servicesError) {
    throw new Error(
      `Diensten konden niet worden geladen: ${servicesError.message}`,
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                {organization.name}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                {organization.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {organization.city}
                  </span>
                )}
                {organization.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {organization.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
            Online afspraak &amp; richtprijs
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {!services || services.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="text-base font-semibold text-slate-900">
              Momenteel geen diensten beschikbaar
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Neem rechtstreeks contact op met {organization.name} via{" "}
              {organization.contact_email}.
            </p>
          </div>
        ) : (
          <PublicBookingFlow
            organizationId={organization.id}
            organizationSlug={organization.slug}
            organizationName={organization.name}
            services={services}
          />
        )}
      </main>
    </div>
  );
}
