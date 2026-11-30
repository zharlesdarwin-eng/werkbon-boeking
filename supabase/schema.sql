CREATE EXTENSION IF NOT EXISTS "btree_gist";

CREATE TYPE booking_status AS ENUM ('nieuw', 'bevestigd', 'afgerond', 'geannuleerd');
CREATE TYPE org_member_role AS ENUM ('owner', 'staff');

-- 1. Organisaties (tenants)
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  contact_email TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Koppeling gebruikers <-> organisaties (multi-tenant membership)
CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role org_member_role NOT NULL DEFAULT 'staff',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, user_id)
);

-- 3. Diensten / pakketten met server-side basisprijs en duur
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  duration_min INT NOT NULL CHECK (duration_min > 0 AND duration_min <= 1440),
  base_price_eur NUMERIC(10, 2) NOT NULL CHECK (base_price_eur >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Beschikbaarheid per weekdag (0 = zondag t/m 6 = zaterdag)
CREATE TABLE availability_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  day_of_week INT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  CHECK (end_time > start_time),
  UNIQUE (organization_id, day_of_week, start_time, end_time)
);

-- 5. Boekingen & offerte-aanvragen
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  notes TEXT,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  estimated_price_eur NUMERIC(10, 2) NOT NULL CHECK (estimated_price_eur >= 0),
  status booking_status NOT NULL DEFAULT 'nieuw',
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_at > start_at),
  -- Voorkomt overlappende actieve boekingen binnen dezelfde organisatie
  CONSTRAINT no_overlapping_active_bookings
    EXCLUDE USING gist (
      organization_id WITH =,
      tstzrange(start_at, end_at, '[)') WITH &&
    ) WHERE (status <> 'geannuleerd')
);

-- Helperfunctie voor lidmaatschapscheck in RLS
CREATE OR REPLACE FUNCTION is_org_member(target_org_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM organization_members
    WHERE organization_id = target_org_id
      AND user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- RLS inschakelen
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Organizations policies
CREATE POLICY "Members read own organizations"
  ON organizations FOR SELECT USING (is_org_member(id));
CREATE POLICY "Authenticated users create organization"
  ON organizations FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Members policies
CREATE POLICY "Members read memberships of own orgs"
  ON organization_members FOR SELECT USING (is_org_member(organization_id));
CREATE POLICY "Creator or owner adds member"
  ON organization_members FOR INSERT WITH CHECK (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM organization_members m
      WHERE m.organization_id = organization_members.organization_id
        AND m.user_id = auth.uid()
        AND m.role = 'owner'
    )
  );

-- Services policies (publiek leesbaar voor actieve diensten op /b/[slug], beheer door leden)
CREATE POLICY "Public reads active services"
  ON services FOR SELECT USING (is_active = TRUE OR is_org_member(organization_id));
CREATE POLICY "Org members manage services"
  ON services FOR ALL USING (is_org_member(organization_id));

-- Availability policies
CREATE POLICY "Public reads availability rules"
  ON availability_rules FOR SELECT USING (TRUE);
CREATE POLICY "Org members manage availability rules"
  ON availability_rules FOR ALL USING (is_org_member(organization_id));

-- Bookings policies (publieke aanvraag via server action/route; lezen & beheren alleen door org-leden)
CREATE POLICY "Org members read own bookings"
  ON bookings FOR SELECT USING (is_org_member(organization_id));
CREATE POLICY "Org members update own bookings"
  ON bookings FOR UPDATE USING (is_org_member(organization_id));

-- Publieke RPC-functies voor /b/[slug] (zonder service_role key nodig)
CREATE OR REPLACE FUNCTION get_public_organization_by_slug(target_slug TEXT)
RETURNS TABLE (
  id UUID,
  name TEXT,
  slug TEXT,
  city TEXT,
  phone TEXT,
  contact_email TEXT
) AS $$
  SELECT o.id, o.name, o.slug, o.city, o.phone, o.contact_email
  FROM organizations o
  WHERE o.slug = target_slug
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_busy_slots_for_org(
  target_org_id UUID,
  range_start TIMESTAMPTZ,
  range_end TIMESTAMPTZ
)
RETURNS TABLE (
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ
) AS $$
  SELECT b.start_at, b.end_at
  FROM bookings b
  WHERE b.organization_id = target_org_id
    AND b.status <> 'geannuleerd'
    AND b.start_at < range_end
    AND b.end_at > range_start;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION create_public_booking(
  p_organization_id UUID,
  p_service_id UUID,
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_notes TEXT,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_estimated_price_eur NUMERIC
)
RETURNS UUID AS $$
DECLARE
  v_booking_id UUID;
BEGIN
  INSERT INTO bookings (
    organization_id,
    service_id,
    customer_name,
    customer_email,
    customer_phone,
    notes,
    start_at,
    end_at,
    estimated_price_eur,
    status
  )
  VALUES (
    p_organization_id,
    p_service_id,
    p_customer_name,
    p_customer_email,
    p_customer_phone,
    p_notes,
    p_start_at,
    p_end_at,
    p_estimated_price_eur,
    'nieuw'
  )
  RETURNING id INTO v_booking_id;

  RETURN v_booking_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_public_organization_by_slug(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_busy_slots_for_org(UUID, TIMESTAMPTZ, TIMESTAMPTZ) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_public_booking(UUID, UUID, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, NUMERIC) TO anon, authenticated;

-- Calendar feed token & klant-beheer RPC's
ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS calendar_token UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE;

CREATE OR REPLACE FUNCTION get_booking_for_manage(p_booking_id UUID)
RETURNS TABLE (
  id UUID,
  organization_id UUID,
  organization_name TEXT,
  organization_slug TEXT,
  service_name TEXT,
  duration_min INT,
  customer_name TEXT,
  customer_email TEXT,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  estimated_price_eur NUMERIC,
  status booking_status
) AS $$
  SELECT
    b.id,
    b.organization_id,
    o.name AS organization_name,
    o.slug AS organization_slug,
    s.name AS service_name,
    s.duration_min,
    b.customer_name,
    b.customer_email,
    b.start_at,
    b.end_at,
    b.estimated_price_eur,
    b.status
  FROM bookings b
  JOIN organizations o ON o.id = b.organization_id
  JOIN services s ON s.id = b.service_id
  WHERE b.id = p_booking_id
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION cancel_public_booking(p_booking_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_updated INT;
BEGIN
  UPDATE bookings
  SET status = 'geannuleerd',
      internal_notes = COALESCE(internal_notes || E'\n', '') || '[Geannuleerd door klant via beheerlink]'
  WHERE id = p_booking_id
    AND status IN ('nieuw', 'bevestigd')
    AND start_at > NOW() + INTERVAL '24 hours';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_calendar_bookings_by_token(p_calendar_token UUID)
RETURNS TABLE (
  organization_name TEXT,
  booking_id UUID,
  service_name TEXT,
  customer_name TEXT,
  customer_email TEXT,
  notes TEXT,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  status booking_status
) AS $$
  SELECT
    o.name AS organization_name,
    b.id AS booking_id,
    s.name AS service_name,
    b.customer_name,
    b.customer_email,
    b.notes,
    b.start_at,
    b.end_at,
    b.status
  FROM organizations o
  JOIN bookings b ON b.organization_id = o.id
  JOIN services s ON s.id = b.service_id
  WHERE o.calendar_token = p_calendar_token
    AND b.status <> 'geannuleerd'
  ORDER BY b.start_at ASC;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION get_booking_for_manage(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION cancel_public_booking(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_calendar_bookings_by_token(UUID) TO anon, authenticated;
