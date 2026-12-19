"use client";

import { useLanguage } from "@/components/LanguageContext";

export default function PrivacyPage() {
  const { lang } = useLanguage();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-[#B91C1C]">
          {lang === "ta" ? "தனியுரிமை மற்றும் தரவுப் பாதுகாப்பு" : "Privacy & Data Protection"}
        </h1>
        <p className="text-sm leading-relaxed text-[#111827]">
          {lang === "ta"
            ? "திருச்செங்கோடு சட்டமன்றத் தொகுதி (96) மக்கள் சேவைத் தளத்தில் பதிவிடப்படும் உங்கள் பெயர், கைபேசி எண், இருப்பிடம் மற்றும் இணைப்புகள் குறைதீர்ப்பு நடவடிக்கைக்காக மட்டுமே பாதுகாப்பாகச் சேமிக்கப்படுகின்றன."
            : "Citizen contact details, location coordinates, and uploaded attachments submitted to TVK Makkal Sevai – Tiruchengode (AC-096) are stored privately and used solely for grievance resolution and public service delivery."}
        </p>
        <p className="text-sm leading-relaxed text-[#6B7280]">
          {lang === "ta"
            ? "அங்கீகரிக்கப்பட்ட தொகுதிப் பணியாளர்கள் மட்டுமே தனிப்பட்ட இணைப்புகளைப் பார்வையிட முடியும். டிக்கெட் நிலையை அறிய கைபேசி எண் சரிபார்ப்பு அவசியம்."
            : "Uploaded files are stored outside public web directories and accessible only to authorized constituency staff. Public ticket tracking requires mobile number verification."}
        </p>
      </section>
    </main>
  );
}
