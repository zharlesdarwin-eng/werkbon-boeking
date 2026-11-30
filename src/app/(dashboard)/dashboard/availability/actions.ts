"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveTenantContext } from "@/lib/tenant";
import {
  availabilityRuleSchema,
  normalizeTimeToSeconds,
  timeToMinutes,
} from "@/lib/validators/service";

export interface AvailabilityActionState {
  error: string | null;
  success?: string | null;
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

export async function addAvailabilityRuleAction(
  _prevState: AvailabilityActionState,
  formData: FormData,
): Promise<AvailabilityActionState> {
  const organizationId = await requireActiveOrgId();

  const parsed = availabilityRuleSchema.safeParse({
    day_of_week: formData.get("day_of_week"),
    start_time: String(formData.get("start_time") ?? ""),
    end_time: String(formData.get("end_time") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Ongeldige invoer.",
    };
  }

  const supabase = await createClient();
  const { day_of_week, start_time, end_time } = parsed.data;
  const newStartMin = timeToMinutes(start_time);
  const newEndMin = timeToMinutes(end_time);

  const { data: existingRules, error: fetchError } = await supabase
    .from("availability_rules")
    .select("start_time, end_time")
    .eq("organization_id", organizationId)
    .eq("day_of_week", day_of_week);

  if (fetchError) {
    return {
      error: `Bestaande werktijden konden niet worden gecontroleerd: ${fetchError.message}`,
    };
  }

  const overlapsExisting = (existingRules ?? []).some((rule) => {
    const existingStart = timeToMinutes(rule.start_time);
    const existingEnd = timeToMinutes(rule.end_time);
    return newStartMin < existingEnd && newEndMin > existingStart;
  });

  if (overlapsExisting) {
    return {
      error:
        "Dit tijdvenster overlapt met een bestaand tijdvenster op deze dag.",
    };
  }

  const { error: insertError } = await supabase
    .from("availability_rules")
    .insert({
      organization_id: organizationId,
      day_of_week,
      start_time: normalizeTimeToSeconds(start_time),
      end_time: normalizeTimeToSeconds(end_time),
    });

  if (insertError) {
    if (insertError.code === "23505") {
      return { error: "Dit exacte tijdvenster bestaat al." };
    }
    return {
      error: `Tijdvenster kon niet worden opgeslagen: ${insertError.message}`,
    };
  }

  revalidatePath("/dashboard/availability");
  revalidatePath("/dashboard");
  return { error: null, success: "Tijdvenster toegevoegd." };
}

export async function deleteAvailabilityRuleAction(
  ruleId: string,
): Promise<{ error: string | null }> {
  const organizationId = await requireActiveOrgId();
  const supabase = await createClient();

  const { error } = await supabase
    .from("availability_rules")
    .delete()
    .eq("id", ruleId)
    .eq("organization_id", organizationId);

  if (error) {
    return {
      error: `Tijdvenster kon niet worden verwijderd: ${error.message}`,
    };
  }

  revalidatePath("/dashboard/availability");
  revalidatePath("/dashboard");
  return { error: null };
}
