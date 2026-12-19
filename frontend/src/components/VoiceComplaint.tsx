"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { TicketSuccessBanner } from "@/components/TicketSuccessBanner";
import { getSupportedAudioFormat } from "@/lib/audio";
import {
  fetchCategories,
  fetchWards,
  processVoiceAudio,
  submitTicketForm,
  type TicketCreateResponse,
  type WardItem,
} from "@/lib/api";

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceComplaint() {
  const { lang, t } = useLanguage();
  const [wards, setWards] = useState<WardItem[]>([]);
  const [speechLang, setSpeechLang] = useState<"ta" | "en">(lang === "ta" ? "ta" : "en");
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [storedAudioFilename, setStoredAudioFilename] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const [fallbackCategoryId, setFallbackCategoryId] = useState<number | null>(null);
  const [citizenName, setCitizenName] = useState("");
  const [citizenMobile, setCitizenMobile] = useState("");
  const [citizenAddress, setCitizenAddress] = useState("");
  const [wardId, setWardId] = useState<number | "">("");
  const [streetName, setStreetName] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<TicketCreateResponse | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    fetchCategories("complaint")
      .then((cats) => {
        const other = cats.find((c) => c.slug === "complaint_other") ?? cats[0];
        if (other) setFallbackCategoryId(other.id);
      })
      .catch(() => {});

    fetchWards().then(setWards).catch(() => setWards([]));
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setMicError(null);
    setStatusNote(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setMicError(t.micUnsupported);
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
      rec.onstop = async () => {
        const resolvedMime = rec.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        const file = new File([blob], `voice-${Date.now()}.${extension}`, {
          type: blob.type,
        });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(blob));
        setAudioFile(file);
        stream.getTracks().forEach((tr) => tr.stop());

        try {
          const res = await processVoiceAudio(file, speechLang);
          setStoredAudioFilename(res.stored_audio_filename);
          if (res.transcript && !transcript.trim()) {
            setTranscript(res.transcript);
          }
        } catch {
          // Browser speech recognition or manual entry remains available
        }
      };

      rec.start();
      recorderRef.current = rec;
      setSeconds(0);
      setIsRecording(true);

      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRec) {
        const sr = new SpeechRec();
        sr.lang = speechLang === "ta" ? "ta-IN" : "en-IN";
        sr.continuous = true;
        sr.interimResults = true;
        sr.onresult = (event) => {
          let combined = "";
          for (let i = 0; i < event.results.length; i += 1) {
            combined += event.results[i][0].transcript + " ";
          }
          setTranscript(combined.trim());
        };
        sr.onerror = () => {
          setStatusNote(t.speechUnsupported);
        };
        try {
          sr.start();
          recognitionRef.current = sr;
        } catch {
          setStatusNote(t.speechUnsupported);
        }
      } else {
        setStatusNote(t.speechUnsupported);
      }
    } catch {
      setMicError(t.micDenied);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    recognitionRef.current?.stop();
    setIsRecording(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCreatedTicket(null);

    if (!transcript.trim() || !fallbackCategoryId) {
      return;
    }

    const fd = new FormData();
    fd.append("request_type", "voice");
    if (citizenName.trim()) fd.append("citizen_name", citizenName.trim());
    if (citizenMobile.trim()) fd.append("citizen_mobile", citizenMobile.trim());
    if (citizenAddress.trim()) fd.append("citizen_address", citizenAddress.trim());
    fd.append("category_id", String(fallbackCategoryId));
    fd.append("title", lang === "ta" ? "குரல் புகார் பதிவு" : "Voice Complaint");
    fd.append("description", transcript.trim());
    fd.append("voice_transcript", transcript.trim());
    fd.append("language", speechLang);
    if (wardId) fd.append("ward_id", String(wardId));
    if (streetName.trim()) fd.append("manual_street_name", streetName.trim());
    if (storedAudioFilename) {
      fd.append("pre_stored_audio_filename", storedAudioFilename);
    } else if (audioFile) {
      fd.append("files", audioFile);
    }

    setSubmitting(true);
    try {
      const created = await submitTicketForm(fd);
      setCreatedTicket(created);
      setTranscript("");
      setAudioFile(null);
      setStoredAudioFilename(null);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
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

      <p className="text-center text-sm text-[#6B7280]">
        {lang === "ta"
          ? "உங்கள் புகாரைத் தமிழ் அல்லது ஆங்கிலத்தில் பேசுங்கள். தொடங்க மைக்கைத் தட்டவும்."
          : "Speak your complaint in Tamil or English. Tap the mic to start."}
      </p>

      <div className="flex justify-center gap-2">
        <button
          type="button"
          disabled={isRecording}
          onClick={() => setSpeechLang("ta")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            speechLang === "ta"
              ? "bg-[#B91C1C] text-white"
              : "border border-[#D1D5DB] bg-white text-[#111827] hover:bg-slate-50"
          }`}
        >
          தமிழ்
        </button>
        <button
          type="button"
          disabled={isRecording}
          onClick={() => setSpeechLang("en")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            speechLang === "en"
              ? "bg-[#B91C1C] text-white"
              : "border border-[#D1D5DB] bg-white text-[#111827] hover:bg-slate-50"
          }`}
        >
          English
        </button>
      </div>

      <div className="flex flex-col items-center py-2">
        <button
          type="button"
          aria-label={isRecording ? "Stop Recording" : "Start Recording"}
          onClick={isRecording ? stopRecording : startRecording}
          className={`flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition active:scale-95 ${
            isRecording ? "animate-pulse bg-[#991B1B]" : "bg-[#B91C1C] hover:bg-[#991B1B]"
          }`}
        >
          {isRecording ? <Square className="h-7 w-7 fill-current" /> : <Mic className="h-9 w-9" />}
        </button>
        <p className="mt-2.5 text-xs font-semibold text-[#111827]">
          {isRecording
            ? `${lang === "ta" ? "பதிவு செய்யப்படுகிறது" : "Recording"} (${seconds}s)`
            : lang === "ta"
            ? "பேசத் தட்டவும்"
            : "Tap to speak"}
        </p>
      </div>

      {micError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#991B1B]">
          {micError}
        </p>
      )}
      {statusNote && <p className="text-center text-xs text-amber-800">{statusNote}</p>}
      {audioUrl && <audio controls src={audioUrl} className="w-full" />}

      <div>
        <textarea
          rows={4}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={
            lang === "ta"
              ? "உங்கள் வார்த்தைகள் இங்கே தோன்றும்…"
              : "Your words will appear here…"
          }
          className="w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] px-3.5 py-3 text-base text-[#111827] placeholder:text-[#6B7280] focus:border-[#B91C1C] focus:bg-white focus:outline-none sm:text-sm"
        />
      </div>

      <div className="space-y-4 border-t border-slate-200 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
          {lang === "ta"
            ? "விருப்பம் — தொடர் நடவடிக்கைக்கு உதவும்"
            : "OPTIONAL — HELPS US FOLLOW UP"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {t.fullName}
            </label>
            <input
              type="text"
              value={citizenName}
              onChange={(e) => setCitizenName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {t.mobile}
            </label>
            <input
              type="tel"
              value={citizenMobile}
              onChange={(e) => setCitizenMobile(e.target.value)}
              placeholder="98XXXXXXXX"
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            {lang === "ta" ? "முகவரி" : "Address"}
          </label>
          <input
            type="text"
            value={citizenAddress}
            onChange={(e) => setCitizenAddress(e.target.value)}
            placeholder={lang === "ta" ? "முகவரி உள்ளிடவும்" : "Enter address"}
            className={inputClass}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "வார்டு" : "Ward"}
            </label>
            <select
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
              {lang === "ta" ? "தெரு" : "Street"}
            </label>
            <input
              type="text"
              value={streetName}
              onChange={(e) => setStreetName(e.target.value)}
              placeholder={lang === "ta" ? "தெரு பெயர் உள்ளிடவும்" : "Enter street name"}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting || !transcript.trim()}
        className="w-full rounded-xl bg-[#B91C1C] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting
          ? t.submitting
          : lang === "ta"
          ? "குரல் புகாரைச் சமர்ப்பி"
          : "Submit Voice Complaint"}
      </button>
    </form>
  );
}
