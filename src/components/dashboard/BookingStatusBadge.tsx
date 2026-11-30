import type { BookingStatus } from "@/types/database";

const STATUS_CONFIG: Record<
  BookingStatus,
  { label: string; className: string }
> = {
  nieuw: {
    label: "Nieuw",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  bevestigd: {
    label: "Bevestigd",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  afgerond: {
    label: "Afgerond",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  geannuleerd: {
    label: "Geannuleerd",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

interface BookingStatusBadgeProps {
  status: BookingStatus;
}

export function BookingStatusBadge({ status }: BookingStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}
