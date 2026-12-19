"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/components/LanguageContext";
import { trackTicket, type TicketTrackResponse } from "@/lib/api";
import { STATUS_LABELS } from "@/lib/i18n";

function TrackInner() {
  const { lang, t } = useLanguage();
  const searchParams = useSearchParams();
  const [ticketNumber, setTicketNumber] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TicketTrackResponse | null>(null);

  useEffect(() => {
    const initial = searchParams.get("ticket");
    if (initial) setTicketNumber(initial);
  }, [searchParams]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await trackTicket(ticketNumber.trim(), mobile.trim());
      setResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to track ticket.");
    } finally {
      setLoading(false);
    }
  };

  const statusMeta = result
    ? STATUS_LABELS[result.status] ?? {
        en: result.status,
        ta: result.status,
        color: "bg-slate-100 text-slate-800",
      }
    : null;

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[#111827] sm:text-3xl">{t.trackTitle}</h1>
        <p className="mt-1.5 text-sm text-[#6B7280]">{t.trackSub}</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <form onSubmit={handleTrack} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={ticketNumber}
            onChange={(e) => setTicketNumber(e.target.value)}
            placeholder="TVK-TCG-2026-000001"
            aria-label={t.ticketNumber}
            className="h-11 flex-1 rounded-lg border border-[#D1D5DB] px-3 text-base uppercase text-[#111827] focus:border-[#B91C1C] focus:outline-none sm:text-sm"
          />
          <input
            type="text"
            required
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder={lang === "ta" ? "கைபேசி / கடைசி 4" : "Mobile / Last 4"}
            aria-label={t.mobileVerify}
            className="h-11 w-full rounded-lg border border-[#D1D5DB] px-3 text-base text-[#111827] focus:border-[#B91C1C] focus:outline-none sm:w-44 sm:text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] rounded-lg bg-[#B91C1C] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#991B1B] disabled:opacity-60"
          >
            {loading ? "..." : t.trackButton}
          </button>
        </form>

        {errorMsg && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[#991B1B]">
            {errorMsg}
          </p>
        )}
      </section>

      {!result && !loading && !errorMsg && (
        <div className="py-10 text-center text-sm text-[#6B7280]">
          <p className="font-medium">
            {lang === "ta"
              ? "உதாரண வடிவம்: TVK-TCG-2026-000001"
              : "Format example: TVK-TCG-2026-000001"}
          </p>
        </div>
      )}

      {result && statusMeta && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-semibold text-[#6B7280]">
                {result.ticket_number} •{" "}
                {lang === "ta" ? result.category_name_ta : result.category_name_en}
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#111827]">
                {result.title}
              </h2>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${statusMeta.color}`}
            >
              {lang === "ta" ? statusMeta.ta : statusMeta.en}
            </span>
          </div>

          {result.resolution_notes && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <strong>{lang === "ta" ? "தீர்வு குறிப்பு:" : "Resolution:"}</strong>{" "}
              {result.resolution_notes}
            </div>
          )}

          <h3 className="mt-6 text-sm font-bold text-[#111827]">
            {t.timelineTitle}
          </h3>
          <ol className="mt-3 space-y-3 border-l-2 border-[#B91C1C]/30 pl-4">
            {result.timeline.map((item, idx) => {
              const st = STATUS_LABELS[item.to_status];
              return (
                <li key={idx} className="space-y-0.5 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#111827]">
                      {st ? (lang === "ta" ? st.ta : st.en) : item.to_status}
                    </span>
                    <span className="text-xs text-[#6B7280]">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </div>
                  {item.remarks && (
                    <p className="text-xs text-[#6B7280]">{item.remarks}</p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </main>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#6B7280]">Loading...</div>}>
      <TrackInner />
    </Suspense>
  );
}
