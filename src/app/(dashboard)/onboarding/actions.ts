"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ACTIVE_ORG_COOKIE } from "@/lib/tenant";
import { createOrganizationSchema } from "@/lib/validators/organization";

export interface OnboardingActionState {
  error: string | null;
  fieldErrors?: Partial<
    Record<"name" | "slug" | "contact_email" | "phone" | "city", string>
  >;
}

const DEFAULT_WEEKDAYS = [1, 2, 3, 4, 5] as const;

export async function createOrganizationAction(
  _prevState: OnboardingActionState,
  formData: FormData,
): Promise<OnboardingActionState> {
  const rawInput = {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    contact_email: String(formData.get("contact_email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    city: String(formData.get("city") ?? ""),
  };

  const parsed = createOrganizationSchema.safeParse(rawInput);

  if (!parsed.success) {
    const fieldErrors: OnboardingActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        key === "name" ||
        key === "slug" ||
        key === "contact_email" ||
        key === "phone" ||
        key === "city"
      ) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      error: "Controleer de gemarkeerde velden.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const organizationId = crypto.randomUUID();
  const { name, slug, contact_email, phone, city } = parsed.data;

  // Insert zonder .select() zodat RLS SELECT-policy niet faalt vóórdat
  // het owner-lidmaatschap in organization_members is aangemaakt.
  const { error: orgError } = await supabase.from("organizations").insert({
    id: organizationId,
    name,
    slug,
    contact_email,
    phone: phone || null,
    city,
  });

  if (orgError) {
    if (orgError.code === "23505") {
      return {
        error: "Deze boekings-slug is al in gebruik.",
        fieldErrors: {
          slug: "Kies een andere unieke slug voor uw boekingspagina.",
        },
      };
    }
    return {
      error: `Organisatie kon niet worden aangemaakt: ${orgError.message}`,
    };
  }

  const { error: memberError } = await supabase
    .from("organization_members")
    .insert({
      organization_id: organizationId,
      user_id: user.id,
      role: "owner",
    });

  if (memberError) {
    return {
      error: `Lidmaatschap kon niet worden opgeslagen: ${memberError.message}`,
    };
  }

  const defaultRules = DEFAULT_WEEKDAYS.map((dayOfWeek) => ({
    organization_id: organizationId,
    day_of_week: dayOfWeek,
    start_time: "09:00:00",
    end_time: "17:00:00",
  }));

  const { error: availabilityError } = await supabase
    .from("availability_rules")
    .insert(defaultRules);

  if (availabilityError) {
    return {
      error: `Standaard werktijden konden niet worden aangemaakt: ${availabilityError.message}`,
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ORG_COOKIE, organizationId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  redirect("/dashboard");
}
