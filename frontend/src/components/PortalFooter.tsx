"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageContext";

export function PortalFooter() {
  const { lang, t } = useLanguage();

  return (
    <footer className="mt-10 w-full bg-[#991B1B] text-white">
      <div className="h-1 w-full bg-[#FACC15]" />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="space-y-1">
          <p className="text-base font-bold text-white">{t.brandTitle}</p>
          <p className="text-xs text-amber-200">{t.brandSub}</p>
          <p className="text-xs text-white/80">
            {lang === "ta"
              ? "டாக்டர் கே. ஜி. அருண்ராஜ் — திருச்செங்கோடு தொகுதி (96), நாமக்கல் மாவட்டம்"
              : "Dr. K. G. Arunraj — Tiruchengode Constituency (96), Namakkal District"}
          </p>
          <p className="text-[11px] text-white/70">
            {lang === "ta" ? "தெரு தரவு " : "Street reference data "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#FACC15]"
            >
              © OpenStreetMap contributors
            </a>{" "}
            (ODbL).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs font-medium text-white/90 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
          <Link href="/#new-request" className="py-1 hover:text-[#FACC15]">
            {t.navNewRequest}
          </Link>
          <Link href="/track" className="py-1 hover:text-[#FACC15]">
            {t.navTrack}
          </Link>
          <Link href="/staff/login" className="py-1 hover:text-[#FACC15]">
            {t.navStaffLogin}
          </Link>
          <Link href="/privacy" className="py-1 hover:text-[#FACC15]">
            {lang === "ta" ? "தனியுரிமைக் கொள்கை" : "Privacy Policy"}
          </Link>
        </div>
      </div>
    </footer>
  );
}
