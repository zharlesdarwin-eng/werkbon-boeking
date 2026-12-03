"use client";

import { useState, useTransition } from "react";
import { Clock, Pencil, Power, Trash2 } from "lucide-react";
import {
  deleteServiceAction,
  toggleServiceActiveAction,
} from "@/app/(dashboard)/dashboard/services/actions";
import { ServiceForm } from "@/components/dashboard/ServiceForm";
import { formatEur } from "@/lib/pricing";
import type { Service } from "@/types/database";

interface ServicesManagerProps {
  services: Service[];
}

export function ServicesManager({ services }: ServicesManagerProps) {
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleToggleActive(service: Service) {
    setActionError(null);
    startTransition(async () => {
      const result = await toggleServiceActiveAction(
        service.id,
        !service.is_active,
      );
      if (result.error) {
        setActionError(result.error);
      }
    });
  }

  function handleDelete(service: Service) {
    setActionError(null);
    startTransition(async () => {
      const result = await deleteServiceAction(service.id);
      if (result.error) {
        setActionError(result.error);
      } else if (editingService?.id === service.id) {
        setEditingService(null);
      }
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <ServiceForm
          editingService={editingService}
          onCancelEdit={() => setEditingService(null)}
          onSaved={() => setEditingService(null)}
        />
      </div>

      <div className="space-y-4 lg:col-span-7">
        {actionError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </div>
        )}

        {services.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              Nog geen diensten aangemaakt
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Voeg links uw eerste dienst toe met duur en richtprijs.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {services.map((service) => (
              <div
                key={service.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {service.name}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        service.is_active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {service.is_active ? "Actief" : "Inactief"}
                    </span>
                  </div>

                  {service.description && (
                    <p className="text-sm text-slate-600">
                      {service.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {service.duration_min} min
                    </span>
                    <span className="text-slate-900">
                      {formatEur(Number(service.base_price_eur))}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setEditingService(service)}
                    title="Bewerken"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Bewerken
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleActive(service)}
                    title={
                      service.is_active ? "Deactiveren" : "Activeren"
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {service.is_active ? "Pauzeren" : "Activeren"}
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(service)}
                    title="Verwijderen"
                    className="inline-flex items-center rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
