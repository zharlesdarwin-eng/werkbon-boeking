import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveTenantContext } from "@/lib/tenant";
import { BOOKING_STATUSES } from "@/lib/validators/booking";
import type { Booking, BookingStatus } from "@/types/database";

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

interface ExportBookingRow extends Booking {
  services: { name: string } | null;
}

/**
 * Beschermt CSV-cellen tegen formula injection (Excel/Sheets)
 * en escapet aanhalingstekens/komma's/regeleinden volgens RFC 4180.
 */
function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = FORMULA_PREFIX_REGEX.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

function formatAmsterdamIso(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function isValidBookingStatus(value: string | null): value is BookingStatus {
  return (
    value !== null &&
    (BOOKING_STATUSES as readonly string[]).includes(value)
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const orgIdParam = searchParams.get("orgId");
  const statusParam = searchParams.get("status");
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();

  const context = await getActiveTenantContext(orgIdParam);
  if (!context) {
    return NextResponse.json(
      { error: "Authenticatie vereist." },
      { status: 401 },
    );
  }

  if (!context.activeMembership) {
    return NextResponse.json(
      { error: "Geen actieve organisatie gevonden voor deze gebruiker." },
      { status: 403 },
    );
  }

  const organization = context.activeMembership.organization;

  // Expliciete controle dat een meegegeven orgId ook echt tot de lidmaatschappen behoort
  if (orgIdParam && orgIdParam !== organization.id) {
    return NextResponse.json(
      { error: "Geen toegang tot de gevraagde organisatie." },
      { status: 403 },
    );
  }

  const supabase = await createClient();
  let query = supabase
    .from("bookings")
    .select("*, services(name)")
    .eq("organization_id", organization.id)
    .order("start_at", { ascending: false });

  if (isValidBookingStatus(statusParam)) {
    query = query.eq("status", statusParam);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json(
      { error: `Boekingen konden niet worden geëxporteerd: ${error.message}` },
      { status: 500 },
    );
  }

  const rows = ((data ?? []) as unknown as ExportBookingRow[]).filter(
    (booking) => {
      if (!searchQuery) return true;
      const refCode = `wb-${booking.id.slice(0, 8).toLowerCase()}`;
      return (
        booking.customer_name.toLowerCase().includes(searchQuery) ||
        booking.customer_email.toLowerCase().includes(searchQuery) ||
        refCode.includes(searchQuery)
      );
    },
  );

  const headers = [
    "Referentie",
    "Status",
    "Starttijd",
    "Eindtijd",
    "Dienst",
    "Richtprijs (EUR)",
    "Klantnaam",
    "Klant e-mail",
    "Telefoonnummer",
    "Klantnotities",
    "Interne notities",
    "Aangemaakt op",
  ];

  const csvLines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        `WB-${row.id.slice(0, 8).toUpperCase()}`,
        row.status,
        formatAmsterdamIso(row.start_at),
        formatAmsterdamIso(row.end_at),
        row.services?.name ?? "Onbekend",
        Number(row.estimated_price_eur).toFixed(2),
        row.customer_name,
        row.customer_email,
        row.customer_phone ?? "",
        row.notes ?? "",
        row.internal_notes ?? "",
        formatAmsterdamIso(row.created_at),
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ];

  // UTF-8 BOM zodat Nederlandse Excel-versies accenten direct goed tonen
  const csvContent = `\uFEFF${csvLines.join("\r\n")}`;
  const safeSlug = organization.slug.replace(/[^a-z0-9-]/gi, "-");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="werkbon-boekingen-${safeSlug}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
