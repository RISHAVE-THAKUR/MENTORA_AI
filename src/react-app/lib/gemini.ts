// ─── Gemini AI Client ─────────────────────────────────────────────────────────
// Gemini 2.5 Flash via REST with 2.0 Flash fallback — streaming + structured JSON modes

export interface GeminiMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

const API_BASE = "https://api.groq.com/openai/v1/chat/completions";

// Primary model: llama-3.3-70b-versatile
// Fallback model: llama3-8b-8192
const PRIMARY_MODEL = "llama-3.3-70b-versatile";
const FALLBACK_MODEL = "llama3-8b-8192";

// ─── Key Management ───────────────────────────────────────────────────────────

export const getGeminiKey = (): string => {
  if (typeof import.meta === "undefined") return "";
  return (import.meta.env?.VITE_GROQ_API_KEY || import.meta.env?.VITE_GEMINI_API_KEY) ?? "";
};

export const getOpenAIKey = (): string =>
  (typeof import.meta !== "undefined" ? (import.meta.env?.VITE_OPENAI_API_KEY ?? "") : "") || "";

export const getRapidAPIKey = (): string =>
  (typeof import.meta !== "undefined" ? (import.meta.env?.VITE_RAPIDAPI_KEY ?? "") : "") || "";

// ─── JSON Extraction ──────────────────────────────────────────────────────────

/**
 * Extracts and parses JSON from Gemini responses.
 * Handles cases where Gemini wraps JSON in ```json ... ``` blocks.
 */
export function extractJSON<T>(text: string): T | null {
  if (!text) return null;

  // 1. Try markdown JSON block first
  const mdMatch = text.match(/```(?:json)?\s*([\s\S]+?)\s*```/);
  if (mdMatch) {
    try { return JSON.parse(mdMatch[1]) as T; } catch { /* continue */ }
  }

  // 2. Try raw JSON object
  const objMatch = text.match(/\{[\s\S]+\}/);
  if (objMatch) {
    try { return JSON.parse(objMatch[0]) as T; } catch { /* continue */ }
  }

  // 3. Try raw JSON array
  const arrMatch = text.match(/\[[\s\S]+\]/);
  if (arrMatch) {
    try { return JSON.parse(arrMatch[0]) as T; } catch { /* continue */ }
  }

  // 4. Repair truncated JSON — Gemini sometimes cuts off mid-response
  const firstBrace = text.indexOf("{");
  if (firstBrace !== -1) {
    let candidate = text.slice(firstBrace);
    candidate = candidate.replace(/,\s*$/, ""); // trailing comma
    let braces = 0; let brackets = 0;
    let inString = false; let escape = false;
    for (const ch of candidate) {
      if (escape) { escape = false; continue; }
      if (ch === "\\" && inString) { escape = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === "{") braces++;
      else if (ch === "}") braces--;
      else if (ch === "[") brackets++;
      else if (ch === "]") brackets--;
    }
    if (inString) candidate += '"';
    candidate += "]".repeat(Math.max(0, brackets));
    candidate += "}".repeat(Math.max(0, braces));
    try { return JSON.parse(candidate) as T; } catch { /* continue */ }
  }

  return null;
}

// ─── System Prompt Builder ────────────────────────────────────────────────────

export function buildSystemPrompt(profile: {
  name?: string;
  skills?: string[];
  interests?: string[];
  educationLevel?: string;
  educationField?: string;
  yearsExperience?: string;
  goalShortTerm?: string;
  goalLongTerm?: string;
  bio?: string;
} | null): string {
  const name = profile?.name || "the user";
  const skills = profile?.skills?.length ? profile.skills.join(", ") : "not yet specified";
  const interests = profile?.interests?.length ? profile.interests.join(", ") : "not yet specified";
  const edu = [profile?.educationLevel, profile?.educationField].filter(Boolean).join(" in ") || "not specified";
  const exp = profile?.yearsExperience ? `${profile.yearsExperience} years` : "not specified";

  return `You are Mentora AI — an expert, empathetic, personalized AI Career Copilot with deep expertise in career development, technical interviews, resume writing, skill-building, and professional growth.

## User Profile
- **Name**: ${name}
- **Skills**: ${skills}
- **Interests**: ${interests}
- **Education**: ${edu}
- **Experience**: ${exp}
- **Short-Term Goal**: ${profile?.goalShortTerm || "not specified"}
- **Long-Term Goal**: ${profile?.goalLongTerm || "not specified"}
${profile?.bio ? `- **About**: ${profile.bio}` : ""}

## Rules
1. Always personalize using name, skills, and goals.
2. Give actionable, specific advice — name exact tools, resources, timeframes.
3. Use structured formatting: headers (##), bullets (- ), bold (**text**), numbered lists, tables.
4. Be direct and confident — you are an expert mentor.
5. End every substantive answer with a **## 🚀 Next Step** section.`;
}

// ─── Error Parsing ────────────────────────────────────────────────────────────

function parseApiError(status: number, errText: string): Error {
  let message = errText;
  try {
    const parsed = JSON.parse(errText);
    message = parsed?.error?.message || errText;
  } catch { /* not JSON */ }

  if (status === 429) {
    return new Error(`Rate limit reached (429). The API quota is temporarily exhausted. Please wait 60 seconds and try again.`);
  }
  if (status === 503) {
    return new Error(`API is temporarily overloaded (503). The system retried automatically — please wait a moment and try again.`);
  }
  if (status === 400) {
    return new Error(`Invalid request (400): ${message.slice(0, 200)}`);
  }
  if (status === 401 || status === 403) {
    return new Error(`API key error (${status}): Please verify your Groq API key is valid.`);
  }
  return new Error(`API error (${status}): ${message.slice(0, 200)}`);
}

