// ─── OpenAI Whisper Client ────────────────────────────────────────────────────
// Routes audio through the local Cloudflare Worker proxy to avoid CORS errors.
// The proxy at /api/whisper forwards requests to OpenAI server-side.

const PROXY_URL = "/api/whisper"; // Same-origin — no CORS issues

/**
 * Returns a browser-supported audio MIME type and its file extension.
 */
export function getSupportedAudioFormat(): { mimeType: string; ext: string } {
  const formats = [
    { mimeType: "audio/webm;codecs=opus", ext: "webm" },
    { mimeType: "audio/webm", ext: "webm" },
    { mimeType: "audio/ogg;codecs=opus", ext: "ogg" },
    { mimeType: "audio/ogg", ext: "ogg" },
    { mimeType: "audio/mp4", ext: "mp4" },
  ];
  for (const f of formats) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(f.mimeType)) {
      return f;
    }
  }
  return { mimeType: "audio/webm", ext: "webm" };
}

/**
 * Transcribes an audio Blob using the Whisper proxy.
 * The API key is sent via X-OpenAI-Key header so the worker can forward it.
 */
export async function transcribeAudio(
  audioBlob: Blob,
  apiKey: string,
  language = "en"
): Promise<string> {
  if (!apiKey) {
    throw new Error("OpenAI API key is required. Add VITE_OPENAI_API_KEY to your .env file.");
  }

  const ext = audioBlob.type.includes("ogg")
    ? "ogg"
    : audioBlob.type.includes("mp4")
    ? "mp4"
    : audioBlob.type.includes("wav")
    ? "wav"
    : "webm";

  const formData = new FormData();
  formData.append("file", audioBlob, `recording.${ext}`);
  formData.append("model", "whisper-1");
  formData.append("language", language);
  formData.append("response_format", "json");

  // Try the local proxy first (avoids CORS)
  let response: Response;
  try {
    response = await fetch(PROXY_URL, {
      method: "POST",
      headers: {
        // Pass key to the worker proxy; the worker uses it to call OpenAI
        "X-OpenAI-Key": apiKey,
      },
      body: formData,
    });
  } catch {
    // Fallback: call OpenAI directly (works in Electron, Capacitor, native apps)
    response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formData,
    });
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(
      err?.error?.message || `Whisper error: ${response.status}`
    );
  }

  const data = (await response.json()) as { text?: string };
  return data.text?.trim() || "";
}
