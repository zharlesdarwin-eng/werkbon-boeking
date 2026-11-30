"use client";

import { Calendar, Clock, FileText } from "lucide-react";
import { calculateQuotePrice, formatEur } from "@/lib/pricing";
import type { AvailableSlot } from "@/lib/availability";
import type { Service } from "@/types/database";

interface QuoteSummaryCardProps {
  organizationName: string;
  selectedService: Service | null;
  selectedDate: string;
  selectedSlot: AvailableSlot | null;
  isUrgent: boolean;
  includeTravelFee: boolean;
}

function formatDateDutch(dateStr: string): string {
  if (!dateStr) return "-";
  const date = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function QuoteSummaryCard({
  organizationName,
  selectedService,
  selectedDate,
  selectedSlot,
  isUrgent,
  includeTravelFee,
}: QuoteSummaryCardProps) {
  const quote = selectedService
    ? calculateQuotePrice({
        basePriceEur: Number(selectedService.base_price_eur),
        isUrgent,
        includeTravelFee,
      })
    : null;

  return (
    <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
        <FileText className="h-4 w-4 text-slate-700" />
        <h3 className="text-base font-semibold text-slate-900">
          Offerte-overzicht
        </h3>
      </div>

      <p className="mt-3 text-xs font-medium text-slate-500 uppercase">
        {organizationName}
      </p>

      {!selectedService || !quote ? (
        <p className="mt-4 text-sm text-slate-500">
          Kies een dienst om uw transparante richtprijs te bekijken.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {selectedService.name}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Geschatte duur: {selectedService.duration_min} minuten
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
            <div className="flex items-center gap-1.5 font-medium text-slate-900">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              {formatDateDutch(selectedDate)}
            </div>
            <p className="mt-1 text-slate-600">
              Tijdslot:{" "}
              <span className="font-medium text-slate-900">
                {selectedSlot ? selectedSlot.label : "Nog niet gekozen"}
              </span>
            </p>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Basistarief dienst</span>
              <span>{formatEur(quote.basePriceEur)}</span>
            </div>

            {quote.urgentSurchargeEur > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Spoedtoeslag (+25%)</span>
                <span>{formatEur(quote.urgentSurchargeEur)}</span>
              </div>
            )}

            {quote.travelFeeEur > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Voorrijkosten</span>
                <span>{formatEur(quote.travelFeeEur)}</span>
              </div>
            )}

            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
              <span>Geschatte richtprijs</span>
              <span>{formatEur(quote.totalPriceEur)}</span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-500">
            Dit is een transparante richtprijs. De definitieve prijs wordt
            bevestigd na beoordeling van uw aanvraag.
          </p>
        </div>
      )}
    </div>
  );
}
