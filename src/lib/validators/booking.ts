import { z } from "zod";

export const BOOKING_STATUSES = [
  "nieuw",
  "bevestigd",
  "afgerond",
  "geannuleerd",
] as const;

export const createBookingSchema = z.object({
  organizationId: z.string().uuid("Ongeldige organisatie-ID."),
  serviceId: z.string().uuid("Selecteer een geldige dienst."),
  startAt: z
    .string()
    .datetime({ offset: true, message: "Selecteer een geldig tijdslot." }),
  isUrgent: z.boolean().default(false),
  includeTravelFee: z.boolean().default(false),
  customerName: z
    .string()
    .trim()
    .min(2, "Vul uw naam in (minimaal 2 tekens).")
    .max(120, "Naam mag maximaal 120 tekens bevatten."),
  customerEmail: z
    .string()
    .trim()
    .email("Vul een geldig e-mailadres in.")
    .max(150, "E-mailadres is te lang."),
  customerPhone: z
    .string()
    .trim()
    .max(30, "Telefoonnummer mag maximaal 30 tekens bevatten.")
    .optional()
    .or(z.literal("")),
  notes: z
    .string()
    .trim()
    .max(2000, "Omschrijving mag maximaal 2000 tekens bevatten.")
    .optional()
    .or(z.literal("")),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const updateBookingStatusSchema = z.object({
  bookingId: z.string().uuid("Ongeldige boeking-ID."),
  status: z.enum(BOOKING_STATUSES, {
    errorMap: () => ({ message: "Ongeldige boekingsstatus." }),
  }),
  internalNotes: z
    .string()
    .trim()
    .max(2000, "Interne notitie mag maximaal 2000 tekens bevatten.")
    .optional(),
});

export type UpdateBookingStatusInput = z.infer<
  typeof updateBookingStatusSchema
>;
