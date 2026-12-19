"use client";

import { useState } from "react";
import { FileText, HandHeart, Mic } from "lucide-react";
import { Complaint } from "@/components/Complaint";
import { useLanguage } from "@/components/LanguageContext";
import { Needs } from "@/components/Needs";
import { VoiceComplaint } from "@/components/VoiceComplaint";

type TabType = "need" | "complaint" | "voice";

export function RequestTabs() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>("need");

  return (
    <section
      id="new-request"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
    >
      <div className="mb-5 border-l-4 border-[#B91C1C] pl-3">
        <h2 className="text-xl font-bold text-[#111827] sm:text-2xl">
          {t.newRequestTitle}
        </h2>
        <p className="mt-0.5 text-xs text-[#6B7280] sm:text-sm">{t.newRequestSub}</p>
      </div>

      <div
        role="tablist"
        className="mb-6 flex flex-wrap gap-1 rounded-xl bg-[#F3F4F6] p-1 sm:flex-nowrap"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "need"}
          onClick={() => setActiveTab("need")}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition sm:gap-2 sm:text-sm ${
            activeTab === "need"
              ? "bg-white text-[#B91C1C] shadow-sm"
              : "text-[#6B7280] hover:text-[#111827]"
          }`}
        >
          <HandHeart className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabNeed}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "complaint"}
          onClick={() => setActiveTab("complaint")}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition sm:gap-2 sm:text-sm ${
            activeTab === "complaint"
              ? "bg-white text-[#B91C1C] shadow-sm"
              : "text-[#6B7280] hover:text-[#111827]"
          }`}
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabComplaint}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "voice"}
          onClick={() => setActiveTab("voice")}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition sm:gap-2 sm:text-sm ${
            activeTab === "voice"
              ? "bg-white text-[#B91C1C] shadow-sm"
              : "text-[#6B7280] hover:text-[#111827]"
          }`}
        >
          <Mic className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabVoice}</span>
        </button>
      </div>

      {activeTab === "need" && <Needs />}
      {activeTab === "complaint" && <Complaint />}
      {activeTab === "voice" && <VoiceComplaint />}
    </section>
  );
}
