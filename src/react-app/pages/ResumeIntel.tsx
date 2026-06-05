import { useState, useRef } from "react";
import MainLayout from "@/react-app/components/layout/MainLayout";
import { useAuth } from "@/react-app/lib/auth";
import { streamGeminiResponse, generateGeminiResponse, extractJSON, getGeminiKey } from "@/react-app/lib/gemini";
import { trackDocumentGenerationRealtime, trackResumeAnalysisRealtime } from "@/react-app/lib/realtime";
import {
  FileText, Sparkles, Loader2, CheckCircle2, XCircle, AlertTriangle,
  ArrowRight, ChevronRight, Zap, Target, Copy, Check,
  TrendingUp, UploadCloud,
} from "lucide-react";
import { extractTextFromFile } from "@/react-app/lib/file-parser";

// ─── Types ────────────────────────────────────────────────────────────────────

interface BulletRewrite {
  original: string;
  improved: string;
  why: string;
}

interface SectionFeedback {
  section: string;
  score: number;
  feedback: string;
  fix: string;
}

interface ResumeAnalysis {
  atsScore: number;
  matchReasoning: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  bulletRewrites: BulletRewrite[];
  sectionFeedback: SectionFeedback[];
  topPriorities: string[];
  verdict: string;
}

// ─── Gemini Prompt ────────────────────────────────────────────────────────────

function buildResumePrompt(resume: string, jd: string): string {
  return `You are an expert ATS resume analyst. Analyze the resume vs job description. Be concise.

RESUME (first 3000 chars):
${resume.slice(0, 3000)}

JOB DESCRIPTION (first 1500 chars):
${jd.slice(0, 1500)}

Return ONLY valid JSON — no markdown, no explanation, no extra text. Keep arrays to max 6 items each:
{
  "atsScore": <integer 0-100>,
  "matchReasoning": "<1-2 sentences>",
  "matchedKeywords": ["kw1","kw2","kw3","kw4","kw5","kw6"],
  "missingKeywords": ["mk1","mk2","mk3","mk4","mk5","mk6"],
  "bulletRewrites": [
    {"original":"<exact bullet>","improved":"<rewrite using Did X resulting in Y>","why":"<short reason>"}
  ],
  "sectionFeedback": [
    {"section":"Summary","score":<1-10>,"feedback":"<issue>","fix":"<fix>"}
  ],
  "topPriorities": ["priority1","priority2","priority3"],
  "verdict": "<1 sentence verdict and critical action>"
}`;
}

// ─── Score Meter ──────────────────────────────────────────────────────────────

