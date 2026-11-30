import { createClient } from "@supabase/supabase-js";
import type { BookingStatus, Database } from "../src/types/database";

const DEMO_ORG_SLUG = "klussenbedrijf-utrecht";

interface SeedService {
  name: string;
  description: string;
  duration_min: number;
  base_price_eur: number;
  is_active: boolean;
}

const DEMO_SERVICES: SeedService[] = [
  {
    name: "Lekkage opsporen & verhelpen",
    description:
      "Inspectie van leidingen, sifons en kranen inclusief klein vervangingsmateriaal.",
    duration_min: 60,
    base_price_eur: 95,
    is_active: true,
  },
  {
    name: "Elektra groepenkast uitbreiden",
    description:
      "Plaatsen en doormeten van een extra eindgroep of aardlekautomaat.",
    duration_min: 90,
    base_price_eur: 165,
    is_active: true,
  },
  {
    name: "Deur- & raambeslag vervangen",
    description:
      "Afstellen en vervangen van sloten, scharnieren en tochtstrips.",
    duration_min: 60,
    base_price_eur: 85,
    is_active: true,
  },
  {
    name: "Kleine montage & schilderklus",
    description:
      "Ophangen van kasten, lampen of bijwerken van binnenschilderwerk.",
    duration_min: 120,
    base_price_eur: 140,
    is_active: true,
  },
];

const DEMO_AVAILABILITY: Array<{
  day_of_week: number;
  start_time: string;
  end_time: string;
}> = [
  { day_of_week: 1, start_time: "09:00:00", end_time: "17:00:00" },
  { day_of_week: 2, start_time: "09:00:00", end_time: "17:00:00" },
  { day_of_week: 3, start_time: "09:00:00", end_time: "17:00:00" },
  { day_of_week: 4, start_time: "09:00:00", end_time: "17:00:00" },
  { day_of_week: 5, start_time: "09:00:00", end_time: "17:00:00" },
  { day_of_week: 6, start_time: "10:00:00", end_time: "14:00:00" },
];

