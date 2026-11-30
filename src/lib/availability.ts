import { createClient } from "@/lib/supabase/server";
import { timeToMinutes } from "@/lib/validators/service";

const TIMEZONE = "Europe/Amsterdam";
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export interface AvailableSlot {
  startAt: string;
  endAt: string;
  label: string;
}

function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "shortOffset",
  }).formatToParts(date);

  const offsetPart = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const match = offsetPart.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
  if (!match) return 0;

  const sign = match[1] === "-" ? -1 : 1;
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  return sign * (hours * 60 + minutes);
}

/**
 * Converteert een lokale datum (YYYY-MM-DD) + minuten sinds middernacht in Europe/Amsterdam naar UTC Date.
 */
export function amsterdamDateMinutesToUtc(
  dateStr: string,
  totalMinutes: number,
): Date {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const utcGuess = new Date(Date.UTC(year, month - 1, day, hours, minutes, 0, 0));
  const offsetMinutes = getTimeZoneOffsetMinutes(utcGuess, TIMEZONE);
  return new Date(utcGuess.getTime() - offsetMinutes * 60_000);
}

function formatSlotTime(date: Date): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const utcDate = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr)),
  );
  return utcDate.getUTCDay();
}

export async function getAvailableSlotsForDate(
  orgId: string,
  dateStr: string,
  serviceDurationMin: number,
  slotStepMin = 30,
): Promise<AvailableSlot[]> {
  if (!DATE_REGEX.test(dateStr)) {
    throw new Error("Ongeldig datumformaat. Gebruik JJJJ-MM-DD.");
  }

  if (!Number.isInteger(serviceDurationMin) || serviceDurationMin <= 0) {
    throw new Error("Ongeldige dienstduratie.");
  }

  const dayOfWeek = getDayOfWeekFromDateStr(dateStr);
  const supabase = await createClient();

  const { data: rules, error: rulesError } = await supabase
    .from("availability_rules")
    .select("start_time, end_time")
    .eq("organization_id", orgId)
    .eq("day_of_week", dayOfWeek)
    .order("start_time", { ascending: true });

  if (rulesError) {
    throw new Error(
      `Kon beschikbaarheidsregels niet ophalen: ${rulesError.message}`,
    );
  }

  if (!rules || rules.length === 0) {
    return [];
  }

  const dayStartUtc = amsterdamDateMinutesToUtc(dateStr, 0);
  const dayEndUtc = amsterdamDateMinutesToUtc(dateStr, 24 * 60);

  const { data: existingBookings, error: bookingsError } = await supabase.rpc(
    "get_busy_slots_for_org",
    {
      target_org_id: orgId,
      range_start: dayStartUtc.toISOString(),
      range_end: dayEndUtc.toISOString(),
    },
  );

  if (bookingsError) {
    throw new Error(
      `Kon bestaande boekingen niet ophalen: ${bookingsError.message}`,
    );
  }

  const busyRanges = (existingBookings ?? []).map((b) => ({
    startMs: new Date(b.start_at).getTime(),
    endMs: new Date(b.end_at).getTime(),
  }));

  const nowMs = Date.now();
  const slots: AvailableSlot[] = [];
  const seenStarts = new Set<number>();

  for (const rule of rules) {
    const windowStartMin = timeToMinutes(rule.start_time);
    const windowEndMin = timeToMinutes(rule.end_time);

    for (
      let candidateStartMin = windowStartMin;
      candidateStartMin + serviceDurationMin <= windowEndMin;
      candidateStartMin += slotStepMin
    ) {
      const slotStart = amsterdamDateMinutesToUtc(dateStr, candidateStartMin);
      const slotEnd = new Date(
        slotStart.getTime() + serviceDurationMin * 60_000,
      );

      const slotStartMs = slotStart.getTime();
      const slotEndMs = slotEnd.getTime();

      if (slotStartMs <= nowMs) {
        continue;
      }

      if (seenStarts.has(slotStartMs)) {
        continue;
      }

      const hasOverlap = busyRanges.some(
        (range) => slotStartMs < range.endMs && slotEndMs > range.startMs,
      );

      if (!hasOverlap) {
        seenStarts.add(slotStartMs);
        slots.push({
          startAt: slotStart.toISOString(),
          endAt: slotEnd.toISOString(),
          label: `${formatSlotTime(slotStart)} – ${formatSlotTime(slotEnd)}`,
        });
      }
    }
  }

  return slots.sort(
    (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
  );
}

function getAmsterdamDateString(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + days));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Zoekt de eerstvolgende datum (binnen `maxDays` dagen) na `startDateStr`
 * waarop minimaal één vrij tijdslot beschikbaar is.
 */
export async function findNextAvailableDate(
  orgId: string,
  startDateStr: string,
  serviceDurationMin: number,
  maxDays = 14,
): Promise<string | null> {
  for (let offset = 1; offset <= maxDays; offset++) {
    const candidateDate = addDaysToDateStr(startDateStr, offset);
    const slots = await getAvailableSlotsForDate(
      orgId,
      candidateDate,
      serviceDurationMin,
    );
    if (slots.length > 0) {
      return candidateDate;
    }
  }
  return null;
}

/**
 * Controleert server-side of [startAtIso, startAtIso + serviceDurationMin]
 * binnen de geconfigureerde availability_rules van de organisatie valt.
 */
export async function isSlotWithinAvailabilityRules(
  orgId: string,
  startAtIso: string,
  serviceDurationMin: number,
): Promise<boolean> {
  const startDate = new Date(startAtIso);
  if (Number.isNaN(startDate.getTime())) return false;

  const dateStr = getAmsterdamDateString(startDate);
  const availableSlots = await getAvailableSlotsForDate(
    orgId,
    dateStr,
    serviceDurationMin,
  );

  const targetStartMs = startDate.getTime();
  return availableSlots.some(
    (slot) => new Date(slot.startAt).getTime() === targetStartMs,
  );
}
