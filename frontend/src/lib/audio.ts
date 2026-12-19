/**
 * Detect the best supported MediaRecorder audio MIME type for Android Chrome,
 * iOS Safari, Firefox, and Desktop Chromium/Edge.
 */
export function getSupportedAudioFormat(): {
  mimeType: string | undefined;
  extension: string;
} {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return { mimeType: undefined, extension: "webm" };
  }

  const candidates: Array<{ mimeType: string; extension: string }> = [
    { mimeType: "audio/webm;codecs=opus", extension: "webm" },
    { mimeType: "audio/webm", extension: "webm" },
    { mimeType: "audio/mp4", extension: "m4a" },
    { mimeType: "audio/ogg;codecs=opus", extension: "ogg" },
    { mimeType: "audio/aac", extension: "aac" },
  ];

  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
  }
  return { mimeType: undefined, extension: "webm" };
}
