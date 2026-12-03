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
    <div className="flex w-full min-w-0 items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <Building2 className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <select
          aria-label="Actieve organisatie"
          disabled={isPending}
          value={activeOrganizationId}
          onChange={(e) => handleChange(e.target.value)}
          className="w-full truncate rounded-lg border border-slate-200 bg-white py-1.5 pr-7 pl-8 text-xs font-medium text-slate-800 transition hover:border-slate-300 focus:border-blue-700 focus:outline-none disabled:opacity-60"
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
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
      >
        <Plus className="h-4 w-4" />
      </Link>
    </div>
  );
}