function ScoreMeter({ score }: { score: number }) {
  const color =
    score >= 80 ? "hsl(160 84% 45%)" :
    score >= 60 ? "hsl(239 84% 67%)" :
    score >= 40 ? "hsl(38 92% 55%)" : "hsl(0 84% 60%)";

  const label =
    score >= 80 ? "Strong Match" :
    score >= 60 ? "Good Match" :
    score >= 40 ? "Partial Match" : "Low Match";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: 140, height: 140 }}>
        <svg viewBox="0 0 140 140" style={{ width: 140, height: 140, transform: "rotate(-90deg)" }}>
          <circle cx="70" cy="70" r="58" fill="none" stroke="hsl(222 40% 14%)" strokeWidth="10" />
          <circle cx="70" cy="70" r="58" fill="none" stroke={color} strokeWidth="10"
            strokeDasharray={`${2 * Math.PI * 58}`}
            strokeDashoffset={`${2 * Math.PI * 58 * (1 - score / 100)}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)", filter: `drop-shadow(0 0 8px ${color}80)` }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black" style={{ color }}>{score}</span>
          <span className="text-xs font-semibold text-muted-foreground">ATS Score</span>
        </div>
      </div>
      <div className="px-4 py-1.5 rounded-full text-sm font-bold" style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}>
        {label}
      </div>
    </div>
  );
}

// ─── Copy Button ──────────────────────────────────────────────────────────────

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy} className="p-1.5 rounded-lg transition-colors" style={{ color: copied ? "hsl(160 84% 50%)" : "hsl(215 20% 50%)" }}>
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ResumeIntelPage() {
  const { profile } = useAuth();
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "bullets" | "sections" | "verdict">("overview");
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const geminiKey = getGeminiKey();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const extractedText = await extractTextFromFile(file);
      setResume(extractedText);
      // Auto trigger if JD is present
      if (jd.trim()) {
        setTimeout(() => analyze(extractedText, jd), 100);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to extract text from file");
    } finally {
      setLoading(false);
    }
  };

  const analyze = async (resumeText = resume, jdText = jd) => {
    if (!resumeText.trim() || !jdText.trim() || !geminiKey) return;
    setError(""); setAnalysis(null); setStreamText(""); setLoading(true);

    try {
      const prompt = buildResumePrompt(resumeText, jdText);
      const raw = await generateGeminiResponse(
        [{ role: "user", parts: [{ text: prompt }] }],
        "",
        geminiKey,
        2400
      );
      const result = extractJSON<ResumeAnalysis>(raw);
      if (!result) {
        console.error("[ResumeIntel] Failed to parse. Raw response:", raw?.slice(0, 500));
        throw new Error("Gemini returned an unexpected format. Please try again.");
      }
      setAnalysis(result);
      trackResumeAnalysisRealtime({
        score: result.atsScore,
        matchedKeywords: result.matchedKeywords,
        missingKeywords: result.missingKeywords,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Analysis failed";
      // Provide a friendlier message for 503 after all retries exhausted
      if (msg.includes("503")) {
        setError("Gemini is temporarily overloaded (503). The system already retried automatically — please wait a moment and try again.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const generateCoverLetter = async () => {
    if (!resume.trim() || !jd.trim() || !geminiKey) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setStreamText(""); setStreaming(true);

    const prompt = `Write a compelling, personalized cover letter based on this resume and job description.

RESUME: ${resume}
JOB DESCRIPTION: ${jd}
CANDIDATE NAME: ${profile?.name || "the applicant"}

Write a professional, 4-paragraph cover letter that:
1. Opens with a strong hook mentioning the specific role
2. Highlights the top 3 matching skills/experiences
3. Shows company/role research and genuine interest
4. Closes with a confident call to action

Use a warm but professional tone. Do NOT use generic phrases.`;

    try {
      await streamGeminiResponse(
        [{ role: "user", parts: [{ text: prompt }] }],
        "",
        geminiKey,
        (_, acc) => setStreamText(acc),
        ctrl.signal
      );
      trackDocumentGenerationRealtime("cover-letter");
    } catch { /* user stopped */ }
    finally { setStreaming(false); }
  };

  const card = { background: "hsl(222 40% 8%)", border: "1px solid hsl(222 30% 16%)", borderRadius: 16, padding: 24 } as const;
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "bullets", label: `Bullet Rewrites (${analysis?.bulletRewrites.length ?? 0})` },
    { id: "sections", label: `Sections (${analysis?.sectionFeedback.length ?? 0})` },
    { id: "verdict", label: "Verdict" },
  ] as const;

  return (
    <MainLayout>
      <style>{`@keyframes fadeInUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}`}</style>

      <div style={{ maxWidth: 860, margin: "0 auto" }} className="space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, hsl(199 89% 50%), hsl(239 84% 60%))", boxShadow: "0 4px 16px hsl(199 89% 50% / 0.35)" }}>
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Resume Intelligence</h1>
            <p className="text-xs text-muted-foreground">AI-powered ATS analysis · Powered by Google Gemini</p>
          </div>
        </div>

        {!geminiKey && (
          <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: "hsl(38 92% 50% / 0.08)", border: "1px solid hsl(38 92% 50% / 0.3)" }}>
            <AlertTriangle size={16} style={{ color: "hsl(38 92% 60%)" }} />
            <p className="text-sm" style={{ color: "hsl(38 92% 65%)" }}>Gemini API key required. Go to AI Copilot to add it first.</p>
          </div>
        )}

        {/* Input Grid */}
        <div className="grid md:grid-cols-2 gap-4">
          <div 
            style={{ ...card, position: "relative", ...(isDragging ? { borderColor: "hsl(239 84% 67%)", background: "hsl(239 84% 67% / 0.05)" } : {}) }}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); const file = e.dataTransfer.files[0]; if (file) handleFileUpload(file); }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "hsl(239 84% 67%)" }}>Your Resume</p>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold tracking-wide transition-colors"
                  style={{ background: "hsl(239 84% 67% / 0.15)", color: "hsl(239 84% 72%)" }}
                >
                  <UploadCloud size={12} /> Upload PDF/DOCX
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
                  onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFileUpload(file); }} 
                />
              </div>
              <span className="text-[10px] text-muted-foreground">{resume.split(/\s+/).filter(Boolean).length} words</span>
            </div>
            {isDragging && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-[16px]" style={{ background: "hsl(222 40% 8% / 0.8)", backdropFilter: "blur(4px)" }}>
                <UploadCloud size={32} style={{ color: "hsl(239 84% 67%)" }} className="mb-2" />
                <p className="text-sm font-bold text-white">Drop to extract text</p>
              </div>
            )}
            <textarea value={resume} onChange={e => setResume(e.target.value)} rows={14}
              placeholder="Upload your PDF/DOCX, or paste your full resume text here…"
              className="w-full rounded-xl px-4 py-3 text-xs outline-none resize-none text-foreground placeholder:text-muted-foreground font-mono relative z-0"
              style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 20%)" }} />
          </div>

          <div style={card}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "hsl(199 89% 60%)" }}>Job Description</p>
              <span className="text-[10px] text-muted-foreground">{jd.split(/\s+/).filter(Boolean).length} words</span>
            </div>
            <textarea value={jd} onChange={e => setJd(e.target.value)} rows={14}
              placeholder="Paste the complete job description for the role you're targeting…"
              className="w-full rounded-xl px-4 py-3 text-xs outline-none resize-none text-foreground placeholder:text-muted-foreground"
              style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 20%)" }} />
          </div>
        </div>

        {/* CTA Row */}
        <div className="flex gap-3 flex-wrap">
          <button onClick={() => analyze()} disabled={!resume.trim() || !jd.trim() || loading || !geminiKey}
            className="flex-1 min-w-[200px] py-3 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 disabled:opacity-40 transition-all hover:scale-[1.01]"
            style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))", boxShadow: resume && jd ? "0 4px 20px hsl(239 84% 60% / 0.35)" : "none" }}>
            {loading ? <><Loader2 size={16} className="animate-spin" />Analyzing…</> : <><Sparkles size={16} />Analyze Resume with AI</>}
          </button>
          {analysis && (
            <button onClick={generateCoverLetter} disabled={streaming || !geminiKey}
              className="px-5 py-3 rounded-xl text-sm font-semibold text-white flex items-center gap-2 disabled:opacity-40 transition-all"
              style={{ background: "linear-gradient(135deg, hsl(199 89% 45%), hsl(239 84% 55%))" }}>
              {streaming ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />}
              Generate Cover Letter
            </button>
          )}
          {streaming && (
            <button
              onClick={() => abortRef.current?.abort()}
              className="px-5 py-3 rounded-xl text-sm font-semibold text-white flex items-center gap-2"
              style={{ background: "hsl(0 84% 55%)" }}
            >
              Stop
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl px-4 py-3 text-xs flex items-center gap-2" style={{ background: "hsl(0 84% 60% / 0.08)", border: "1px solid hsl(0 84% 60% / 0.3)", color: "hsl(0 84% 65%)" }}>
            <AlertTriangle size={14} className="flex-shrink-0" /> 
            <span className="flex-1">{error}</span>
            {error.includes("503") && (
              <button
                onClick={() => analyze()}
                disabled={loading}
                className="ml-2 px-3 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all hover:scale-105"
                style={{ background: "hsl(0 84% 60% / 0.15)", border: "1px solid hsl(0 84% 60% / 0.4)", color: "hsl(0 84% 75%)" }}
              >
                Retry
              </button>
            )}
            <button onClick={() => setError("")} className="ml-1 opacity-60 hover:opacity-100 text-base leading-none">✕</button>
          </div>
        )}

        {/* ── Results ── */}
        {analysis && (
          <div className="space-y-5" style={{ animation: "fadeInUp 0.4s ease" }}>
            {/* Overview row */}
            <div className="grid md:grid-cols-3 gap-4">
              <div style={{ ...card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
                <ScoreMeter score={analysis.atsScore} />
                <p className="text-xs text-muted-foreground text-center leading-relaxed">{analysis.matchReasoning}</p>
              </div>
              <div className="md:col-span-2" style={card}>
                <div className="flex items-center gap-2 mb-4">
                  <Target size={14} style={{ color: "hsl(239 84% 67%)" }} />
                  <p className="text-xs font-bold uppercase tracking-wider text-foreground">Keyword Analysis</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold mb-2 flex items-center gap-1" style={{ color: "hsl(160 84% 50%)" }}>
                      <CheckCircle2 size={11} /> Matched ({analysis.matchedKeywords.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.matchedKeywords.map(k => (
                        <span key={k} className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                          style={{ background: "hsl(160 84% 39% / 0.12)", border: "1px solid hsl(160 84% 39% / 0.3)", color: "hsl(160 84% 50%)" }}>
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold mb-2 flex items-center gap-1" style={{ color: "hsl(0 84% 60%)" }}>
                      <XCircle size={11} /> Missing ({analysis.missingKeywords.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.missingKeywords.map(k => (
                        <span key={k} className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                          style={{ background: "hsl(0 84% 60% / 0.1)", border: "1px solid hsl(0 84% 60% / 0.3)", color: "hsl(0 84% 65%)" }}>
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div>
              <div className="flex flex-wrap gap-1 mb-4 p-1 rounded-xl" style={{ background: "hsl(222 40% 10%)" }}>
                {tabs.map(t => (
                  <button key={t.id} onClick={() => setActiveTab(t.id as typeof activeTab)}
                    className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all"
                    style={{
                      background: activeTab === t.id ? "hsl(222 40% 8%)" : "transparent",
                      color: activeTab === t.id ? "hsl(239 84% 72%)" : "hsl(215 20% 55%)",
                      border: activeTab === t.id ? "1px solid hsl(239 84% 67% / 0.3)" : "1px solid transparent",
                    }}>
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Overview tab */}
              {activeTab === "overview" && (
                <div style={card}>
                  <p className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><Zap size={14} style={{ color: "hsl(38 92% 55%)" }} />Top Priorities to Fix</p>
                  <div className="space-y-2">
                    {analysis.topPriorities.map((p, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: "hsl(222 40% 10%)" }}>
                        <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white flex-shrink-0 mt-0.5"
                          style={{ background: i === 0 ? "hsl(0 84% 55%)" : i === 1 ? "hsl(38 92% 50%)" : "hsl(239 84% 60%)" }}>
                          {i + 1}
                        </span>
                        <p className="text-sm text-foreground/85">{p}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bullet Rewrites tab */}
              {activeTab === "bullets" && (
                <div className="space-y-4">
                  {analysis.bulletRewrites.length === 0
                    ? <div style={card}><p className="text-sm text-muted-foreground text-center py-4">No bullet rewrites generated. Try pasting your Experience bullets for better results.</p></div>
                    : analysis.bulletRewrites.map((b, i) => (
                      <div key={i} style={card}>
                        <div className="space-y-3">
                          <div className="p-3 rounded-xl" style={{ background: "hsl(0 84% 60% / 0.07)", border: "1px solid hsl(0 84% 60% / 0.2)" }}>
                            <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "hsl(0 84% 65%)" }}>Before</p>
                            <p className="text-xs text-foreground/80">{b.original}</p>
                          </div>
                          <div className="p-3 rounded-xl" style={{ background: "hsl(160 84% 39% / 0.07)", border: "1px solid hsl(160 84% 39% / 0.2)" }}>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "hsl(160 84% 50%)" }}>After (Gemini Rewrite)</p>
                                <p className="text-xs text-foreground leading-relaxed">{b.improved}</p>
                              </div>
                              <CopyBtn text={b.improved} />
                            </div>
                          </div>
                          <p className="text-[10px] text-muted-foreground flex items-center gap-1"><ArrowRight size={10} />{b.why}</p>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {/* Sections tab */}
              {activeTab === "sections" && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {analysis.sectionFeedback.map((s, i) => {
                    const color = s.score >= 8 ? "hsl(160 84% 45%)" : s.score >= 6 ? "hsl(239 84% 67%)" : s.score >= 4 ? "hsl(38 92% 55%)" : "hsl(0 84% 60%)";
                    return (
                      <div key={i} style={{ ...card, padding: 18 }}>
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-bold text-sm text-foreground">{s.section}</p>
                          <span className="text-sm font-black" style={{ color }}>{s.score}/10</span>
                        </div>
                        <div className="h-1.5 rounded-full mb-3" style={{ background: "hsl(222 40% 14%)" }}>
                          <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${s.score * 10}%`, background: color }} />
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">{s.feedback}</p>
                        <div className="flex items-start gap-2 p-2 rounded-lg" style={{ background: "hsl(239 84% 67% / 0.06)" }}>
                          <TrendingUp size={11} className="flex-shrink-0 mt-0.5" style={{ color: "hsl(239 84% 72%)" }} />
                          <p className="text-[11px]" style={{ color: "hsl(239 84% 72%)" }}>{s.fix}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Verdict tab */}
              {activeTab === "verdict" && (
                <div style={card}>
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                    <ScoreMeter score={analysis.atsScore} />
                    <div className="flex-1 w-full">
                      <h3 className="font-bold text-base text-foreground mb-3">AI Verdict</h3>
                      <p className="text-sm text-foreground/85 leading-relaxed mb-4">{analysis.verdict}</p>
                      <div className="space-y-2">
                        {analysis.topPriorities.map((p, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <ChevronRight size={12} className="flex-shrink-0 mt-0.5" style={{ color: "hsl(239 84% 67%)" }} />
                            {p}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Cover Letter Streaming Output */}
        {(streaming || streamText) && (
          <div style={{ ...card, animation: "fadeInUp 0.4s ease" }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <FileText size={14} style={{ color: "hsl(199 89% 60%)" }} />
                AI-Generated Cover Letter
                {streaming && <Loader2 size={13} className="animate-spin ml-1" style={{ color: "hsl(239 84% 67%)" }} />}
              </h3>
              {!streaming && streamText && (
                <button onClick={async () => { await navigator.clipboard.writeText(streamText); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                  style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 18%)", color: copied ? "hsl(160 84% 50%)" : "hsl(215 20% 55%)" }}>
                  {copied ? <><Check size={12} />Copied!</> : <><Copy size={12} />Copy</>}
                </button>
              )}
            </div>
            <div className="rounded-xl p-4 text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap font-mono text-xs"
              style={{ background: "hsl(222 40% 10%)", border: "1px solid hsl(222 30% 18%)", maxHeight: 400, overflowY: "auto" }}>
              {streamText}
              {streaming && <span className="inline-block w-0.5 h-4 ml-0.5 rounded-full animate-pulse align-middle" style={{ background: "hsl(239 84% 67%)" }} />}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
