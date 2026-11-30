"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import { switchOrganizationAction } from "@/app/(dashboard)/actions";
import type { OrganizationMembership } from "@/lib/tenant";

interface TenantSelectorProps {
  memberships: OrganizationMembership[];
  activeOrganizationId: string;
}

export function TenantSelector({
  memberships,
  activeOrganizationId,
}: TenantSelectorProps) {
  const [isPending, startTransition] = useTransition();

  function handleChange(organizationId: string) {
    if (organizationId === activeOrganizationId) return;
    startTransition(async () => {
      await switchOrganizationAction(organizationId);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex items-center">
        <Building2 className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-500" />
        <select
          aria-label="Actieve organisatie"
          disabled={isPending}
          value={activeOrganizationId}
          onChange={(e) => handleChange(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white py-1.5 pr-8 pl-8 text-sm font-medium text-slate-800 shadow-2xs transition hover:border-slate-400 focus:border-slate-900 focus:outline-none disabled:opacity-60"
        >
          {memberships.map((membership) => (
            <option
              key={membership.organization.id}
              value={membership.organization.id}
            >
              {membership.organization.name}
            </option>
          ))}
        </select>
      </div>

      <Link
        href="/onboarding"
        title="Nieuwe organisatie aanmaken"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
      >
        <Plus className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Nieuw bedrijf</span>
      </Link>
    </div>
  );
}
