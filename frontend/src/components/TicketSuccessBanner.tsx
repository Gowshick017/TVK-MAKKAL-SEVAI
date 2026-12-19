"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageContext";
import type { TicketCreateResponse } from "@/lib/api";

export function TicketSuccessBanner({ ticket }: { ticket: TicketCreateResponse }) {
  const { t } = useLanguage();

  return (
    <div className="mb-6 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
      <p className="text-sm font-bold">{t.ticketSuccessTitle}</p>
      <p className="mt-1 text-xs">{t.ticketSuccessSub}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <code className="rounded-lg bg-white px-3 py-1.5 text-base font-bold tracking-wider text-emerald-900 shadow-sm">
          {ticket.ticket_number}
        </code>
        <Link
          href={`/track?ticket=${encodeURIComponent(ticket.ticket_number)}`}
          className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
        >
          {t.trackNow} →
        </Link>
      </div>
      {ticket.requires_location_review && (
        <p className="mt-2 text-xs text-amber-900">ℹ️ {t.locationReviewNote}</p>
      )}
    </div>
  );
}