function futureWeekdayUtc(daysAhead: number, hourUtc: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Zet NEXT_PUBLIC_SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY in uw environment voordat u het seed-script draait.",
    );
  }

  const supabase = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Demo-organisatie idempotent aanmaken/ophalen
  const { data: existingOrg, error: orgLookupError } = await supabase
    .from("organizations")
    .select("id, name, slug")
    .eq("slug", DEMO_ORG_SLUG)
    .maybeSingle();

  if (orgLookupError) {
    throw new Error(`Fout bij ophalen organisatie: ${orgLookupError.message}`);
  }

  let organizationId = existingOrg?.id ?? null;

  if (!organizationId) {
    organizationId = crypto.randomUUID();
    const { error: insertOrgError } = await supabase
      .from("organizations")
      .insert({
        id: organizationId,
        name: "WerkBon Studio Utrecht",
        slug: DEMO_ORG_SLUG,
        contact_email: "info@klussenbedrijf-utrecht.nl",
        phone: "030-1234567",
        city: "Utrecht",
      });

    if (insertOrgError) {
      throw new Error(
        `Fout bij aanmaken demo-organisatie: ${insertOrgError.message}`,
      );
    }
    console.log("Demo-organisatie aangemaakt: WerkBon Studio Utrecht");
  } else {
    console.log("Demo-organisatie bestaat al: WerkBon Studio Utrecht");
  }

  // 2. Diensten idempotent invoegen
  const { data: existingServices } = await supabase
    .from("services")
    .select("id, name, duration_min, base_price_eur")
    .eq("organization_id", organizationId);

  const existingServiceNames = new Set(
    (existingServices ?? []).map((s) => s.name),
  );

  const missingServices = DEMO_SERVICES.filter(
    (s) => !existingServiceNames.has(s.name),
  ).map((s) => ({
    ...s,
    organization_id: organizationId,
  }));

  if (missingServices.length > 0) {
    const { error: servicesInsertError } = await supabase
      .from("services")
      .insert(missingServices);

    if (servicesInsertError) {
      throw new Error(
        `Fout bij invoegen diensten: ${servicesInsertError.message}`,
      );
    }
    console.log(`${missingServices.length} diensten toegevoegd.`);
  }

  const { data: allServices } = await supabase
    .from("services")
    .select("id, name, duration_min, base_price_eur")
    .eq("organization_id", organizationId);

  if (!allServices || allServices.length === 0) {
    throw new Error("Geen diensten beschikbaar na seed.");
  }

  // 3. Beschikbaarheidsregels idempotent invoegen
  for (const rule of DEMO_AVAILABILITY) {
    const { error: ruleError } = await supabase
      .from("availability_rules")
      .upsert(
        {
          organization_id: organizationId,
          day_of_week: rule.day_of_week,
          start_time: rule.start_time,
          end_time: rule.end_time,
        },
        {
          onConflict: "organization_id,day_of_week,start_time,end_time",
          ignoreDuplicates: true,
        },
      );

    if (ruleError) {
      throw new Error(
        `Fout bij invoegen beschikbaarheidsregel: ${ruleError.message}`,
      );
    }
  }
  console.log("Beschikbaarheidsregels gecontroleerd/bijgewerkt.");

  // 4. Voorbeeldboekingen alleen aanmaken als er nog geen boekingen zijn
  const { count: existingBookingsCount } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId);

  if ((existingBookingsCount ?? 0) === 0) {
    const firstService = allServices[0]!;
    const secondService = allServices[1] ?? firstService;
    const thirdService = allServices[2] ?? firstService;

    const sampleBookings: Array<{
      organization_id: string;
      service_id: string;
      customer_name: string;
      customer_email: string;
      customer_phone: string | null;
      notes: string | null;
      start_at: string;
      end_at: string;
      estimated_price_eur: number;
      status: BookingStatus;
      internal_notes: string | null;
    }> = [
      {
        organization_id: organizationId,
        service_id: firstService.id,
        customer_name: "Sanne van Dijk",
        customer_email: "sanne.vandijk@voorbeeld.nl",
        customer_phone: "06-11223344",
        notes: "Lekkage onder de keukenkraan, emmer staat eronder.",
        start_at: futureWeekdayUtc(1, 9).toISOString(),
        end_at: new Date(
          futureWeekdayUtc(1, 9).getTime() + firstService.duration_min * 60_000,
        ).toISOString(),
        estimated_price_eur: Number(firstService.base_price_eur),
        status: "nieuw",
        internal_notes: null,
      },
      {
        organization_id: organizationId,
        service_id: secondService.id,
        customer_name: "Pieter Bakker",
        customer_email: "p.bakker@voorbeeld.nl",
        customer_phone: "06-99887766",
        notes: "Extra groep nodig voor inductiekookplaat.",
        start_at: futureWeekdayUtc(2, 11).toISOString(),
        end_at: new Date(
          futureWeekdayUtc(2, 11).getTime() +
            secondService.duration_min * 60_000,
        ).toISOString(),
        estimated_price_eur: Number(secondService.base_price_eur),
        status: "bevestigd",
        internal_notes: "Materialen besteld bij groothandel.",
      },
      {
        organization_id: organizationId,
        service_id: thirdService.id,
        customer_name: "Lotte Vermeulen",
        customer_email: "lotte@voorbeeld.nl",
        customer_phone: null,
        notes: "Voordeur sluit moeilijk door klemmen.",
        start_at: futureWeekdayUtc(3, 14).toISOString(),
        end_at: new Date(
          futureWeekdayUtc(3, 14).getTime() +
            thirdService.duration_min * 60_000,
        ).toISOString(),
        estimated_price_eur: Number(thirdService.base_price_eur),
        status: "afgerond",
        internal_notes: "Scharnieren bijgesteld en slot gesmeerd.",
      },
      {
        organization_id: organizationId,
        service_id: firstService.id,
        customer_name: "Mark Jansen",
        customer_email: "mark.jansen@voorbeeld.nl",
        customer_phone: "06-44556677",
        notes: "Afspraak geannuleerd i.v.m. verhuizing.",
        start_at: futureWeekdayUtc(4, 10).toISOString(),
        end_at: new Date(
          futureWeekdayUtc(4, 10).getTime() + firstService.duration_min * 60_000,
        ).toISOString(),
        estimated_price_eur: Number(firstService.base_price_eur),
        status: "geannuleerd",
        internal_notes: "Klant heeft telefonisch geannuleerd.",
      },
    ];

    const { error: bookingsInsertError } = await supabase
      .from("bookings")
      .insert(sampleBookings);

    if (bookingsInsertError) {
      throw new Error(
        `Fout bij invoegen voorbeeldboekingen: ${bookingsInsertError.message}`,
      );
    }
    console.log(`${sampleBookings.length} voorbeeldboekingen aangemaakt.`);
  } else {
    console.log("Voorbeeldboekingen zijn al aanwezig.");
  }

  console.log(
    `Seed voltooid! Publieke boekingspagina: /b/${DEMO_ORG_SLUG}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
