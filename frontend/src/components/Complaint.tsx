"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { TicketSuccessBanner } from "@/components/TicketSuccessBanner";
import { getSupportedAudioFormat } from "@/lib/audio";
import {
  fetchCategories,
  fetchWards,
  submitTicketForm,
  type CategoryItem,
  type TicketCreateResponse,
  type WardItem,
} from "@/lib/api";

export function Complaint() {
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

  const [grievanceId, setGrievanceId] = useState<number | "">("");
  const [subCategory, setSubCategory] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  const [isRecording, setIsRecording] = useState(false);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [attachments, setAttachments] = useState<{ file: File; previewUrl: string | null }[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<TicketCreateResponse | null>(null);

  useEffect(() => {
    fetchCategories("complaint")
      .then((cats) => {
        setCategories(cats);
        if (cats.length > 0) setGrievanceId(cats[0].id);
      })
      .catch(() => setCategories([]));

    fetchWards().then(setWards).catch(() => setWards([]));
  }, []);

  useEffect(() => {
    return () => {
      if (voiceUrl) URL.revokeObjectURL(voiceUrl);
      attachments.forEach((a) => {
        if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
      });
    };
  }, [voiceUrl, attachments]);

  const selectedGrievance = useMemo(
    () => categories.find((c) => c.id === grievanceId) ?? null,
    [categories, grievanceId]
  );

  const handleGrievanceChange = (nextId: number) => {
    setGrievanceId(nextId);
    setSubCategory("");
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

  const startRecording = async () => {
    setVoiceError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceError(t.micUnsupported);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const { mimeType, extension } = getSupportedAudioFormat();
      const rec = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const resolvedMime = rec.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        const file = new File(
          [blob],
          `complaint-voice-${Date.now()}.${extension}`,
          { type: blob.type }
        );
        if (voiceUrl) URL.revokeObjectURL(voiceUrl);
        setVoiceUrl(URL.createObjectURL(blob));
        setVoiceFile(file);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      rec.start();
      recorderRef.current = rec;
      setIsRecording(true);
    } catch {
      setVoiceError(t.micDenied);
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    setIsRecording(false);
  };

  const deleteRecording = () => {
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    setVoiceUrl(null);
    setVoiceFile(null);
  };

  const handleFilesAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const added = Array.from(e.target.files).map((file) => ({
      file,
      previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = "";
  };

  const removeAttachment = (idx: number) => {
    setAttachments((prev) => {
      const item = prev[idx];
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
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
    if (!grievanceId || !subCategory || !subject.trim() || !description.trim()) {
      setErrorMsg(
        lang === "ta"
          ? "புகார் வகை, பிரிவு, தலைப்பு மற்றும் விவரம் அவசியம்."
          : "Grievance, Category, Subject, and Description are required."
      );
      return;
    }

    const fd = new FormData();
    fd.append("request_type", "complaint");
    fd.append("citizen_name", citizenName.trim());
    fd.append("citizen_mobile", citizenMobile.trim());
    fd.append("citizen_address", citizenAddress.trim());
    fd.append("category_id", String(grievanceId));
    fd.append("sub_type", subCategory);
    fd.append("title", subject.trim());
    fd.append("description", description.trim());
    fd.append("language", lang);
    fd.append("ward_id", String(wardId));
    fd.append("manual_street_name", streetName.trim());
    if (latitude !== null) fd.append("latitude", String(latitude));
    if (longitude !== null) fd.append("longitude", String(longitude));
    if (gpsAccuracyM !== null) fd.append("gps_accuracy_m", String(gpsAccuracyM));

    if (voiceFile) fd.append("files", voiceFile);
    attachments.forEach((a) => fd.append("files", a.file));

    setSubmitting(true);
    try {
      const created = await submitTicketForm(fd);
      setCreatedTicket(created);
      setSubject("");
      setDescription("");
      deleteRecording();
      attachments.forEach((a) => {
        if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
      });
      setAttachments([]);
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
          {lang === "ta" ? "புகார் விவரங்கள்" : "COMPLAINT DETAILS"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "புகார் வகை" : "Grievance"} *
            </label>
            <select
              value={grievanceId}
              onChange={(e) => handleGrievanceChange(Number(e.target.value))}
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
              {t.category} *
            </label>
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              className={inputClass}
            >
              <option value="">--</option>
              {(selectedGrievance?.sub_types ?? []).map((sub) => (
                <option key={sub.slug} value={sub.slug}>
                  {lang === "ta" ? sub.name_ta : sub.name_en}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            {t.subject} *
          </label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className={inputClass}
          />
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

      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
          {lang === "ta" ? "இணைப்புகள்" : "ATTACHMENTS"}
        </h3>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F3F4F6]/60 p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                className="rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B]"
              >
                🎙️ {lang === "ta" ? "ஒலிப்பதிவு தொடங்கு" : "Start Recording"}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="animate-pulse rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white"
              >
                ⏹️ {lang === "ta" ? "நிறுத்து" : "Stop Recording"}
              </button>
            )}
            {voiceUrl && !isRecording && (
              <button
                type="button"
                onClick={deleteRecording}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C]"
              >
                {lang === "ta" ? "நீக்கு" : "Delete"}
              </button>
            )}
          </div>
          {voiceError && <p className="text-xs text-[#991B1B]">{voiceError}</p>}
          {voiceUrl && <audio controls src={voiceUrl} className="w-full" />}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            {lang === "ta"
              ? "புகைப்படம், வீடியோ மற்றும் ஆடியோ இணைப்புகள் (விருப்பம்)"
              : "Photo, Video & Audio Attachments (Optional)"}
          </label>
          <input
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            onChange={handleFilesAdd}
            className="block w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] p-2 text-xs text-[#6B7280] file:mr-3 file:rounded-lg file:border-0 file:bg-[#B91C1C] file:px-3 file:py-1.5 file:font-semibold file:text-white"
          />
          {attachments.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {attachments.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  {item.previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-8 w-8 rounded object-cover"
                    />
                  )}
                  <span className="max-w-[140px] truncate text-[#111827]">
                    {item.file.name}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove file"
                    onClick={() => removeAttachment(idx)}
                    className="text-[#B91C1C] hover:text-[#991B1B]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-[#B91C1C] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#991B1B] disabled:opacity-60"
      >
        {submitting
          ? t.submitting
          : lang === "ta"
          ? "புகாரைச் சமர்ப்பி"
          : "Submit Complaint"}
      </button>
    </form>
  );
}
