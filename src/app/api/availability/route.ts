import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAvailableSlotsForDate } from "@/lib/availability";

const querySchema = z.object({
  orgId: z.string().uuid("Ongeldige organisatie-ID."),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Gebruik datumformaat JJJJ-MM-DD."),
  durationMin: z.coerce.number().int().min(5).max(1440),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    orgId: searchParams.get("orgId"),
    date: searchParams.get("date"),
    durationMin: searchParams.get("durationMin"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Ongeldige parameters." },
      { status: 400 },
    );
  }

  try {
    const slots = await getAvailableSlotsForDate(
      parsed.data.orgId,
      parsed.data.date,
      parsed.data.durationMin,
    );
    return NextResponse.json({ slots });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Beschikbaarheid kon niet worden opgehaald.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
