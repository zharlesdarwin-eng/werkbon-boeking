import Link from "next/link";
import { CalendarCheck2, ShieldCheck, Calculator, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">
              WerkBon &amp; Boeking
            </span>
          </div>
          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Inloggen
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Naar dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
            Voor lokale dienstverleners &amp; vakbedrijven
          </span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Direct online afspraken &amp; richtprijs-offertes zonder dubbele
            boekingen.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600">
            WerkBon &amp; Boeking geeft iedere dienstverlener een eigen
            boekingspagina, transparante prijsberekening en een overzichtelijk
            werkbon-dashboard met strikte tenant-isolatie.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              Start met uw bedrijf
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Organisatie aanmaken
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <ShieldCheck className="h-6 w-6 text-slate-900" />
            <h2 className="mt-4 text-base font-semibold">
              Strikte tenant-isolatie
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Elke organisatie werkt volledig gescheiden via PostgreSQL Row Level
              Security op basis van organisatie-lidmaatschap.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <CalendarCheck2 className="h-6 w-6 text-slate-900" />
            <h2 className="mt-4 text-base font-semibold">
              Geen dubbele boekingen
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Atomaire database-constraints voorkomen overlappende tijdsloten
              binnen dezelfde organisatie, ook bij gelijktijdige aanvragen.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <Calculator className="h-6 w-6 text-slate-900" />
            <h2 className="mt-4 text-base font-semibold">
              Server-side richtprijzen
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Prijzen en doorlooptijden worden betrouwbaar op de server berekend
              op basis van gekozen dienst en opties.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
