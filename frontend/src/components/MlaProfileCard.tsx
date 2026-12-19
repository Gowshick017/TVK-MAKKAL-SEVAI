"use client";

import Image from "next/image";
import { Building2, Mail, MapPin, Phone } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";

const OFFICE_PHONE = process.env.NEXT_PUBLIC_MLA_OFFICE_PHONE ?? "";
const OFFICE_EMAIL = process.env.NEXT_PUBLIC_MLA_OFFICE_EMAIL ?? "";
const PORTRAIT_URL = process.env.NEXT_PUBLIC_MLA_PORTRAIT_URL ?? "";

export function MlaProfileCard() {
  const { lang } = useLanguage();

  const name =
    lang === "ta" ? "மருத்துவர் கே. ஜி. அருண்ராஜ்" : "Dr. K. G. Arunraj";
  const portfolioEn =
    "Hon'ble Minister for Health, Medical Education and Family Welfare";
  const portfolioTa =
    "மாண்புமிகு மருத்துவம், மருத்துவக் கல்வி மற்றும் மக்கள் நல்வாழ்வுத் துறை அமைச்சர்";

  return (
    <section className="mx-auto max-w-[1080px] overflow-hidden rounded-2xl border border-slate-200 border-b-4 border-b-[#FACC15] bg-white shadow-md">
      <div className="flex flex-col md:min-h-[310px] md:flex-row">
        {/* Left Portrait Frame (~280px on desktop) */}
        <div className="relative flex h-64 w-full shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-[#7F1D1D] md:h-auto md:w-[280px]">
          {PORTRAIT_URL ? (
            <Image
              src={PORTRAIT_URL}
              alt={`${name} — Tiruchengode MLA (96)`}
              fill
              sizes="(max-width: 768px) 100vw, 280px"
              className="object-cover"
            />
          ) : (
            <div
              role="img"
              aria-label={`${name} — Tiruchengode MLA (96)`}
              className="flex flex-col items-center justify-center gap-2 text-center text-[#FACC15]"
            >
              <svg
                className="h-24 w-24 opacity-90"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
            </div>
          )}
        </div>

        {/* Right Minister & Constituency Details */}
        <div className="flex flex-1 flex-col justify-center space-y-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#B91C1C] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              {lang === "ta" ? "அமைச்சர்" : "Minister"}
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-[#991B1B]">
              {lang === "ta"
                ? "திருச்செங்கோடு MLA (96)"
                : "Tiruchengode MLA (96)"}
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="break-words text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-3xl">
              {name}
            </h2>
            <p className="break-words text-sm font-semibold text-[#B91C1C] sm:text-base">
              {lang === "ta" ? portfolioTa : portfolioEn}
            </p>
            <p className="break-words text-xs font-medium text-[#6B7280] sm:text-sm">
              {lang === "ta" ? portfolioEn : portfolioTa}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-[#111827] sm:text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3F4F6] px-3 py-1.5">
              <Building2 className="h-4 w-4 text-[#B91C1C]" />
              <span>
                {lang === "ta"
                  ? "தமிழக வெற்றிக் கழகம்"
                  : "Tamilaga Vettri Kazhagam"}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3F4F6] px-3 py-1.5">
              <MapPin className="h-4 w-4 text-[#B91C1C]" />
              <span>
                {lang === "ta"
                  ? "திருச்செங்கோடு (96), நாமக்கல் மாவட்டம்"
                  : "Tiruchengode (96), Namakkal District"}
              </span>
            </span>
          </div>

          {(OFFICE_PHONE || OFFICE_EMAIL) && (
            <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-sm">
              {OFFICE_PHONE && (
                <a
                  href={`tel:${OFFICE_PHONE.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#B91C1C] hover:underline"
                >
                  <Phone className="h-4 w-4" />
                  <span>{OFFICE_PHONE}</span>
                </a>
              )}
              {OFFICE_EMAIL && (
                <a
                  href={`mailto:${OFFICE_EMAIL}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 break-all font-semibold text-[#B91C1C] hover:underline"
                >
                  <Mail className="h-4 w-4" />
                  <span>{OFFICE_EMAIL}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
