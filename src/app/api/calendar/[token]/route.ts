import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { buildIcsCalendar } from "@/lib/ics";
import { createClient } from "@/lib/supabase/server";

const tokenSchema = z.string().uuid();

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const parsed = tokenSchema.safeParse(token);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ongeldige agenda-token." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const { data: rows, error } = await supabase.rpc(
    "get_calendar_bookings_by_token",
    { p_calendar_token: parsed.data },
  );

  if (error) {
    return NextResponse.json(
      { error: `Agenda kon niet worden geladen: ${error.message}` },
      { status: 500 },
    );
  }

  const bookings = rows ?? [];
  const calendarName =
    bookings[0]?.organization_name ?? "WerkBon & Boeking Agenda";

  const icsBody = buildIcsCalendar(
    calendarName,
    bookings.map((b) => ({
      uid: b.booking_id,
      summary: `${b.service_name} - ${b.customer_name}`,
      description: [
        `Klant: ${b.customer_name} (${b.customer_email})`,
        `Status: ${b.status}`,
        b.notes ? `Notities: ${b.notes}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      startAt: b.start_at,
      endAt: b.end_at,
      status: b.status === "bevestigd" ? "CONFIRMED" : "TENTATIVE",
    })),
  );

  return new NextResponse(icsBody, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="werkbon-agenda.ics"',
      "Cache-Control": "no-store",
    },
  });
}
