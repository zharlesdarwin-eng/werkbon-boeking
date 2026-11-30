"use client";

import { useActionState, useState, useTransition } from "react";
import { Clock, Loader2, Plus, Trash2 } from "lucide-react";
import {
  addAvailabilityRuleAction,
  deleteAvailabilityRuleAction,
  type AvailabilityActionState,
} from "@/app/(dashboard)/dashboard/availability/actions";
import {
  ORDERED_WEEKDAYS,
  WEEKDAY_LABELS,
} from "@/lib/validators/service";
import type { AvailabilityRule } from "@/types/database";

interface AvailabilityManagerProps {
  rules: AvailabilityRule[];
}

const INITIAL_STATE: AvailabilityActionState = {
  error: null,
  success: null,
};

function formatTimeShort(time: string): string {
  return time.slice(0, 5);
}

export function AvailabilityManager({ rules }: AvailabilityManagerProps) {
  const [state, formAction, isPending] = useActionState(
    addAvailabilityRuleAction,
    INITIAL_STATE,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  function handleDelete(ruleId: string) {
    setDeleteError(null);
    startDeleteTransition(async () => {
      const result = await deleteAvailabilityRuleAction(ruleId);
      if (result.error) {
        setDeleteError(result.error);
      }
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        action={formAction}
        className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Tijdvenster toevoegen
        </h2>

        {state.error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {state.error}
          </div>
        )}

        {state.success && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
            {state.success}
          </div>
        )}

        <div>
          <label
            htmlFor="day_of_week"
            className="block text-sm font-medium text-slate-700"
          >
            Weekdag
          </label>
          <select
            id="day_of_week"
            name="day_of_week"
            defaultValue="1"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            {ORDERED_WEEKDAYS.map((day) => (
              <option key={day} value={day}>
                {WEEKDAY_LABELS[day]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="start_time"
              className="block text-sm font-medium text-slate-700"
            >
              Starttijd
            </label>
            <input
              id="start_time"
              name="start_time"
              type="time"
              required
              defaultValue="09:00"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="end_time"
              className="block text-sm font-medium text-slate-700"
            >
              Eindtijd
            </label>
            <input
              id="end_time"
              name="end_time"
              type="time"
              required
              defaultValue="17:00"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Toevoegen
        </button>
      </form>

      <div className="space-y-4 lg:col-span-8">
        {deleteError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {deleteError}
          </div>
        )}

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs">
          {ORDERED_WEEKDAYS.map((day) => {
            const dayRules = rules.filter((r) => r.day_of_week === day);

            return (
              <div
                key={day}
                className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
              >
                <span className="w-32 text-sm font-semibold text-slate-900">
                  {WEEKDAY_LABELS[day]}
                </span>

                <div className="flex flex-1 flex-wrap items-center gap-2">
                  {dayRules.length === 0 ? (
                    <span className="text-xs text-slate-400">Gesloten</span>
                  ) : (
                    dayRules.map((rule) => (
                      <div
                        key={rule.id}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800"
                      >
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        <span>
                          {formatTimeShort(rule.start_time)} –{" "}
                          {formatTimeShort(rule.end_time)}
                        </span>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDelete(rule.id)}
                          aria-label={`Verwijder tijdvenster ${formatTimeShort(rule.start_time)} - ${formatTimeShort(rule.end_time)}`}
                          className="ml-1 rounded p-0.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
