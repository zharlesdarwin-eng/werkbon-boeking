# DESIGN_SPEC.md — WerkBon & Boeking ("Clean Tactical Light")

## 1. Kleurenpalet
- **Canvas achtergrond**: `#F8FAFC` (`slate-50`)
- **Surface / Kaarten / Modals**: `#FFFFFF` met `1px solid #E2E8F0` (`slate-200`) borders
- **Primaire tekst**: `#0F172A` (`slate-900`)
- **Secundaire tekst**: `#475569` (`slate-600`)
- **Primaire CTA**: `#1D4ED8` (`blue-700`, hover `#1E40AF` / `blue-800`)
- **Semantische status-badges**:
  - *Nieuw*: `bg-sky-50 text-sky-700 border-sky-200`
  - *Bevestigd*: `bg-amber-50 text-amber-700 border-amber-200` / *Ingepland*: `bg-blue-50 text-blue-700 border-blue-200`
  - *Afgerond*: `bg-emerald-50 text-emerald-700 border-emerald-200`
  - *Geannuleerd*: `bg-red-50 text-red-700 border-red-200`

## 2. Typografie & Cijfers
- **Font**: System UI / Inter-stijl sans-serif
- **Verplicht `tabular-nums`**: Alle eurobedragen, btw-splitsingen (ex. btw, 21% btw, incl. btw), tijdsloten en werkbonnummers (`WB-...`) gebruiken `tabular-nums`.

## 3. Geometrie
- Inputs & buttons: `rounded-lg` (`8px`)
- Kaarten & hoofdcontainers: `rounded-xl` (`12px`)
