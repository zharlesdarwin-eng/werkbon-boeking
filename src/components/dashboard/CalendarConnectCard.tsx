"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CalendarConnectCardProps {
  calendarFeedUrl: string;
}

function toWebcalUrl(httpUrl: string): string {
  return httpUrl.replace(/^https?:\/\//i, "webcal://");
}

export function CalendarConnectCard({
  calendarFeedUrl,
}: CalendarConnectCardProps) {
  const [copied, setCopied] = useState(false);

  const webcalUrl = toWebcalUrl(calendarFeedUrl);
  const googleCalendarUrl = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl)}`;
  const outlookUrl = `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(calendarFeedUrl)}&name=${encodeURIComponent("WerkBon & Boeking")}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(calendarFeedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API niet beschikbaar
    }
  }

  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">
          Agenda koppelen
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Synchroniseer nieuwe boekingen automatisch met uw eigen agenda.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={googleCalendarUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          Google Calendar
        </a>

        <a
          href={webcalUrl}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <svg
            className="h-4 w-4 text-slate-900"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
          </svg>
          Apple Agenda
        </a>

        <a
          href={outlookUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#0078D4"
              d="M21 5.5v13a1.5 1.5 0 0 1-1.5 1.5H9.5A1.5 1.5 0 0 1 8 18.5v-13A1.5 1.5 0 0 1 9.5 4h10A1.5 1.5 0 0 1 21 5.5Z"
            />
            <path
              fill="#0364B8"
              d="M3 7.5A1.5 1.5 0 0 1 4.5 6h7A1.5 1.5 0 0 1 13 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 16.5v-9Z"
            />
            <path
              fill="#FFFFFF"
              d="M8 9.2c-1.55 0-2.6 1.15-2.6 2.8s1.05 2.8 2.6 2.8 2.6-1.15 2.6-2.8-1.05-2.8-2.6-2.8Zm0 4.4c-.85 0-1.4-.68-1.4-1.6s.55-1.6 1.4-1.6 1.4.68 1.4 1.6-.55 1.6-1.4 1.6Z"
            />
          </svg>
          Outlook
        </a>

        <button
          type="button"
          onClick={handleCopy}
          title="Kopieer .ics link"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              Gekopieerd
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Kopieer link
            </>
          )}
        </button>
      </div>
    </div>
  );
}
