"use client";

import { CheckCircle2, Clock, Truck, Zap } from "lucide-react";
import { formatEur, TRAVEL_FEE_EUR } from "@/lib/pricing";
import type { Service } from "@/types/database";

interface ServiceSelectorProps {
  services: Service[];
  selectedServiceId: string;
  onSelectService: (serviceId: string) => void;
  isUrgent: boolean;
  onToggleUrgent: (value: boolean) => void;
  includeTravelFee: boolean;
  onToggleTravelFee: (value: boolean) => void;
}

export function ServiceSelector({
  services,
  selectedServiceId,
  onSelectService,
  isUrgent,
  onToggleUrgent,
  includeTravelFee,
  onToggleTravelFee,
}: ServiceSelectorProps) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          1. Kies een dienst
        </h2>
        <p className="mt-0.5 text-sm text-slate-600">
          Selecteer de gewenste werkzaamheid om de duur en richtprijs te zien.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {services.map((service) => {
          const isSelected = service.id === selectedServiceId;

          return (
            <button
              key={service.id}
              type="button"
              onClick={() => onSelectService(service.id)}
              className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                isSelected
                  ? "border-slate-900 bg-slate-900/2 ring-1 ring-slate-900"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {service.name}
                  </span>
                  {isSelected && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-slate-900" />
                  )}
                </div>

                {service.description && (
                  <p className="text-xs leading-relaxed text-slate-600">
                    {service.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  {service.duration_min} min
                </span>
                <span className="text-sm font-semibold text-slate-900">
                  {formatEur(Number(service.base_price_eur))}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 pt-1 sm:grid-cols-2">
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300">
          <input
            type="checkbox"
            checked={isUrgent}
            onChange={(e) => onToggleUrgent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
          />
          <div className="text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Spoedaanvraag (+25%)
            </span>
            <p className="mt-0.5 text-slate-500">
              Voorrang bij planning en directe verwerking.
            </p>
          </div>
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300">
          <input
            type="checkbox"
            checked={includeTravelFee}
            onChange={(e) => onToggleTravelFee(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
          />
          <div className="text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
              <Truck className="h-3.5 w-3.5 text-slate-600" />
              Voorrijkosten ({formatEur(TRAVEL_FEE_EUR)})
            </span>
            <p className="mt-0.5 text-slate-500">
              Voor werkzaamheden op locatie.
            </p>
          </div>
        </label>
      </div>
    </div>
  );
}
