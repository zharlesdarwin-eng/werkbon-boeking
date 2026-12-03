"use client";

import { useActionState, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Truck,
  Zap,
} from "lucide-react";
import {
  createBookingAction,
  type CreateBookingActionState,
} from "@/app/b/[slug]/actions";
import type { AvailableSlot } from "@/lib/availability";
import {
  calculateQuotePrice,
  formatEur,
  TRAVEL_FEE_EUR,
} from "@/lib/pricing";
import type { Service } from "@/types/database";
import { SlotPicker } from "@/components/booking/SlotPicker";

interface PublicBookingFlowProps {
  organizationId: string;
  organizationSlug: string;
  organizationName: string;
  services: Service[];
}

const INITIAL_STATE: CreateBookingActionState = {
  error: null,
  confirmation: null,
};

function getDefaultDateString(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatAmsterdamDateTime(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatAmsterdamTime(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function PublicBookingFlow({
  organizationId,
  organizationSlug,
  organizationName,
  services,
}: PublicBookingFlowProps) {
  const [state, formAction, isPending] = useActionState(
    createBookingAction,
    INITIAL_STATE,
  );

  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services[0]?.id ?? "",
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    getDefaultDateString(),
  );
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [isUrgent, setIsUrgent] = useState(false);
  const [includeTravelFee, setIncludeTravelFee] = useState(false);

  const selectedService =
    services.find((s) => s.id === selectedServiceId) ?? null;

  const quote = selectedService
    ? calculateQuotePrice({
        basePriceEur: Number(selectedService.base_price_eur),
        isUrgent,
        includeTravelFee,
      })
    : null;

  // Btw-splitsing (21% indicatief binnen totaalprijs voor transparante Stripe-stijl weergave)
  const subtotalExVat = quote
    ? Math.round((quote.totalPriceEur / 1.21) * 100) / 100
    : 0;
  const vatAmount = quote
    ? Math.round((quote.totalPriceEur - subtotalExVat) * 100) / 100
    : 0;

  if (state.confirmation) {
    const conf = state.confirmation;
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-8">
        <div className="flex items-center gap-3 text-emerald-700">
          <CheckCircle2 className="h-7 w-7 shrink-0" />
          <div>
            <span className="text-xs font-semibold tracking-wider uppercase">
              Aanvraag bevestigd
            </span>
            <h2 className="text-2xl font-bold text-slate-900">
              Bedankt, {conf.customerName}!
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm text-slate-600">
          Uw afspraak- en offerteaanvraag bij{" "}
          <span className="font-semibold text-slate-900">
            {conf.organizationName}
          </span>{" "}
          is geregistreerd.
        </p>

        <div className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2 text-sm">
          <div className="flex justify-between py-3">
            <span className="text-slate-600">Referentienummer</span>
            <span className="tabular-nums font-mono font-semibold text-slate-900">
              {conf.referenceCode}
            </span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-slate-600">Dienst</span>
            <span className="font-medium text-slate-900">
              {conf.serviceName} ({conf.durationMin} min)
            </span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-slate-600">Gekozen tijdslot</span>
            <span className="tabular-nums font-medium text-slate-900">
              {formatAmsterdamDateTime(conf.startAt)} –{" "}
              {formatAmsterdamTime(conf.endAt)}
            </span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-slate-600">Berekende richtprijs</span>
            <span className="tabular-nums text-base font-bold text-slate-900">
              {formatEur(conf.estimatedPriceEur)}
            </span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-slate-600">Bevestiging naar</span>
            <span className="font-medium text-slate-900">
              {conf.customerEmail}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <a
            href={conf.manageUrl}
            className="text-xs font-medium text-blue-700 underline hover:text-blue-800"
          >
            Afspraak bekijken of annuleren (tot 24u vooraf)
          </a>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Nieuwe aanvraag doen
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <input type="hidden" name="organizationId" value={organizationId} />
      <input type="hidden" name="organizationSlug" value={organizationSlug} />
      <input type="hidden" name="serviceId" value={selectedServiceId} />
      <input
        type="hidden"
        name="startAt"
        value={selectedSlot?.startAt ?? ""}
      />
      <input type="hidden" name="isUrgent" value={String(isUrgent)} />
      <input
        type="hidden"
        name="includeTravelFee"
        value={String(includeTravelFee)}
      />

      {state.error && (
        <div className="border-b border-red-200 bg-red-50 px-6 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div className="grid divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* KOLOM 1: Tenant info + Dienstkeuze + Opties */}
        <div className="space-y-5 p-6 lg:col-span-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                {organizationName}
              </p>
              <h2 className="text-base font-semibold text-slate-900">
                Kies een dienst
              </h2>
            </div>
          </div>

          <div className="space-y-2">
            {services.map((service) => {
              const isSelected = service.id === selectedServiceId;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => {
                    setSelectedServiceId(service.id);
                    setSelectedSlot(null);
                  }}
                  className={`w-full rounded-lg border p-3.5 text-left transition ${
                    isSelected
                      ? "border-blue-700 bg-blue-50/40 ring-1 ring-blue-700"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {service.name}
                    </span>
                    <span className="tabular-nums shrink-0 text-sm font-semibold text-slate-900">
                      {formatEur(Number(service.base_price_eur))}
                    </span>
                  </div>
                  {service.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {service.description}
                    </p>
                  )}
                  <p className="tabular-nums mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                    <Clock className="h-3 w-3" />
                    {service.duration_min} min
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-xs transition hover:bg-slate-50">
              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                Spoedaanvraag (+25%)
              </span>
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-xs transition hover:bg-slate-50">
              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                <Truck className="h-3.5 w-3.5 text-slate-500" />
                Voorrijkosten ({formatEur(TRAVEL_FEE_EUR)})
              </span>
              <input
                type="checkbox"
                checked={includeTravelFee}
                onChange={(e) => setIncludeTravelFee(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
            </label>
          </div>
        </div>

        {/* KOLOM 2: Maandkalender + Tijdsloten */}
        <div className="p-6 lg:col-span-4">
          <SlotPicker
            organizationId={organizationId}
            serviceDurationMin={selectedService?.duration_min ?? null}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            selectedSlotStartAt={selectedSlot?.startAt ?? ""}
            onSelectSlot={setSelectedSlot}
          />
          {state.fieldErrors?.startAt && (
            <p className="mt-2 text-xs font-medium text-red-600">
              {state.fieldErrors.startAt}
            </p>
          )}
        </div>

        {/* KOLOM 3: Klantgegevens + Stripe Checkout-stijl prijsoverzicht */}
        <div className="flex flex-col justify-between bg-slate-50/50 p-6 lg:col-span-4">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Uw gegevens
            </h2>

            <div>
              <label
                htmlFor="customerName"
                className="block text-xs font-medium text-slate-700"
              >
                Volledige naam *
              </label>
              <input
                id="customerName"
                name="customerName"
                type="text"
                required
                placeholder="Jan de Vries"
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
              {state.fieldErrors?.customerName && (
                <p className="mt-1 text-xs text-red-600">
                  {state.fieldErrors.customerName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="customerEmail"
                className="block text-xs font-medium text-slate-700"
              >
                E-mailadres *
              </label>
              <input
                id="customerEmail"
                name="customerEmail"
                type="email"
                required
                placeholder="jan@voorbeeld.nl"
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
              {state.fieldErrors?.customerEmail && (
                <p className="mt-1 text-xs text-red-600">
                  {state.fieldErrors.customerEmail}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="customerPhone"
                className="block text-xs font-medium text-slate-700"
              >
                Telefoonnummer
              </label>
              <input
                id="customerPhone"
                name="customerPhone"
                type="tel"
                placeholder="06-12345678"
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="notes"
                className="block text-xs font-medium text-slate-700"
              >
                Klusomschrijving
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={2}
                placeholder="Korte toelichting..."
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>

          {quote && (
            <div className="mt-6 space-y-3 border-t border-slate-200 pt-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotaal (ex. btw)</span>
                  <span className="tabular-nums font-medium text-slate-900">
                    {formatEur(subtotalExVat)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>21% btw</span>
                  <span className="tabular-nums font-medium text-slate-900">
                    {formatEur(vatAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                  <span>Totaal (incl. btw)</span>
                  <span className="tabular-nums">
                    {formatEur(quote.totalPriceEur)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending || !selectedServiceId || !selectedSlot}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                Tijdslot bevestigen
              </button>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
