"use client";

import { useActionState, useState } from "react";
import { Loader2, Building2 } from "lucide-react";
import {
  createOrganizationAction,
  type OnboardingActionState,
} from "@/app/(dashboard)/onboarding/actions";
import { slugifyOrganizationName } from "@/lib/validators/organization";

interface OnboardingFormProps {
  defaultEmail: string;
}

const INITIAL_STATE: OnboardingActionState = {
  error: null,
};

export function OnboardingForm({ defaultEmail }: OnboardingFormProps) {
  const [state, formAction, isPending] = useActionState(
    createOrganizationAction,
    INITIAL_STATE,
  );

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEditedManually, setSlugEditedManually] = useState(false);

  function handleNameChange(value: string) {
    setName(value);
    if (!slugEditedManually) {
      setSlug(slugifyOrganizationName(value));
    }
  }

  function handleSlugChange(value: string) {
    setSlugEditedManually(true);
    setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
  }

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      {state.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-slate-700"
        >
          Bedrijfsnaam *
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
          placeholder="Bijv. Bakker Loodgietersbedrijf"
          className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
        />
        {state.fieldErrors?.name && (
          <p className="mt-1 text-xs text-red-600">{state.fieldErrors.name}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="slug"
          className="block text-sm font-medium text-slate-700"
        >
          Unieke boekings-URL *
        </label>
        <div className="mt-1.5 flex rounded-lg border border-slate-300 focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900">
          <span className="inline-flex items-center rounded-l-lg border-r border-slate-300 bg-slate-50 px-3 text-xs text-slate-500 sm:text-sm">
            /b/
          </span>
          <input
            id="slug"
            name="slug"
            type="text"
            required
            value={slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="bakker-loodgieter"
            className="block w-full rounded-r-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Alleen kleine letters, cijfers en koppeltekens.
        </p>
        {state.fieldErrors?.slug && (
          <p className="mt-1 text-xs text-red-600">{state.fieldErrors.slug}</p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact_email"
            className="block text-sm font-medium text-slate-700"
          >
            Zakelijk e-mailadres *
          </label>
          <input
            id="contact_email"
            name="contact_email"
            type="email"
            required
            defaultValue={defaultEmail}
            placeholder="info@uwbedrijf.nl"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {state.fieldErrors?.contact_email && (
            <p className="mt-1 text-xs text-red-600">
              {state.fieldErrors.contact_email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="city"
            className="block text-sm font-medium text-slate-700"
          >
            Vestigingsplaats *
          </label>
          <input
            id="city"
            name="city"
            type="text"
            required
            placeholder="Bijv. Utrecht"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {state.fieldErrors?.city && (
            <p className="mt-1 text-xs text-red-600">
              {state.fieldErrors.city}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="phone"
          className="block text-sm font-medium text-slate-700"
        >
          Telefoonnummer (optioneel)
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          placeholder="06-12345678"
          className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
        />
        {state.fieldErrors?.phone && (
          <p className="mt-1 text-xs text-red-600">{state.fieldErrors.phone}</p>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        Na het aanmaken wordt u automatisch ingesteld als <strong>owner</strong>{" "}
        en worden standaard werkdagen (maandag t/m vrijdag, 09:00 – 17:00)
        klaargezet.
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Building2 className="h-4 w-4" />
        )}
        Organisatie aanmaken
      </button>
    </form>
  );
}
