"use client";

import { useLanguage } from "@/components/LanguageContext";

export function HeroSection() {
  const { lang, t } = useLanguage();

  const ministerName =
    lang === "ta" ? "மருத்துவர் கே. ஜி. அருண்ராஜ்" : "Dr. K. G. Arunraj";
  const ministerPortfolio =
    lang === "ta"
      ? "மாண்புமிகு மருத்துவம், மருத்துவக் கல்வி மற்றும் மக்கள் நல்வாழ்வுத் துறை அமைச்சர்"
      : "Hon'ble Minister for Health, Medical Education and Family Welfare";
  const constituencyRole =
    lang === "ta"
      ? "திருச்செங்கோடு சட்டமன்ற உறுப்பினர் (96)"
      : "Tiruchengode MLA (96)";
  const districtName =
    lang === "ta" ? "நாமக்கல் மாவட்டம்" : "Namakkal District";

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#DC2626] via-[#B91C1C] to-[#7F1D1D] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,218,0,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,218,0,0.28) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative mx-auto flex max-w-5xl flex-col gap-8 px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="flex-1 space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#FFDA00]/60 bg-[#7F1D1D]/70 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#FFDA00]">
            <span className="h-2 w-2 rounded-full bg-[#FFDA00]" />
            <span>{constituencyRole}</span>
          </span>

          <h1 className="break-words text-[clamp(1.625rem,4vw,2.75rem)] font-bold leading-snug tracking-tight text-white">
            {lang === "ta"
              ? "திருச்செங்கோடு தொகுதி மக்கள் சேவை மற்றும் குறைதீர்ப்பு தளம்"
              : "Tiruchengode Constituency Citizen Service & Grievance Portal"}
          </h1>

          <p className="max-w-lg text-sm leading-relaxed text-amber-50/95 sm:text-base">
            {lang === "ta"
              ? "திருச்செங்கோடு நகராட்சி (33 வார்டுகள்) மற்றும் தொகுதி ஊராட்சி மக்களுக்கான நேரடி தேவைகள், புகார்கள் மற்றும் குரல் பதிவு சேவை."
              : "Citizen grievance, public needs, and voice complaint portal for Tiruchengode Municipality (33 Wards) and constituency panchayats."}
          </p>

          <div className="pt-2">
            <a
              href="#new-request"
              className="inline-flex items-center gap-2 rounded-full bg-[#FFDA00] px-6 py-3 text-sm font-bold text-[#111827] shadow-lg transition hover:bg-yellow-300"
            >
              <span>
                {lang === "ta" ? "புகார் / கோரிக்கை பதிவு செய்க" : "Submit a Complaint"}
              </span>
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <aside
          aria-label={ministerName}
          className="w-full max-w-[320px] shrink-0 self-center overflow-hidden rounded-2xl border-2 border-[#FFDA00] bg-gradient-to-b from-[#991B1B] to-[#7F1D1D] p-5 shadow-2xl lg:self-auto"
        >
          <div className="flex flex-col items-center text-center">
            <div
              role="img"
              aria-label={`${ministerName} — ${constituencyRole}`}
              className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#FFDA00] bg-[#7F1D1D]/80 shadow-md"
            >
              <svg
                className="h-24 w-24 text-[#FFDA00]/80"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
            </div>

            <div className="mt-4 space-y-1.5">
              <p className="text-lg font-bold leading-snug text-white">
                {ministerName}
              </p>
              <p className="text-xs font-semibold leading-relaxed text-[#FFDA00]">
                {ministerPortfolio}
              </p>
              <p className="text-xs font-medium text-amber-100">
                {constituencyRole}
              </p>
              <p className="text-[11px] text-amber-100/85">
                {districtName} • {lang === "ta" ? "தமிழக வெற்றிக் கழகம்" : "Tamilaga Vettri Kazhagam"}
              </p>
            </div>
          </div>
        </aside>
      </div>

      <div aria-hidden="true" className="relative -mb-px w-full overflow-hidden leading-none">
        <svg
          viewBox="0 0 1440 40"
          preserveAspectRatio="none"
          className="h-6 w-full sm:h-9"
        >
          <path
            d="M0,40 L0,20 Q720,-10 1440,20 L1440,40 Z"
            fill="#F3F4F6"
          />
        </svg>
      </div>
    </section>
  );
}
