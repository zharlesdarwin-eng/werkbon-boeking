import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveTenantContext } from "@/lib/tenant";
import { ServicesManager } from "@/components/dashboard/ServicesManager";

export default async function ServicesPage() {
  const context = await getActiveTenantContext();

  if (!context) {
    redirect("/login");
  }

  if (!context.activeMembership) {
    redirect("/onboarding");
  }

  const organization = context.activeMembership.organization;
  const supabase = await createClient();

  const { data: services, error } = await supabase
    .from("services")
    .select("*")
    .eq("organization_id", organization.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Diensten konden niet worden geladen: ${error.message}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Diensten &amp; richtprijzen
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Beheer de diensten, doorlooptijden en basisprijzen voor{" "}
          <span className="font-medium text-slate-900">
            {organization.name}
          </span>
          .
        </p>
      </div>

      <ServicesManager services={services ?? []} />
    </div>
  );
}
