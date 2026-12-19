"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";

export function PortalHeader() {
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleLanguage = () => {
    setLang(lang === "ta" ? "en" : "ta");
  };

  const altLanguageLabel = lang === "ta" ? "English" : "தமிழ்";

  return (
    <header className="sticky top-0 z-30 w-full border-b-4 border-[#FFD600] bg-[#B71C1C] text-white shadow-md">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-3 md:min-h-[90px] md:px-6 md:py-0">
        <Link href="/" className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#FFD600] bg-[#7F1D1D] text-xs font-bold tracking-wider text-[#FFD600] shadow-sm sm:h-14 sm:w-14">
            <span>TVK</span>
          </div>
          <div>
            <p className="text-lg font-bold leading-tight text-white sm:text-2xl md:text-[28px]">
              Tamilaga Vettri Kazhagam
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#FFD600] sm:text-sm">
              உங்கள் உரிமையை பதிவு செய்யுங்கள்!
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-4 md:flex">
          <Link
            href="/track"
            className="rounded px-2.5 py-1.5 text-sm font-medium text-white transition hover:bg-[#991B1B]"
          >
            {t.navTrack}
          </Link>

          <button
            type="button"
            onClick={toggleLanguage}
            className="rounded border border-white/40 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-[#991B1B]"
          >
            {altLanguageLabel}
          </button>

          <Link
            href="/staff/login"
            className="rounded bg-[#FFD600] px-4 py-2 text-sm font-medium text-[#111827] shadow-sm transition hover:bg-yellow-300"
          >
            {t.navStaffLogin}
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded p-2 text-white hover:bg-[#991B1B] md:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav className="border-t border-white/20 bg-[#991B1B] px-4 py-3 md:hidden">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-2">
            <Link
              href="/track"
              onClick={() => setMobileOpen(false)}
              className="rounded px-3 py-2 text-sm font-medium text-white hover:bg-[#B71C1C]"
            >
              {t.navTrack}
            </Link>
            <button
              type="button"
              onClick={() => {
                toggleLanguage();
                setMobileOpen(false);
              }}
              className="rounded border border-white/30 px-3 py-2 text-left text-sm font-medium text-white hover:bg-[#B71C1C]"
            >
              {altLanguageLabel}
            </button>
            <Link
              href="/staff/login"
              onClick={() => setMobileOpen(false)}
              className="rounded bg-[#FFD600] px-3 py-2 text-center text-sm font-medium text-[#111827] hover:bg-yellow-300"
            >
              {t.navStaffLogin}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
