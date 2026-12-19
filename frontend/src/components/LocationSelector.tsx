"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageContext";
import {
  fetchLocalBodies,
  fetchStreets,
  fetchVillages,
  fetchWards,
  type LocalBodyItem,
  type StreetItem,
  type VillageItem,
  type WardItem,
} from "@/lib/api";

export interface LocationValue {
  localBodyId: number | null;
  wardId: number | null;
  villageId: number | null;
  streetId: number | null;
  manualStreetName: string;
  latitude: number | null;
  longitude: number | null;
  gpsAccuracyM: number | null;
  manualLocationFallback: boolean;
}

interface LocationSelectorProps {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  required?: boolean;
  showGps?: boolean;
}

export function LocationSelector({
  value,
  onChange,
  required = true,
  showGps = true,
}: LocationSelectorProps) {
  const { lang, t } = useLanguage();
  const [localBodies, setLocalBodies] = useState<LocalBodyItem[]>([]);
  const [wards, setWards] = useState<WardItem[]>([]);
  const [villages, setVillages] = useState<VillageItem[]>([]);
  const [streets, setStreets] = useState<StreetItem[]>([]);
  const [totalWardStreets, setTotalWardStreets] = useState<number>(0);
  const [streetQuery, setStreetQuery] = useState("");
  const [manualMode, setManualMode] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  useEffect(() => {
    fetchLocalBodies()
      .then((bodies) => {
        setLocalBodies(bodies);
        if (bodies.length > 0 && !value.localBodyId) {
          onChange({ ...value, localBodyId: bodies[0].id });
        }
      })
      .catch(() => setLocalBodies([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!value.localBodyId) {
      setWards([]);
      setVillages([]);
      return;
    }
    fetchWards(value.localBodyId).then(setWards).catch(() => setWards([]));
    fetchVillages(value.localBodyId).then(setVillages).catch(() => setVillages([]));
  }, [value.localBodyId]);

  useEffect(() => {
    if (!value.wardId && !value.villageId) {
      setTotalWardStreets(0);
      setStreets([]);
      return;
    }
    fetchStreets({
      wardId: value.wardId ?? undefined,
      villageId: value.villageId ?? undefined,
    })
      .then((all) => setTotalWardStreets(all.length))
      .catch(() => setTotalWardStreets(0));
  }, [value.wardId, value.villageId]);

  useEffect(() => {
    if (!value.wardId && !value.villageId) {
      setStreets([]);
      return;
    }
    fetchStreets({
      wardId: value.wardId ?? undefined,
      villageId: value.villageId ?? undefined,
      q: streetQuery || undefined,
    })
      .then(setStreets)
      .catch(() => setStreets([]));
  }, [value.wardId, value.villageId, streetQuery]);

  const handleCaptureGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus(t.gpsUnsupported);
      onChange({ ...value, manualLocationFallback: true });
      return;
    }
    setGpsStatus(lang === "ta" ? "இருப்பிடம் பெறப்படுகிறது..." : "Capturing location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          ...value,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          gpsAccuracyM: Math.round(pos.coords.accuracy),
          manualLocationFallback: false,
        });
        setGpsStatus(
          `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)} (±${Math.round(pos.coords.accuracy)}m)`
        );
      },
      () => {
        setGpsStatus(t.gpsDenied);
        onChange({ ...value, manualLocationFallback: true });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827] focus:border-[#B91C1C] focus:outline-none";

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-[#F3F4F6]/60 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {localBodies.length > 1 && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {t.localBody} {required ? "*" : ""}
            </label>
            <select
              value={value.localBodyId ?? ""}
              onChange={(e) => {
                const id = e.target.value ? Number(e.target.value) : null;
                onChange({
                  ...value,
                  localBodyId: id,
                  wardId: null,
                  villageId: null,
                  streetId: null,
                });
              }}
              className={inputClass}
            >
              <option value="">--</option>
              {localBodies.map((lb) => (
                <option key={lb.id} value={lb.id}>
                  {lang === "ta" ? lb.name_ta : lb.name_en}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            {lang === "ta" ? "திருச்செங்கோடு வார்டு" : "Tiruchengode Ward"}{" "}
            {required ? "*" : ""}
          </label>
          <select
            value={value.wardId ?? ""}
            onChange={(e) => {
              const id = e.target.value ? Number(e.target.value) : null;
              onChange({ ...value, wardId: id, villageId: null, streetId: null });
            }}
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

        {villages.length > 0 && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">
              {t.village}
            </label>
            <select
              value={value.villageId ?? ""}
              onChange={(e) => {
                const id = e.target.value ? Number(e.target.value) : null;
                onChange({ ...value, villageId: id, wardId: null, streetId: null });
              }}
              className={inputClass}
            >
              <option value="">--</option>
              {villages.map((v) => (
                <option key={v.id} value={v.id}>
                  {lang === "ta" ? v.name_ta : v.name_en}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "தெரு பெயர்" : "Searchable Street"} {required ? "*" : ""}
            </label>
            {(value.wardId || value.villageId) && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#6B7280]">
                {lang === "ta"
                  ? `${totalWardStreets} தெருக்கள்`
                  : `${totalWardStreets} streets in ward`}
              </span>
            )}
          </div>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
            <input
              type="checkbox"
              checked={manualMode}
              onChange={(e) => {
                setManualMode(e.target.checked);
                if (e.target.checked) {
                  onChange({ ...value, streetId: null });
                }
              }}
            />
            <span>
              {lang === "ta" ? "என் தெரு பட்டியலில் இல்லை" : "My street isn't listed"}
            </span>
          </label>
        </div>

        {!manualMode ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={streetQuery}
              onChange={(e) => setStreetQuery(e.target.value)}
              placeholder={lang === "ta" ? "தெருவைத் தேடவும்..." : "Search street..."}
              className={inputClass}
            />
            <select
              value={value.streetId ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  streetId: e.target.value ? Number(e.target.value) : null,
                })
              }
              className={inputClass}
            >
              <option value="">
                {streets.length === 0
                  ? lang === "ta"
                    ? "தெரு இல்லை — பட்டியலில் இல்லை என்பதைத் தேர்வு செய்க"
                    : "No streets — check 'My street isn't listed'"
                  : "--"}
              </option>
              {streets.map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === "ta" && s.name_ta ? s.name_ta : s.name_en}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <input
            type="text"
            value={value.manualStreetName}
            onChange={(e) =>
              onChange({ ...value, manualStreetName: e.target.value })
            }
            placeholder={
              lang === "ta" ? "தெரு பெயரை உள்ளிடவும்" : "Enter your street name"
            }
            className={inputClass}
          />
        )}
      </div>

      {showGps && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[#111827]">
              {lang === "ta" ? "உங்கள் இருப்பிடம்" : "Your Location"} {required ? "*" : ""}
            </label>
            <button
              type="button"
              onClick={handleCaptureGps}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FACC15] bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#991B1B] transition hover:bg-amber-100"
            >
              <span>📍</span>
              <span>{lang === "ta" ? "என் இருப்பிடத்தைப் பயன்படுத்து" : "Use My Location"}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#111827]">
              {gpsStatus ||
                (lang === "ta" ? "GPS இன்னும் பெறப்படவில்லை" : "GPS not captured yet")}
            </span>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#6B7280]">
              <input
                type="checkbox"
                checked={value.manualLocationFallback}
                onChange={(e) =>
                  onChange({ ...value, manualLocationFallback: e.target.checked })
                }
              />
              <span>
                {lang === "ta" ? "GPS இல்லை (கைமுறை ஆய்வு)" : "GPS unavailable (manual review)"}
              </span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
