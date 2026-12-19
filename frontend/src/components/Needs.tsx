"use client";

import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/components/LanguageContext";
import { TicketSuccessBanner } from "@/components/TicketSuccessBanner";
import {
  fetchCategories,
  fetchWards,
  submitTicketForm,
  type CategoryItem,
  type TicketCreateResponse,
  type WardItem,
} from "@/lib/api";

export function Needs() {
  const { lang, t } = useLanguage();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [wards, setWards] = useState<WardItem[]>([]);

  const [citizenName, setCitizenName] = useState("");
  const [citizenMobile, setCitizenMobile] = useState("");
  const [citizenAddress, setCitizenAddress] = useState("");
  const [wardId, setWardId] = useState<number | "">("");
  const [streetName, setStreetName] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsAccuracyM, setGpsAccuracyM] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState<number | "">("");
  const [needType, setNeedType] = useState("");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<TicketCreateResponse | null>(null);

  useEffect(() => {
    fetchCategories("need")
      .then((cats) => {
        setCategories(cats);
        if (cats.length > 0) {
          setCategoryId(cats[0].id);
          setNeedType(cats[0].sub_types?.[0]?.slug ?? "other");
        }
      })
      .catch(() => setCategories([]));

    fetchWards().then(setWards).catch(() => setWards([]));
  }, []);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  );

  const handleCategoryChange = (nextId: number) => {
    setCategoryId(nextId);
    const cat = categories.find((c) => c.id === nextId);
    setNeedType(cat?.sub_types?.[0]?.slug ?? "other");
  };

  const handleUseLiveLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus(t.gpsUnsupported);
      return;
    }
    setGpsStatus(lang === "ta" ? "இருப்பிடம் பெறப்படுகிறது..." : "Capturing live location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setGpsAccuracyM(Math.round(pos.coords.accuracy));
        setGpsStatus(
          `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)} (±${Math.round(pos.coords.accuracy)}m)`
        );
      },
      () => {
        setGpsStatus(t.gpsDenied);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCreatedTicket(null);

    if (!citizenName.trim() || !citizenMobile.trim() || !citizenAddress.trim()) {
      setErrorMsg(
        lang === "ta"
          ? "முழுப் பெயர், கைபேசி எண் மற்றும் முகவரி அவசியம்."
          : "Full Name, Mobile Number, and Address are required."
      );
      return;
    }
    if (!wardId || !streetName.trim()) {
      setErrorMsg(
        lang === "ta"
          ? "வார்டு மற்றும் தெரு பெயர் அவசியம்."
          : "Ward and Street are required."
      );
      return;
    }
    if (!categoryId || !needType || !description.trim()) {
      setErrorMsg(
        lang === "ta"
          ? "பிரிவு, தேவை வகை மற்றும் விவரம் அவசியம்."
          : "Category, Need Type, and Description are required."
      );
      return;
    }

    const needLabel =
      selectedCategory?.sub_types?.find((s) => s.slug === needType)?.name_en ?? needType;
    const catLabel = selectedCategory?.name_en ?? "Need";

    const fd = new FormData();
    fd.append("request_type", "need");
    fd.append("citizen_name", citizenName.trim());
    fd.append("citizen_mobile", citizenMobile.trim());
    fd.append("citizen_address", citizenAddress.trim());
    fd.append("category_id", String(categoryId));
    fd.append("sub_type", needType);
    fd.append("need_type", needLabel);
    fd.append("title", `${catLabel} - ${needLabel}`);
    fd.append("description", description.trim());
    fd.append("language", lang);
    fd.append("ward_id", String(wardId));
    fd.append("manual_street_name", streetName.trim());
    if (latitude !== null) fd.append("latitude", String(latitude));
    if (longitude !== null) fd.append("longitude", String(longitude));
    if (gpsAccuracyM !== null) fd.append("gps_accuracy_m", String(gpsAccuracyM));

    setSubmitting(true);
    try {
      const created = await submitTicketForm(fd);
      setCreatedTicket(created);
      setDescription("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "h-11 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-base text-[#111827] placeholder:text-[#6B7280] focus:border-[#B91C1C] focus:outline-none sm:text-sm";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {createdTicket && <TicketSuccessBanner ticket={createdTicket} />}
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-[#991B1B]">
          {errorMsg}
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
          {lang === "ta" ? "உங்கள் விவரங்கள்" : "YOUR DETAILS"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {t.fullName} *
            </label>
            <input
              type="text"
              required
              value={citizenName}
              onChange={(e) => setCitizenName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {t.mobile} *
            </label>
            <input
              type="tel"
              required
              value={citizenMobile}
              onChange={(e) => setCitizenMobile(e.target.value)}
              placeholder="98XXXXXXXX"
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            {lang === "ta" ? "முகவரி" : "Address"} *
          </label>
          <input
            type="text"
            required
            value={citizenAddress}
            onChange={(e) => setCitizenAddress(e.target.value)}
            placeholder={lang === "ta" ? "முகவரி உள்ளிடவும்" : "Enter address"}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
          {lang === "ta" ? "இருப்பிடம்" : "LOCATION"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "வார்டு" : "Ward"} *
            </label>
            <select
              required
              value={wardId}
              onChange={(e) => setWardId(e.target.value ? Number(e.target.value) : "")}
              className={inputClass}
            >
              <option value="">--</option>
              {wards.map((w) => (
                <option key={w.id} value={w.id}>
                  {lang === "ta"
                    ? w.name_ta || `வார்டு ${w.ward_number}`
                    : w.name_en || `Ward ${w.ward_number}`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "தெரு" : "Street"} *
            </label>
            <input
              type="text"
              required
              value={streetName}
              onChange={(e) => setStreetName(e.target.value)}
              placeholder={lang === "ta" ? "தெரு பெயர் உள்ளிடவும்" : "Enter street name"}
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleUseLiveLocation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FACC15] bg-amber-50 px-3.5 py-2 text-xs font-semibold text-[#991B1B] transition hover:bg-amber-100"
          >
            <span>📍</span>
            <span>{lang === "ta" ? "என் நேரடி இருப்பிடத்தைப் பயன்படுத்து" : "Use My Live Location"}</span>
          </button>
          {gpsStatus && <span className="text-xs text-[#6B7280]">{gpsStatus}</span>}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
          {lang === "ta" ? "தேவை விவரங்கள்" : "NEED DETAILS"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {t.category} *
            </label>
            <select
              value={categoryId}
              onChange={(e) => handleCategoryChange(Number(e.target.value))}
              className={inputClass}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === "ta" ? c.name_ta : c.name_en}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "தேவை வகை" : "Need Type"} *
            </label>
            <select
              value={needType}
              onChange={(e) => setNeedType(e.target.value)}
              className={inputClass}
            >
              {(selectedCategory?.sub_types ?? []).map((sub) => (
                <option key={sub.slug} value={sub.slug}>
                  {lang === "ta" ? sub.name_ta : sub.name_en}
                </option>
              ))}
              {!(selectedCategory?.sub_types ?? []).some((s) => s.slug === "other") && (
                <option value="other">{lang === "ta" ? "பிற" : "Other"}</option>
              )}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            {t.description} *
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-base text-[#111827] focus:border-[#B91C1C] focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] w-full rounded-xl bg-[#B91C1C] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#991B1B] disabled:opacity-60"
      >
        {submitting ? t.submitting : lang === "ta" ? "தேவையைச் சமர்ப்பி" : "Submit Need"}
      </button>
    </form>
  );
}
