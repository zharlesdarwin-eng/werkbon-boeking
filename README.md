# WerkBon & Boeking

Multi-tenant afspraak- en offerte-webapp voor lokale dienstverleners in Nederland, gebouwd met **Next.js 15 (App Router)**, **TypeScript (strict mode)**, **Tailwind CSS** en **Supabase (PostgreSQL + Auth + RLS)**.

## Belangrijkste architectuurkeuzes

### 1. Atomaire dubbele-boeking-preventie (`EXCLUDE USING gist`)
In `supabase/schema.sql` voorkomt de PostgreSQL exclusion constraint `no_overlapping_active_bookings` op databaseniveau dat twee actieve boekingen (`status <> 'geannuleerd'`) binnen dezelfde `organization_id` een overlappend tijdvenster (`tstzrange(start_at, end_at, '[)')`) krijgen.
- Zelfs bij gelijktijdige aanvragen op hetzelfde tijdslot kan er nooit een dubbele boeking ontstaan.
- `createBookingAction` vangt Postgres-foutcode `23P01` (`exclusion_violation`) op en toont een duidelijke Nederlandse melding zonder 500-fout.

### 2. Server-side prijsberekening
Richtprijzen worden uitsluitend op de server berekend via `calculateQuotePrice()` (`src/lib/pricing.ts`) op basis van de `base_price_eur` van de actieve dienst in PostgreSQL en optionele toeslagen (spoed `+25%`, voorrijkosten). Prijzen vanaf de client worden nooit vertrouwd.

### 3. Strikte multi-tenant isolatie (RLS)
Alle tabellen (`organizations`, `organization_members`, `services`, `availability_rules`, `bookings`) zijn beveiligd met Row Level Security op basis van `organization_id` en de helperfunctie `is_org_member(target_org_id)`.
- Dashboardroutes (`/dashboard`, `/onboarding`) zijn afgeschermd via middleware (`src/lib/supabase/middleware.ts`).
- De CSV-export (`/api/bookings/export`) verifieert lidmaatschap van de actieve organisatie en past escaping tegen CSV formula injection toe.

## Lokaal opstarten

1. **Omgevingsvariabelen instellen**
   ```bash
   cp .env.example .env.local
   ```
   Vul `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `SUPABASE_SERVICE_ROLE_KEY` in.

2. **Database-schema uitvoeren**
   Voer `supabase/schema.sql` uit in de Supabase SQL Editor.

3. **Demo-data seeden (optioneel)**
   ```bash
   npm run seed
   ```
   Dit maakt idempotent de demo-organisatie `WerkBon Studio Utrecht` (`/b/klussenbedrijf-utrecht`) aan met diensten, openingstijden en voorbeeldboekingen.

4. **Development server starten**
   ```bash
   npm run dev
   ```
