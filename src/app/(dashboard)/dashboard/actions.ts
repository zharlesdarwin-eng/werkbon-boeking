"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveTenantContext } from "@/lib/tenant";
import {
  updateBookingStatusSchema,
  type UpdateBookingStatusInput,
} from "@/lib/validators/booking";

export async function updateBookingAction(
  input: UpdateBookingStatusInput,
): Promise<{ error: string | null }> {
  const context = await getActiveTenantContext();
  if (!context) {
    redirect("/login");
  }
  if (!context.activeMembership) {
    redirect("/onboarding");
  }

  const parsed = updateBookingStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Ongeldige boekingsgegevens.",
    };
  }

  const organizationId = context.activeMembership.organization.id;
  const supabase = await createClient();

  const updatePayload: {
    status: UpdateBookingStatusInput["status"];
    internal_notes?: string | null;
  } = {
    status: parsed.data.status,
  };

  if (parsed.data.internalNotes !== undefined) {
    updatePayload.internal_notes = parsed.data.internalNotes || null;
  }

  const { error } = await supabase
    .from("bookings")
    .update(updatePayload)
    .eq("id", parsed.data.bookingId)
    .eq("organization_id", organizationId);

  if (error) {
    if (
      error.code === "23P01" ||
      error.message.includes("no_overlapping_active_bookings")
    ) {
      return {
        error:
          "Status kan niet worden hersteld omdat dit tijdslot inmiddels door een andere actieve boeking is ingenomen.",
      };
    }
    return {
      error: `Boeking kon niet worden bijgewerkt: ${error.message}`,
    };
  }

  revalidatePath("/dashboard");
  return { error: null };
}
