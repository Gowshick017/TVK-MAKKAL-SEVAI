"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageContext";
import { loginUser } from "@/lib/api";

export default function StaffLoginPage() {
  const { lang, setLang, t } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await loginUser(email.trim(), password);
      if (res.user.role !== "staff" && res.user.role !== "admin") {
        setErrorMsg(
          lang === "ta"
            ? "பணியாளர் அல்லது நிர்வாகி கணக்கு மட்டுமே அனுமதிக்கப்படும்."
            : "Only invited staff or admin accounts can access this portal."
        );
        return;
      }
      window.localStorage.setItem("tvk_token", res.access_token);
      window.localStorage.setItem("tvk_user", JSON.stringify(res.user));
      router.push(res.user.role === "admin" ? "/admin" : "/staff");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex max-w-sm flex-col items-center gap-5 px-4 py-12">
      <div className="text-center">
        <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
          {lang === "ta" ? "பணியாளர் அணுகல் மட்டும்" : "STAFF ACCESS ONLY"}
        </span>
        <h1 className="mt-2 text-2xl font-bold text-[#111827]">{t.brandTitle}</h1>
        <p className="text-xs text-[#6B7280]">{t.brandSub}</p>
      </div>

      <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {errorMsg && (
          <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#991B1B]">
            {errorMsg}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "மின்னஞ்சல்" : "Email"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={lang === "ta" ? "பணியாளர் மின்னஞ்சல்" : "staff@example.com"}
              className="h-11 w-full rounded-lg border border-[#D1D5DB] px-3 text-base text-[#111827] focus:border-[#B91C1C] focus:outline-none sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "கடவுச்சொல்" : "Password"}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#D1D5DB] px-3 pr-11 text-base text-[#111827] focus:border-[#B91C1C] focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex min-w-[44px] items-center justify-center px-3 text-slate-500 hover:text-[#111827]"
              >
                {showPassword ? (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#B91C1C] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#991B1B] disabled:opacity-60"
          >
            {loading ? "..." : lang === "ta" ? "உள்நுழைக" : "Sign In"}
          </button>
        </form>
      </section>

      <div className="flex flex-col items-center gap-2 text-center">
        <button
          type="button"
          onClick={() => setLang(lang === "ta" ? "en" : "ta")}
          className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#111827] hover:bg-slate-50"
        >
          {lang === "ta" ? "Switch to English" : "தமிழ்"}
        </button>
        <p className="text-xs text-[#6B7280]">
          {lang === "ta"
            ? "அழைக்கப்பட்ட தொகுதி பணியாளர்களுக்கு மட்டுமே அணுகல்."
            : "Access is by invitation only for authorized constituency staff."}
        </p>
      </div>
    </main>
  );
}
