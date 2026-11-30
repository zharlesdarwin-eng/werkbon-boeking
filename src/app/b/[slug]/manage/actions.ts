"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyBookingManageToken } from "@/lib/tokens";

export interface CancelBookingState {
  error: string | null;
  cancelled: boolean;
}

export async function cancelBookingByTokenAction(
  _prevState: CancelBookingState,
  formData: FormData,
): Promise<CancelBookingState> {
  const token = String(formData.get("token") ?? "");
  const slug = String(formData.get("slug") ?? "");

  const bookingId = verifyBookingManageToken(token);
  if (!bookingId) {
    return {
      error: "Ongeldige of verlopen beheerlink.",
      cancelled: false,
    };
  }

  const supabase = await createClient();
  const { data: cancelled, error } = await supabase.rpc(
    "cancel_public_booking",
    { p_booking_id: bookingId },
  );

  if (error) {
    return {
      error: `Annuleren mislukt: ${error.message}`,
      cancelled: false,
    };
  }

  if (!cancelled) {
    return {
      error:
        "Deze afspraak kan niet meer online worden geannuleerd (reeds geannuleerd, afgerond, of binnen 24 uur voor aanvang).",
      cancelled: false,
    };
  }

  if (slug) {
    revalidatePath(`/b/${slug}`);
  }
  revalidatePath("/dashboard");

  return { error: null, cancelled: true };
}
