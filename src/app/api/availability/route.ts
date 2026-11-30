import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  findNextAvailableDate,
  getAvailableSlotsForDate,
} from "@/lib/availability";
import { checkRateLimit } from "@/lib/rate-limit";

const querySchema = z.object({
  orgId: z.string().uuid("Ongeldige organisatie-ID."),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Gebruik datumformaat JJJJ-MM-DD."),
  durationMin: z.coerce.number().int().min(5).max(1440),
  findNext: z.enum(["0", "1"]).optional(),
});

export async function GET(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const limit = checkRateLimit(`availability:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Te veel verzoeken. Probeer het over enkele seconden opnieuw." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      },
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    orgId: searchParams.get("orgId"),
    date: searchParams.get("date"),
    durationMin: searchParams.get("durationMin"),
    findNext: searchParams.get("findNext") ?? undefined,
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

    let nextAvailableDate: string | null = null;
    if (slots.length === 0 && parsed.data.findNext === "1") {
      nextAvailableDate = await findNextAvailableDate(
        parsed.data.orgId,
        parsed.data.date,
        parsed.data.durationMin,
      );
    }

    return NextResponse.json({ slots, nextAvailableDate });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Beschikbaarheid kon niet worden opgehaald.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
