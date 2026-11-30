"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveTenantContext } from "@/lib/tenant";
import { serviceSchema } from "@/lib/validators/service";

export interface ServiceActionState {
  error: string | null;
  success?: string | null;
  fieldErrors?: Partial<
    Record<"name" | "description" | "duration_min" | "base_price_eur", string>
  >;
}

async function requireActiveOrgId(): Promise<string> {
  const context = await getActiveTenantContext();
  if (!context) {
    redirect("/login");
  }
  if (!context.activeMembership) {
    redirect("/onboarding");
  }
  return context.activeMembership.organization.id;
}

function extractServiceFieldErrors(
  issues: ReadonlyArray<{ path: (string | number)[]; message: string }>,
): ServiceActionState["fieldErrors"] {
  const fieldErrors: ServiceActionState["fieldErrors"] = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (
      key === "name" ||
      key === "description" ||
      key === "duration_min" ||
      key === "base_price_eur"
    ) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function createServiceAction(
  _prevState: ServiceActionState,
  formData: FormData,
): Promise<ServiceActionState> {
  const organizationId = await requireActiveOrgId();

  const parsed = serviceSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    duration_min: formData.get("duration_min"),
    base_price_eur: formData.get("base_price_eur"),
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    return {
      error: "Controleer de gemarkeerde velden.",
      fieldErrors: extractServiceFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("services").insert({
    organization_id: organizationId,
    name: parsed.data.name,
    description: parsed.data.description || null,
    duration_min: parsed.data.duration_min,
    base_price_eur: Math.round(parsed.data.base_price_eur * 100) / 100,
    is_active: parsed.data.is_active,
  });

  if (error) {
    return {
      error: `Dienst kon niet worden opgeslagen: ${error.message}`,
    };
  }

  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard");
  return { error: null, success: "Dienst toegevoegd." };
}

export async function updateServiceAction(
  serviceId: string,
  _prevState: ServiceActionState,
  formData: FormData,
): Promise<ServiceActionState> {
  const organizationId = await requireActiveOrgId();

  const parsed = serviceSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    duration_min: formData.get("duration_min"),
    base_price_eur: formData.get("base_price_eur"),
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    return {
      error: "Controleer de gemarkeerde velden.",
      fieldErrors: extractServiceFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      duration_min: parsed.data.duration_min,
      base_price_eur: Math.round(parsed.data.base_price_eur * 100) / 100,
      is_active: parsed.data.is_active,
    })
    .eq("id", serviceId)
    .eq("organization_id", organizationId);

  if (error) {
    return {
      error: `Dienst kon niet worden bijgewerkt: ${error.message}`,
    };
  }

  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard");
  return { error: null, success: "Dienst bijgewerkt." };
}

export async function toggleServiceActiveAction(
  serviceId: string,
  nextActive: boolean,
): Promise<{ error: string | null }> {
  const organizationId = await requireActiveOrgId();
  const supabase = await createClient();

  const { error } = await supabase
    .from("services")
    .update({ is_active: nextActive })
    .eq("id", serviceId)
    .eq("organization_id", organizationId);

  if (error) {
    return { error: `Status kon niet worden gewijzigd: ${error.message}` };
  }

  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard");
  return { error: null };
}

export async function deleteServiceAction(
  serviceId: string,
): Promise<{ error: string | null }> {
  const organizationId = await requireActiveOrgId();
  const supabase = await createClient();

  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", serviceId)
    .eq("organization_id", organizationId);

  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "Deze dienst is gekoppeld aan bestaande boekingen. Zet de dienst op inactief in plaats van verwijderen.",
      };
    }
    return { error: `Dienst kon niet worden verwijderd: ${error.message}` };
  }

  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard");
  return { error: null };
}
