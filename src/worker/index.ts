import { Hono } from "hono";

interface DBRecord {
  id: number;
  [key: string]: unknown;
}

interface DBStatement {
  bind(...values: unknown[]): DBStatement;
  first<T = DBRecord>(): Promise<T | null>;
  run(): Promise<{ meta: { last_row_id?: number } }>;
}

interface DBLike {
  prepare(query: string): DBStatement;
}

const app = new Hono<{ 
  Bindings: { 
    DB: DBLike; 
    OPENAI_API_KEY?: string;
    EMAILJS_SERVICE_ID?: string;
    EMAILJS_TEMPLATE_ID?: string;
    EMAILJS_PUBLIC_KEY?: string;
    EMAILJS_PRIVATE_KEY?: string;
  } 
}>();

// ─── CORS Helper ──────────────────────────────────────────────────────────────

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-OpenAI-Key",
  };
}

app.options("*", (c) => {
  return c.body(null, 204, corsHeaders());
});

// ─── Whisper Proxy ────────────────────────────────────────────────────────────
// Fixes CORS: browser uploads audio here → worker forwards to OpenAI securely.
// OpenAI API key stays server-side, never exposed in the browser.

app.post("/api/whisper", async (c) => {
  try {
    const apiKey =
      c.env.OPENAI_API_KEY ||
      c.req.header("X-OpenAI-Key") ||
      "";

    if (!apiKey) {
      return c.json({ error: "OpenAI API key not configured on server" }, 400);
    }

    // Forward the raw multipart body directly to OpenAI
    const body = await c.req.arrayBuffer();
    const contentType = c.req.header("Content-Type") || "multipart/form-data";

    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": contentType,
      },
      body,
    });

    const data = (await response.json()) as {
      text?: string;
      error?: { message: string };
    };

    if (!response.ok) {
      return c.json(
        { error: data?.error?.message || `OpenAI error: ${response.status}` },
        response.status as 400 | 401 | 429 | 500
      );
    }

    return c.json({ text: data.text || "" }, 200, corsHeaders());
  } catch (err: unknown) {
    return c.json(
      { error: err instanceof Error ? err.message : "Whisper proxy error" },
      500
    );
  }
});

app.get("/api/whisper-health", (c) => {
  return c.json(
    { ok: true, keyConfigured: !!c.env.OPENAI_API_KEY },
    200,
    corsHeaders()
  );
});

// ─── Profile API ──────────────────────────────────────────────────────────────

app.get("/api/profile", async (c) => {
  const db = c.env.DB;
  const profile = await db
    .prepare("SELECT * FROM user_profiles ORDER BY id DESC LIMIT 1")
    .first();
  return c.json({ profile: profile || null });
});

app.post("/api/profile", async (c) => {
  const db = c.env.DB;
  const data = await c.req.json() as Record<string, unknown>;

  const existing = await db
    .prepare("SELECT id FROM user_profiles ORDER BY id DESC LIMIT 1")
    .first();

  if (existing) {
    await db
      .prepare(
        `UPDATE user_profiles 
         SET name = ?, email = ?, interests = ?, skills = ?,
             education_level = ?, education_field = ?, education_institution = ?,
             years_experience = ?, goal_short_term = ?, goal_long_term = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      )
      .bind(
        data.name, data.email, data.interests, data.skills,
        data.education_level, data.education_field, data.education_institution,
        data.years_experience, data.goal_short_term, data.goal_long_term,
        existing.id
      )
      .run();
    return c.json({ success: true, id: existing.id });
  } else {
    const result = await db
      .prepare(
        `INSERT INTO user_profiles (
           name, email, interests, skills,
           education_level, education_field, education_institution,
           years_experience, goal_short_term, goal_long_term
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        data.name, data.email, data.interests, data.skills,
        data.education_level, data.education_field, data.education_institution,
        data.years_experience, data.goal_short_term, data.goal_long_term
      )
      .run();
    return c.json({ success: true, id: result.meta.last_row_id });
  }
});

// ─── Auth API ───────────────────────────────────────────────────────────────

async function ensureUsersTable(db: DBLike) {
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE,
        password TEXT,
        is_verified BOOLEAN DEFAULT 0,
        otp TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();
  } catch (err) {
    console.error("Failed to ensure users table:", err);
  }
}

app.post("/api/auth/signup", async (c) => {
  const db = c.env.DB;
  await ensureUsersTable(db);
  const { name, email, password } = await c.req.json() as Record<string, string>;

  // Check if exists
  const existing = await db
    .prepare("SELECT id FROM users WHERE email = ?")
    .bind(email.toLowerCase())
    .first();

  if (existing) {
    return c.json({ error: "An account with this email already exists." }, 400, corsHeaders());
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const userId = `user_${Date.now()}`;

  await db
    .prepare("INSERT INTO users (id, name, email, password, otp, is_verified) VALUES (?, ?, ?, ?, ?, 0)")
    .bind(userId, name, email.toLowerCase(), password, otp)
    .run();

  // Send real email via EmailJS REST API if configured
  const { 
    EMAILJS_SERVICE_ID, 
    EMAILJS_TEMPLATE_ID, 
    EMAILJS_PUBLIC_KEY, 
    EMAILJS_PRIVATE_KEY 
  } = c.env;

  if (EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY && EMAILJS_PRIVATE_KEY) {
    try {
      await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          accessToken: EMAILJS_PRIVATE_KEY,
          template_params: {
            to_email: email,
            to_name: name,
            otp_code: otp,
            project_name: "Mentora AI"
          }
        })
      });
      console.log(`[AUTH] Real email sent to ${email}`);
    } catch (err) {
      console.error("[AUTH] EmailJS failed:", err);
    }
  } else {
    console.log(`[AUTH] OTP for ${email}: ${otp} (EmailJS not configured)`);
  }

  return c.json({ success: true, email }, 200, corsHeaders());
});

app.post("/api/auth/verify", async (c) => {
  const db = c.env.DB;
  await ensureUsersTable(db);
  const { email, code } = await c.req.json() as Record<string, string>;

  const user = await db
    .prepare("SELECT * FROM users WHERE email = ?")
    .bind(email.toLowerCase())
    .first();

  if (!user) return c.json({ error: "User not found." }, 404, corsHeaders());
  if (user.otp !== code) return c.json({ error: "Invalid verification code." }, 400, corsHeaders());

  await db
    .prepare("UPDATE users SET is_verified = 1, otp = NULL WHERE email = ?")
    .bind(email.toLowerCase())
    .run();

  return c.json({ 
    success: true, 
    user: { id: user.id, name: user.name, email: user.email, isVerified: true } 
  }, 200, corsHeaders());
});

app.post("/api/auth/login", async (c) => {
  const db = c.env.DB;
  await ensureUsersTable(db);
  const { email, password } = await c.req.json() as Record<string, string>;

  const user = await db
    .prepare("SELECT * FROM users WHERE email = ?")
    .bind(email.toLowerCase())
    .first();

  if (!user) return c.json({ error: "No account with this email found." }, 404, corsHeaders());
  if (user.password !== password) return c.json({ error: "Incorrect password." }, 401, corsHeaders());
  if (!user.is_verified) return c.json({ error: "Please verify your email first.", unverified: true }, 403, corsHeaders());

  return c.json({ 
    success: true, 
    user: { id: user.id, name: user.name, email: user.email, isVerified: true } 
  }, 200, corsHeaders());
});

export default app;
