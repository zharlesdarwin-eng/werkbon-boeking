"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { isSlotWithinAvailabilityRules } from "@/lib/availability";
import { sendBookingConfirmationEmail } from "@/lib/email";
import { calculateQuotePrice } from "@/lib/pricing";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { signBookingManageToken } from "@/lib/tokens";
import { createBookingSchema } from "@/lib/validators/booking";

export interface BookingConfirmation {
  bookingId: string;
  referenceCode: string;
  organizationName: string;
  serviceName: string;
  durationMin: number;
  startAt: string;
  endAt: string;
  estimatedPriceEur: number;
  isUrgent: boolean;
  includeTravelFee: boolean;
  customerName: string;
  customerEmail: string;
  manageUrl: string;
}

export interface CreateBookingActionState {
  error: string | null;
  fieldErrors?: Partial<
    Record<
      | "serviceId"
      | "startAt"
      | "customerName"
      | "customerEmail"
      | "customerPhone"
      | "notes",
      string
    >
  >;
  confirmation: BookingConfirmation | null;
}

export async function createBookingAction(
  _prevState: CreateBookingActionState,
  formData: FormData,
): Promise<CreateBookingActionState> {
  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = checkRateLimit(`create-booking:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return {
      error: `Te veel aanvragen achter elkaar. Probeer het over ${limit.retryAfterSec} seconden opnieuw.`,
      confirmation: null,
    };
  }

  const organizationSlug = String(formData.get("organizationSlug") ?? "");
  const rawInput = {
    organizationId: String(formData.get("organizationId") ?? ""),
    serviceId: String(formData.get("serviceId") ?? ""),
    startAt: String(formData.get("startAt") ?? ""),
    isUrgent: formData.get("isUrgent") === "true",
    includeTravelFee: formData.get("includeTravelFee") === "true",
    customerName: String(formData.get("customerName") ?? ""),
    customerEmail: String(formData.get("customerEmail") ?? ""),
    customerPhone: String(formData.get("customerPhone") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  };

  const parsed = createBookingSchema.safeParse(rawInput);

  if (!parsed.success) {
    const fieldErrors: CreateBookingActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        key === "serviceId" ||
        key === "startAt" ||
        key === "customerName" ||
        key === "customerEmail" ||
        key === "customerPhone" ||
        key === "notes"
      ) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      error: "Controleer de gemarkeerde velden en probeer het opnieuw.",
      fieldErrors,
      confirmation: null,
    };
  }

  const data = parsed.data;
  const startDate = new Date(data.startAt);
  if (Number.isNaN(startDate.getTime()) || startDate.getTime() <= Date.now()) {
    return {
      error: "Kies een geldig tijdslot in de toekomst.",
      fieldErrors: { startAt: "Dit tijdslot ligt in het verleden." },
      confirmation: null,
    };
  }

  const supabase = await createClient();

  const [orgRes, serviceRes] = await Promise.all([
    supabase.rpc("get_public_organization_by_slug", {
      target_slug: organizationSlug,
    }),
    supabase
      .from("services")
      .select("id, name, duration_min, base_price_eur, is_active")
      .eq("id", data.serviceId)
      .eq("organization_id", data.organizationId)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  const organization = orgRes.data?.[0] ?? null;

  if (orgRes.error || !organization || organization.id !== data.organizationId) {
    return {
      error: "De gekozen organisatie kon niet worden gevonden.",
      confirmation: null,
    };
  }

  if (serviceRes.error || !serviceRes.data) {
    return {
      error: "De gekozen dienst is niet (meer) beschikbaar.",
      fieldErrors: { serviceId: "Kies een actieve dienst." },
      confirmation: null,
    };
  }

  const service = serviceRes.data;

  // Server-side controle dat het gekozen tijdslot binnen de openingstijden valt
  const isWithinRules = await isSlotWithinAvailabilityRules(
    organization.id,
    startDate.toISOString(),
    service.duration_min,
  );

  if (!isWithinRules) {
    return {
      error:
        "Het gekozen tijdslot valt buiten de beschikbare werktijden of is niet meer vrij.",
      fieldErrors: { startAt: "Kies een geldig beschikbaar tijdslot." },
      confirmation: null,
    };
  }

  // Server-side richtprijsberekening op basis van database-tarief
  const quote = calculateQuotePrice({
    basePriceEur: Number(service.base_price_eur),
    isUrgent: data.isUrgent,
    includeTravelFee: data.includeTravelFee,
  });

  const endDate = new Date(startDate.getTime() + service.duration_min * 60_000);

  const surchargeNotes: string[] = [];
  if (data.isUrgent) surchargeNotes.push("Spoedaanvraag (+25%)");
  if (data.includeTravelFee) surchargeNotes.push("Inclusief voorrijkosten");
  const combinedNotes = [
    surchargeNotes.length > 0 ? `[Opties: ${surchargeNotes.join(", ")}]` : "",
    data.notes || "",
  ]
    .filter(Boolean)
    .join("\n");

  const { data: bookingId, error: insertError } = await supabase.rpc(
    "create_public_booking",
    {
      p_organization_id: organization.id,
      p_service_id: service.id,
      p_customer_name: data.customerName,
      p_customer_email: data.customerEmail,
      p_customer_phone: data.customerPhone || null,
      p_notes: combinedNotes || null,
      p_start_at: startDate.toISOString(),
      p_end_at: endDate.toISOString(),
      p_estimated_price_eur: quote.totalPriceEur,
    },
  );

  if (insertError || !bookingId) {
    if (
      insertError?.code === "23P01" ||
      insertError?.message.includes("no_overlapping_active_bookings")
    ) {
      return {
        error:
          "Dit tijdslot is zojuist door iemand anders geboekt. Kies alstublieft een ander beschikbaar tijdstip.",
        fieldErrors: { startAt: "Tijdslot is niet meer beschikbaar." },
        confirmation: null,
      };
    }

    return {
      error: `Uw aanvraag kon niet worden opgeslagen: ${insertError?.message ?? "Onbekende fout"}`,
      confirmation: null,
    };
  }

  revalidatePath(`/b/${organization.slug}`);
  revalidatePath("/dashboard");

  const referenceCode = `WB-${bookingId.slice(0, 8).toUpperCase()}`;
  const token = signBookingManageToken(bookingId);
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    "http://localhost:3000";
  const manageUrl = `${appUrl}/b/${organization.slug}/manage?token=${encodeURIComponent(token)}`;

  await sendBookingConfirmationEmail({
    bookingId,
    referenceCode,
    organizationName: organization.name,
    serviceName: service.name,
    durationMin: service.duration_min,
    startAt: startDate.toISOString(),
    endAt: endDate.toISOString(),
    estimatedPriceEur: quote.totalPriceEur,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    manageUrl,
  });

  return {
    error: null,
    confirmation: {
      bookingId,
      referenceCode,
      organizationName: organization.name,
      serviceName: service.name,
      durationMin: service.duration_min,
      startAt: startDate.toISOString(),
      endAt: endDate.toISOString(),
      estimatedPriceEur: quote.totalPriceEur,
      isUrgent: data.isUrgent,
      includeTravelFee: data.includeTravelFee,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      manageUrl,
    },
  };
}
