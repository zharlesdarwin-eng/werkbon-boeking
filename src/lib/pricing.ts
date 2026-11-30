export const URGENT_SURCHARGE_RATE = 0.25;
export const TRAVEL_FEE_EUR = 29.5;

export interface QuotePriceParams {
  basePriceEur: number;
  isUrgent?: boolean;
  includeTravelFee?: boolean;
}

export interface QuotePriceResult {
  basePriceEur: number;
  urgentSurchargeEur: number;
  travelFeeEur: number;
  totalPriceEur: number;
}

function toCents(amountEur: number): number {
  if (!Number.isFinite(amountEur) || amountEur < 0) {
    throw new Error("Ongeldige basisprijs voor prijsberekening.");
  }
  return Math.round(amountEur * 100);
}

function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

/**
 * Deterministische server-side richtprijsberekening.
 * Gebruik altijd de `base_price_eur` uit de database; vertrouw nooit op prijzen van de client.
 */
export function calculateQuotePrice(params: QuotePriceParams): QuotePriceResult {
  const baseCents = toCents(params.basePriceEur);
  const urgentCents = params.isUrgent
    ? Math.round(baseCents * URGENT_SURCHARGE_RATE)
    : 0;
  const travelCents = params.includeTravelFee ? toCents(TRAVEL_FEE_EUR) : 0;
  const totalCents = baseCents + urgentCents + travelCents;

  return {
    basePriceEur: fromCents(baseCents),
    urgentSurchargeEur: fromCents(urgentCents),
    travelFeeEur: fromCents(travelCents),
    totalPriceEur: fromCents(totalCents),
  };
}

export function formatEur(amountEur: number): string {
  return new Intl.NumberFormat("nl-NL", {
    style: "currency",
    currency: "EUR",
  }).format(amountEur);
}
