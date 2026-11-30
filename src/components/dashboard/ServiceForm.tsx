"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2, Save, Plus, X } from "lucide-react";
import {
  createServiceAction,
  updateServiceAction,
  type ServiceActionState,
} from "@/app/(dashboard)/dashboard/services/actions";
import type { Service } from "@/types/database";

interface ServiceFormProps {
  editingService?: Service | null;
  onCancelEdit?: () => void;
  onSaved?: () => void;
}

const INITIAL_STATE: ServiceActionState = {
  error: null,
  success: null,
};

export function ServiceForm({
  editingService = null,
  onCancelEdit,
  onSaved,
}: ServiceFormProps) {
  const formRef = useRef<HTMLFormElement>(null);

  const boundAction = editingService
    ? updateServiceAction.bind(null, editingService.id)
    : createServiceAction;

  const [state, formAction, isPending] = useActionState(
    boundAction,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.success) {
      if (!editingService) {
        formRef.current?.reset();
      }
      onSaved?.();
    }
  }, [state.success, editingService, onSaved]);

  return (
    <form
      ref={formRef}
      key={editingService?.id ?? "new"}
      action={formAction}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          {editingService ? "Dienst bewerken" : "Nieuwe dienst toevoegen"}
        </h2>
        {editingService && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            <X className="h-3.5 w-3.5" />
            Annuleren
          </button>
        )}
      </div>

      {state.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </div>
      )}

      {state.success && !editingService && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
          {state.success}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="service-name"
            className="block text-sm font-medium text-slate-700"
          >
            Naam van de dienst *
          </label>
          <input
            id="service-name"
            name="name"
            type="text"
            required
            defaultValue={editingService?.name ?? ""}
            placeholder="Bijv. CV-ketel onderhoudsbeurt"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {state.fieldErrors?.name && (
            <p className="mt-1 text-xs text-red-600">
              {state.fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="service-duration"
            className="block text-sm font-medium text-slate-700"
          >
            Duur (minuten) *
          </label>
          <input
            id="service-duration"
            name="duration_min"
            type="number"
            min={5}
            max={1440}
            step={5}
            required
            defaultValue={editingService?.duration_min ?? 60}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {state.fieldErrors?.duration_min && (
            <p className="mt-1 text-xs text-red-600">
              {state.fieldErrors.duration_min}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="service-price"
            className="block text-sm font-medium text-slate-700"
          >
            Richtprijs (EUR) *
          </label>
          <input
            id="service-price"
            name="base_price_eur"
            type="number"
            min={0}
            max={100000}
            step="0.01"
            required
            defaultValue={editingService?.base_price_eur ?? 85}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {state.fieldErrors?.base_price_eur && (
            <p className="mt-1 text-xs text-red-600">
              {state.fieldErrors.base_price_eur}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="service-description"
            className="block text-sm font-medium text-slate-700"
          >
            Omschrijving (optioneel)
          </label>
          <textarea
            id="service-description"
            name="description"
            rows={2}
            defaultValue={editingService?.description ?? ""}
            placeholder="Korte toelichting over wat bij deze dienst is inbegrepen..."
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {state.fieldErrors?.description && (
            <p className="mt-1 text-xs text-red-600">
              {state.fieldErrors.description}
            </p>
          )}
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-slate-700">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={editingService ? editingService.is_active : true}
          className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
        />
        Direct zichtbaar op de publieke boekingspagina
      </label>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : editingService ? (
            <Save className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {editingService ? "Wijzigingen opslaan" : "Dienst toevoegen"}
        </button>
      </div>
    </form>
  );
}
