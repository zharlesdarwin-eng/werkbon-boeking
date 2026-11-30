"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import {
  createBookingAction,
  type CreateBookingActionState,
} from "@/app/b/[slug]/actions";
import type { AvailableSlot } from "@/lib/availability";
import { formatEur } from "@/lib/pricing";
import type { Service } from "@/types/database";
import { QuoteSummaryCard } from "@/components/booking/QuoteSummaryCard";
import { ServiceSelector } from "@/components/booking/ServiceSelector";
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

  if (state.confirmation) {
    const conf = state.confirmation;
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 shadow-xs">
        <div className="flex items-center gap-3 text-emerald-700">
          <CheckCircle2 className="h-7 w-7 shrink-0" />
          <div>
            <span className="text-xs font-semibold tracking-wider uppercase">
              Aanvraag ontvangen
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
          is geregistreerd. Een overzicht van uw aanvraag:
        </p>

        <div className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2 text-sm">
          <div className="flex justify-between py-3">
            <span className="text-slate-600">Referentienummer</span>
            <span className="font-mono font-semibold text-slate-900">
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
            <span className="font-medium text-slate-900">
              {formatAmsterdamDateTime(conf.startAt)} –{" "}
              {formatAmsterdamTime(conf.endAt)}
            </span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-slate-600">Berekende richtprijs</span>
            <span className="text-base font-bold text-slate-900">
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
            className="text-xs font-medium text-slate-600 underline hover:text-slate-900"
          >
            Afspraak bekijken of annuleren (tot 24u vooraf)
          </a>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Nieuwe aanvraag doen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form action={formAction} className="space-y-8 lg:col-span-8">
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
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </div>
        )}

        <ServiceSelector
          services={services}
          selectedServiceId={selectedServiceId}
          onSelectService={(id) => {
            setSelectedServiceId(id);
            setSelectedSlot(null);
          }}
          isUrgent={isUrgent}
          onToggleUrgent={setIsUrgent}
          includeTravelFee={includeTravelFee}
          onToggleTravelFee={setIncludeTravelFee}
        />

        <SlotPicker
          organizationId={organizationId}
          serviceDurationMin={selectedService?.duration_min ?? null}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          selectedSlotStartAt={selectedSlot?.startAt ?? ""}
          onSelectSlot={setSelectedSlot}
        />

        {state.fieldErrors?.startAt && (
          <p className="text-xs font-medium text-red-600">
            {state.fieldErrors.startAt}
          </p>
        )}

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              3. Uw gegevens &amp; omschrijving
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Vul uw contactgegevens in zodat wij de afspraak kunnen bevestigen.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="customerName"
                className="block text-sm font-medium text-slate-700"
              >
                Volledige naam *
              </label>
              <input
                id="customerName"
                name="customerName"
                type="text"
                required
                placeholder="Jan de Vries"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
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
                className="block text-sm font-medium text-slate-700"
              >
                E-mailadres *
              </label>
              <input
                id="customerEmail"
                name="customerEmail"
                type="email"
                required
                placeholder="jan@voorbeeld.nl"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
              {state.fieldErrors?.customerEmail && (
                <p className="mt-1 text-xs text-red-600">
                  {state.fieldErrors.customerEmail}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="customerPhone"
              className="block text-sm font-medium text-slate-700"
            >
              Telefoonnummer (optioneel)
            </label>
            <input
              id="customerPhone"
              name="customerPhone"
              type="tel"
              placeholder="06-12345678"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
            {state.fieldErrors?.customerPhone && (
              <p className="mt-1 text-xs text-red-600">
                {state.fieldErrors.customerPhone}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="notes"
              className="block text-sm font-medium text-slate-700"
            >
              Omschrijving van de klus / notities (optioneel)
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              placeholder="Beschrijf kort het probleem, adresdetails of eventuele bijzonderheden..."
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
            {state.fieldErrors?.notes && (
              <p className="mt-1 text-xs text-red-600">
                {state.fieldErrors.notes}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending || !selectedServiceId || !selectedSlot}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Afspraak &amp; richtprijs aanvragen
          </button>
        </div>
      </form>

      <aside className="lg:col-span-4">
        <QuoteSummaryCard
          organizationName={organizationName}
          selectedService={selectedService}
          selectedDate={selectedDate}
          selectedSlot={selectedSlot}
          isUrgent={isUrgent}
          includeTravelFee={includeTravelFee}
        />
      </aside>
    </div>
  );
}