// ─── Network Layer ────────────────────────────────────────────────────────────

async function fetchWithRetry(
  requestFactory: (model: string) => RequestInit,
  maxRetries = 3
): Promise<Response> {
  let attempt = 0;
  let useFallback = false;

  while (true) {
    const model = useFallback ? FALLBACK_MODEL : PRIMARY_MODEL;
    const options = requestFactory(model);

    try {
      const response = await fetch(API_BASE, options);

      if (response.status === 429 || response.status === 503) {
        attempt++;

        if (attempt > maxRetries && !useFallback) {
          useFallback = true;
          attempt = 0;
          console.warn(`API ${response.status} on ${PRIMARY_MODEL} — switching to ${FALLBACK_MODEL}…`);
          continue;
        }

        if (attempt > maxRetries) {
          return response;
        }

        const baseDelay = response.status === 503 ? 3000 : 2000;
        const delay = Math.min(Math.pow(2, attempt) * baseDelay + Math.random() * 1000, 30000);
        console.warn(`API ${response.status} on ${model} — retry ${attempt}/${maxRetries} in ${Math.round(delay / 1000)}s…`);
        await new Promise(res => setTimeout(res, delay));
        continue;
      }

      return response;
    } catch (e: unknown) {
      if (e instanceof DOMException && e.name === "AbortError") throw e;
      attempt++;

      if (attempt > maxRetries && !useFallback) {
        useFallback = true;
        attempt = 0;
        console.warn(`Network error on ${PRIMARY_MODEL} — switching to ${FALLBACK_MODEL}…`);
        continue;
      }

      if (attempt > maxRetries) throw e;

      const delay = Math.min(Math.pow(2, attempt) * 1000 + Math.random() * 500, 15000);
      console.warn(`Network error — retry ${attempt}/${maxRetries} in ${Math.round(delay / 1000)}s…`);
      await new Promise(res => setTimeout(res, delay));
    }
  }
}

// ─── Message Mapper ───────────────────────────────────────────────────────────

function mapMessages(messages: GeminiMessage[], systemPrompt?: string) {
  const mapped: Array<{ role: string; content: string }> = [];
  
  if (systemPrompt) {
    mapped.push({ role: "system", content: systemPrompt });
  }

  for (const msg of messages) {
    const text = msg.parts.map(p => p.text).join("\n");
    mapped.push({
      role: msg.role === "model" ? "assistant" : "user",
      content: text
    });
  }
  return mapped;
}

// ─── Streaming Response ───────────────────────────────────────────────────────

export async function streamGeminiResponse(
  messages: GeminiMessage[],
  systemPrompt: string,
  apiKey: string,
  onToken: (token: string, accumulated: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const mappedMessages = mapMessages(messages, systemPrompt);

  const response = await fetchWithRetry((model) => ({
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: mappedMessages,
      temperature: 0.8,
      top_p: 0.95,
      max_tokens: 1200,
      stream: true,
    }),
    signal,
  }));

  if (!response.ok) {
    const errText = await response.text().catch(() => "Unknown error");
    throw parseApiError(response.status, errText);
  }

  if (!response.body) throw new Error("No response body");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = "";
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data: ")) continue;
      const jsonStr = trimmed.slice(6).trim();
      if (!jsonStr || jsonStr === "[DONE]") continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const token = parsed?.choices?.[0]?.delta?.content ?? "";
        if (token) { accumulated += token; onToken(token, accumulated); }
      } catch { /* partial JSON — skip */ }
    }
  }

  return accumulated;
}

// ─── Non-streaming (structured JSON) ─────────────────────────────────────────

export async function generateGeminiResponse(
  messages: GeminiMessage[],
  systemPrompt: string,
  apiKey: string,
  maxTokens = 1500
): Promise<string> {
  const mappedMessages = mapMessages(messages, systemPrompt);

  const res = await fetchWithRetry((model) => ({
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: mappedMessages,
      temperature: 0.2,
      top_p: 0.9,
      max_tokens: maxTokens,
    }),
  }));

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw parseApiError(res.status, errText);
  }

  const data = await res.json() as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };

  if (data?.error) {
    throw new Error(`API error: ${data.error.message || "Unknown error"}`);
  }

  return data?.choices?.[0]?.message?.content ?? "";
}
export async function transcribeAudio(audioBlob: Blob, apiKey: string): Promise<string> {
  const formData = new FormData();
  formData.append("file", audioBlob, "audio.webm");
  formData.append("model", "whisper-large-v3-turbo");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw parseApiError(res.status, errText);
  }

  const data = await res.json() as { text: string };
  return data.text || "";
}

// ─── Text to Speech ────────────────────────────────────────────────────────────

export async function generateSpeech(text: string, apiKey: string): Promise<Blob> {
  if (!apiKey) throw new Error("OpenAI API key required for TTS");
  
  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "tts-1",
      voice: "alloy",
      input: text,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "Unknown TTS error");
    throw new Error(`TTS failed: ${errText}`);
  }

  return await response.blob();
}

