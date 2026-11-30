import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { Organization, OrgMemberRole } from "@/types/database";

export const ACTIVE_ORG_COOKIE = "werkbon_active_org";

export interface OrganizationMembership {
  organization: Organization;
  role: OrgMemberRole;
}

export interface ActiveTenantContext {
  userId: string;
  userEmail: string | null;
  memberships: OrganizationMembership[];
  activeMembership: OrganizationMembership | null;
}

interface MembershipQueryRow {
  role: OrgMemberRole;
  organizations: Organization | null;
}

export async function getActiveTenantContext(
  requestedOrgId?: string | null,
): Promise<ActiveTenantContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: rows, error } = await supabase
    .from("organization_members")
    .select("role, organizations(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Kon organisaties niet ophalen: ${error.message}`);
  }

  const typedRows = (rows ?? []) as unknown as MembershipQueryRow[];
  const memberships: OrganizationMembership[] = typedRows
    .filter((row): row is { role: OrgMemberRole; organizations: Organization } =>
      Boolean(row.organizations),
    )
    .map((row) => ({
      role: row.role,
      organization: row.organizations,
    }));

  if (memberships.length === 0) {
    return {
      userId: user.id,
      userEmail: user.email ?? null,
      memberships: [],
      activeMembership: null,
    };
  }

  const cookieStore = await cookies();
  const cookieOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value ?? null;
  const preferredOrgId = requestedOrgId ?? cookieOrgId;

  const activeMembership =
    memberships.find((m) => m.organization.id === preferredOrgId) ??
    memberships[0] ??
    null;

  return {
    userId: user.id,
    userEmail: user.email ?? null,
    memberships,
    activeMembership,
  };
}
