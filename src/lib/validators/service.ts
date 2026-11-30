import { z } from "zod";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export function normalizeTimeToSeconds(time: string): string {
  return time.length === 5 ? `${time}:00` : time;
}

export function timeToMinutes(time: string): number {
  const parts = time.split(":");
  const hours = Number(parts[0] ?? 0);
  const minutes = Number(parts[1] ?? 0);
  return hours * 60 + minutes;
}

export const serviceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Dienstnaam moet minimaal 2 tekens bevatten.")
    .max(120, "Dienstnaam mag maximaal 120 tekens bevatten."),
  description: z
    .string()
    .trim()
    .max(1000, "Omschrijving mag maximaal 1000 tekens bevatten.")
    .optional()
    .or(z.literal("")),
  duration_min: z.coerce
    .number({ invalid_type_error: "Voer een geldige duur in minuten in." })
    .int("Duur moet een geheel aantal minuten zijn.")
    .min(5, "Minimale duur is 5 minuten.")
    .max(1440, "Maximale duur is 1440 minuten (24 uur)."),
  base_price_eur: z.coerce
    .number({ invalid_type_error: "Voer een geldig bedrag in." })
    .min(0, "Prijs kan niet negatief zijn.")
    .max(100000, "Maximale richtprijs is € 100.000."),
  is_active: z.boolean().default(true),
});

export type ServiceInput = z.infer<typeof serviceSchema>;

export const availabilityRuleSchema = z
  .object({
    day_of_week: z.coerce
      .number({ invalid_type_error: "Selecteer een geldige weekdag." })
      .int()
      .min(0, "Weekdag moet tussen 0 (zondag) en 6 (zaterdag) liggen.")
      .max(6, "Weekdag moet tussen 0 (zondag) en 6 (zaterdag) liggen."),
    start_time: z
      .string()
      .trim()
      .regex(TIME_REGEX, "Gebruik een geldige starttijd (UU:MM)."),
    end_time: z
      .string()
      .trim()
      .regex(TIME_REGEX, "Gebruik een geldige eindtijd (UU:MM)."),
  })
  .refine(
    (data) => timeToMinutes(data.end_time) > timeToMinutes(data.start_time),
    {
      message: "Eindtijd moet na de starttijd liggen.",
      path: ["end_time"],
    },
  );

export type AvailabilityRuleInput = z.infer<typeof availabilityRuleSchema>;

export const WEEKDAY_LABELS: Record<number, string> = {
  1: "Maandag",
  2: "Dinsdag",
  3: "Woensdag",
  4: "Donderdag",
  5: "Vrijdag",
  6: "Zaterdag",
  0: "Zondag",
};

export const ORDERED_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;
