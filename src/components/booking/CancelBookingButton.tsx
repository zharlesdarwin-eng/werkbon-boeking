"use client";

import { useActionState } from "react";
import { Loader2, XCircle } from "lucide-react";
import {
  cancelBookingByTokenAction,
  type CancelBookingState,
} from "@/app/b/[slug]/manage/actions";

interface CancelBookingButtonProps {
  token: string;
  slug: string;
}

const INITIAL_STATE: CancelBookingState = {
  error: null,
  cancelled: false,
};

export function CancelBookingButton({ token, slug }: CancelBookingButtonProps) {
  const [state, formAction, isPending] = useActionState(
    cancelBookingByTokenAction,
    INITIAL_STATE,
  );

  if (state.cancelled) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
        Uw afspraak is geannuleerd. Het tijdslot is direct weer vrijgegeven.
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="slug" value={slug} />

      {state.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <XCircle className="h-4 w-4" />
        )}
        Afspraak annuleren
      </button>
    </form>
  );
}
