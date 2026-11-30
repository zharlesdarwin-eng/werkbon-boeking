import { z } from "zod";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Bedrijfsnaam moet minimaal 2 tekens bevatten.")
    .max(100, "Bedrijfsnaam mag maximaal 100 tekens bevatten."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug moet minimaal 2 tekens bevatten.")
    .max(60, "Slug mag maximaal 60 tekens bevatten.")
    .regex(
      SLUG_REGEX,
      "Gebruik alleen kleine letters, cijfers en koppeltekens (bijv. bakker-loodgieter).",
    ),
  contact_email: z
    .string()
    .trim()
    .email("Voer een geldig e-mailadres in.")
    .max(150, "E-mailadres is te lang."),
  phone: z
    .string()
    .trim()
    .max(30, "Telefoonnummer mag maximaal 30 tekens bevatten.")
    .optional()
    .or(z.literal("")),
  city: z
    .string()
    .trim()
    .min(2, "Plaatsnaam moet minimaal 2 tekens bevatten.")
    .max(80, "Plaatsnaam mag maximaal 80 tekens bevatten."),
});

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;

export function slugifyOrganizationName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
