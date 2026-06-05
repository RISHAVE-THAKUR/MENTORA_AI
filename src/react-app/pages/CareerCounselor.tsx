import { useState, useRef, useEffect, useCallback } from "react";
import MainLayout from "@/react-app/components/layout/MainLayout";
import { useAuth } from "@/react-app/lib/auth";
import {
  streamGeminiResponse, generateGeminiResponse, extractJSON,
  getGeminiKey, getRapidAPIKey, type GeminiMessage,
} from "@/react-app/lib/gemini";
import { searchJobs, formatSalary, type Job } from "@/react-app/lib/jobsearch";
import { trackCareerSearchRealtime } from "@/react-app/lib/realtime";
import {
  Compass, Send, Mic, MicOff, Sparkles, Loader2, RotateCcw,
  Zap, ChevronRight,
  CheckCircle2, XCircle, Volume2, VolumeX, Search,
  TrendingUp, Target, BriefcaseIcon,
} from "lucide-react";

// Components
import { CounselorAvatar } from "@/react-app/components/counselor/CounselorAvatar";
import { Bubble, TypingDots, type ChatMessage } from "@/react-app/components/counselor/ChatUI";
import { JobCard } from "@/react-app/components/counselor/JobCard";

// Lib
import { 
  SUGGESTIONS, 
  buildCounselorPrompt, 
  type SkillAnalysis 
} from "@/react-app/lib/counselor";

// ─── Speech Recognition Types ────────────────────────────────────────────────
interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
  length: number;
}
interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}
interface ISpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: SpeechRecognitionEvent) => void;
  onend: () => void;
  onerror: (event: { error: string }) => void;
  start: () => void;
  stop: () => void;
}

type SideTab = "market" | "skills" | "jobs";

export default function CareerCounselorPage() {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [recording, setRecording] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [sideTab, setSideTab] = useState<SideTab>("market");
  const [searchRole, setSearchRole] = useState(profile?.goalShortTerm?.slice(0, 40) || "");
  const [searchLoc, setSearchLoc] = useState("Remote");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [searching, setSearching] = useState(false);
  const [skillAnalysis, setSkillAnalysis] = useState<SkillAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [jobContext, setJobContext] = useState("");
  const [searchError, setSearchError] = useState("");
  const [initialized, setInitialized] = useState(false);

  const geminiKey = getGeminiKey();
  const rapidKey = getRapidAPIKey();
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const synthRef = useRef(window.speechSynthesis);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);

  const speak = useCallback((text: string, onEnd?: () => void) => {
    if (!ttsEnabled) return;
    synthRef.current.cancel();

    // Split long text into chunks
    const chunks = text.match(/[^.!?]+[.!?]+/g) || [text];
    let currentChunk = 0;

    const speakChunk = () => {
      if (currentChunk >= chunks.length) {
        setSpeaking(false);
        onEnd?.();
        return;
      }

      const utt = new SpeechSynthesisUtterance(chunks[currentChunk].trim());
      utt.rate = 0.95; utt.pitch = 1.05;
      const voices = synthRef.current.getVoices();
      const preferFemale = voices.find(v => v.lang.startsWith("en") && /samantha|karen|victoria|female|zira|google/i.test(v.name))
        || voices.find(v => v.lang.startsWith("en"));
      if (preferFemale) utt.voice = preferFemale;

      utt.onstart = () => setSpeaking(true);
      utt.onend = () => {
        currentChunk++;
        speakChunk();
      };
      utt.onerror = () => {
        setSpeaking(false);
        onEnd?.();
      };
      synthRef.current.speak(utt);
    };

    speakChunk();
  }, [ttsEnabled]);

  useEffect(() => {
    const loadVoices = () => { synthRef.current.getVoices(); };
    loadVoices();
    if (synthRef.current.onvoiceschanged !== undefined) {
      synthRef.current.onvoiceschanged = loadVoices;
    }
  }, []);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  // Cleanup on unmount
  useEffect(() => {
    const currentSynth = synthRef.current;
    return () => {
      currentSynth?.cancel();
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch { /* ignore */ }
      }
    };
  }, []);

  // Initial greeting from Aria
  useEffect(() => {
    if (initialized || !geminiKey) return;
    setInitialized(true);
    const greeting: ChatMessage = {
      id: Date.now().toString(),
      role: "counselor",
      text: `Hi ${profile?.name?.split(" ")[0] || "there"}! 👋 I'm **Aria**, your personal AI Career Counselor at Mentora. I'm here to give you real, personalized career guidance.\n\nI can see you're ${profile?.goalShortTerm ? `working toward "${profile.goalShortTerm}"` : "exploring your career path"}. I'd love to help you get there!\n\nWhat's on your mind today? You can ask me anything — from salary negotiation to skill gaps, career pivots, job search strategy, or a full 6-month roadmap. 🚀`,
      timestamp: new Date(),
    };
    setMessages([greeting]);
    if (ttsEnabled) speak(greeting.text.replace(/\*\*/g, "").replace(/\n/g, " "));
  }, [initialized, geminiKey, profile, ttsEnabled, speak]);

  const stopSpeaking = () => { synthRef.current.cancel(); setSpeaking(false); };

  const addMessage = (role: ChatMessage["role"], text: string): ChatMessage => {
    const msg: ChatMessage = { id: Date.now().toString() + Math.random(), role, text, timestamp: new Date() };
    setMessages(prev => [...prev, msg]);
    return msg;
  };

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || streaming || !geminiKey) return;
    setInput("");
    addMessage("user", text.trim());

    // Build Gemini message history
    const history: GeminiMessage[] = messages.map(m => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    }));
    history.push({ role: "user", parts: [{ text: text.trim() }] });

    setStreaming(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    // Placeholder message that streams in
    const placeholderId = Date.now().toString() + "r";
    setMessages(prev => [...prev, { id: placeholderId, role: "counselor", text: "", timestamp: new Date() }]);

    try {
      let accumulated = "";
      await streamGeminiResponse(
        history,
        buildCounselorPrompt(profile, jobContext),
        geminiKey,
        (_, acc) => {
          accumulated = acc;
          setMessages(prev => prev.map(m => m.id === placeholderId ? { ...m, text: acc } : m));
        },
        ctrl.signal
      );
      if (ttsEnabled && accumulated) speak(accumulated.replace(/\*\*/g, "").replace(/\n/g, " "));
    } catch {
      setMessages(prev => prev.map(m => m.id === placeholderId ? { ...m, text: "I ran into a hiccup. Please try again!" } : m));
    } finally {
      setStreaming(false);
    }
  }, [messages, streaming, geminiKey, profile, jobContext, ttsEnabled, speak]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  };

  const toggleVoiceInput = () => {
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }
    const SR = ((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as unknown as new () => ISpeechRecognition;
    if (!SR) { alert("Voice input not supported in this browser. Try Chrome."); return; }
    const rec = new SR();
    rec.continuous = false; rec.interimResults = true; rec.lang = "en-US";
    rec.onresult = (e: SpeechRecognitionEvent) => {
      const transcript = Array.from(e.results).map((r: SpeechRecognitionResult) => r[0].transcript).join("");
      setInput(transcript);
    };
    rec.onend = () => { setRecording(false); };
    rec.onerror = () => { setRecording(false); };
    recognitionRef.current = rec;
    rec.start();
    setRecording(true);
  };

  const handleSearch = async () => {
    if (!searchRole.trim() || !rapidKey) return;
    setSearchError(""); setJobs([]); setSkillAnalysis(null); setSearching(true);
    try {
      const result = await searchJobs(searchRole, searchLoc, rapidKey);
      if (result.jobs.length === 0) { setSearchError("No jobs found. Try a broader role."); }
      else {
        setJobs(result.jobs);
        const ctx = result.jobs.slice(0, 5).map((j, i) =>
          `JOB ${i + 1}: ${j.job_title} at ${j.employer_name}. Skills: ${(j.job_highlights?.Qualifications ?? []).slice(0, 4).join(", ")}. ${formatSalary(j) ? `Salary: ${formatSalary(j)}.` : ""}`
        ).join("\n");
        setJobContext(ctx);
        trackCareerSearchRealtime({ role: searchRole });
        // Auto-inform Aria
        setTimeout(() => sendMessage(`I just searched for "${searchRole}" jobs in ${searchLoc || "anywhere"}. Can you analyze the market and give me insights?`), 300);
      }
    } catch (e) {
      setSearchError(e instanceof Error ? e.message : "Search failed.");
    } finally { setSearching(false); }
  };

  const analyzeSkills = async () => {
    if (!jobs.length || !geminiKey) return;
    setAnalyzing(true);
    const topJobs = jobs.slice(0, 5);
    const jobCtx = topJobs.map((j, i) =>
      `JOB ${i + 1}: ${j.job_title} at ${j.employer_name}\nQUALIFICATIONS: ${(j.job_highlights?.Qualifications ?? []).slice(0, 6).join(", ")}`
    ).join("\n\n");
    const userSkills = [...(profile?.skills ?? []), ...(profile?.interests ?? [])].join(", ") || "not specified";

    const prompt = `Analyze these ${searchRole} job postings against the user's profile. Return ONLY valid JSON:
Jobs:
${jobCtx}
User skills: ${userSkills}, Experience: ${profile?.yearsExperience || "unknown"} yrs, Goal: ${profile?.goalShortTerm || searchRole}

JSON format (keep arrays max 5 items each):
{"topRequiredSkills":[{"skill":"","frequency":<0-100>,"importance":"critical|important|nice-to-have"}],"userMatchedSkills":[],"userMissingSkills":[{"skill":"","priority":"high|medium|low","howToLearn":""}],"marketInsights":"<2 sentences>","readinessScore":<0-100>,"timeToReady":"","nextSteps":[]}`;

    try {
      const raw = await generateGeminiResponse([{ role: "user", parts: [{ text: prompt }] }], "", geminiKey, 1600);
      const parsed = extractJSON<SkillAnalysis>(raw);
      if (parsed) { setSkillAnalysis(parsed); setSideTab("skills"); }
    } catch { /* fail silently */ }
    finally { setAnalyzing(false); }
  };

  const clearChat = () => {
    synthRef.current.cancel(); setSpeaking(false);
    setMessages([]); setInitialized(false);
    setTimeout(() => setInitialized(false), 100);
  };

  const card = { background: "hsl(222 40% 8%)", border: "1px solid hsl(222 30% 16%)", borderRadius: 14 } as const;

  return (
    <MainLayout>
      <style>{`
        @keyframes fadeInUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        .msg-scroll::-webkit-scrollbar{width:4px}.msg-scroll::-webkit-scrollbar-track{background:transparent}.msg-scroll::-webkit-scrollbar-thumb{background:hsl(222 30% 22%);border-radius:4px}
      `}</style>

      <div className="h-full lg:h-[calc(100vh-7rem)] flex flex-col lg:flex-row gap-4" style={{ maxWidth: 1200, margin: "0 auto" }}>

        {/* ─── LEFT: Counselor + Chat ── */}
        <div className="flex flex-col flex-1 min-w-0 gap-3">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between flex-shrink-0 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, #c084fc, #f5c842)", boxShadow: "0 4px 16px #c084fc40" }}>
                <Compass size={18} className="text-white" />
              </div>
              <div>
                <h1 className="text-lg font-black text-foreground flex items-center gap-2">
                  Aria — Career Counselor
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider"
                    style={{ background: "hsl(160 84% 39% / 0.15)", color: "#34d399", border: "1px solid hsl(160 84% 39% / 0.3)" }}>
                    Live AI
                  </span>
                </h1>
                <p className="text-[10px] text-muted-foreground">Streaming · Voice-enabled · Real market data</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setTtsEnabled(t => !t); if (speaking) stopSpeaking(); }}
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:scale-105"
                style={{ background: ttsEnabled ? "hsl(var(--secondary) / 0.15)" : "hsl(var(--muted))", border: "1px solid hsl(var(--border))" }}
                title={ttsEnabled ? "Disable voice" : "Enable voice"}>
                {ttsEnabled ? <Volume2 size={13} style={{ color: "hsl(var(--secondary))" }} /> : <VolumeX size={13} className="text-muted-foreground" />}
              </button>
              <button onClick={clearChat}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))" }}>
                <RotateCcw size={11} /> New Chat
              </button>
            </div>
          </div>

          {/* Avatar + Messages */}
          <div className="flex-1 flex flex-col min-h-0 rounded-2xl overflow-hidden"
            style={{ ...card, padding: 0 }}>

            {/* Avatar strip */}
            <div className="flex-shrink-0 flex items-center gap-4 px-5 py-4 border-b"
              style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--muted) / 0.3)" }}>
              <CounselorAvatar speaking={speaking} listening={recording} idle={!streaming && !speaking && !recording} />
              <div className="flex-1 min-w-0">
                <p className="font-black text-base text-foreground">Aria</p>
                <p className="text-xs text-muted-foreground">AI Career Counselor · Powered by Gemini 2.5 Flash</p>
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  {["Career Strategy", "Skill Gaps", "Salary Intel", "Job Search", "Roadmap"].map(tag => (
                    <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded font-medium"
                      style={{ background: "hsl(var(--primary) / 0.15)", color: "hsl(var(--primary))", border: "1px solid hsl(var(--primary) / 0.3)" }}>{tag}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Messages scroll area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 msg-scroll">
              {messages.length === 0 && !geminiKey && (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <Compass size={40} className="mx-auto mb-3 opacity-30" style={{ color: "#c084fc" }} />
                    <p className="text-sm font-semibold text-foreground mb-1">Add your Gemini API key</p>
                    <p className="text-xs text-muted-foreground">Add VITE_GEMINI_API_KEY to .env to start talking to Aria</p>
                  </div>
                </div>
              )}
              {messages.map(msg => <Bubble key={msg.id} msg={msg} />)}
              {streaming && messages[messages.length - 1]?.text === "" && <TypingDots />}
              <div ref={bottomRef} />
            </div>

            {/* Quick suggestions */}
            {messages.length <= 1 && (
              <div className="flex-shrink-0 px-4 pb-2 flex gap-2 overflow-x-auto"
                style={{ scrollbarWidth: "none" }}>
                {SUGGESTIONS.map(s => (
                  <button key={s} onClick={() => sendMessage(s)} disabled={streaming}
                    className="flex-shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-semibold whitespace-nowrap transition-all hover:opacity-80 disabled:opacity-40"
                    style={{ background: "hsl(var(--primary) / 0.1)", color: "hsl(var(--primary))", border: "1px solid hsl(var(--primary) / 0.25)" }}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Input area */}
            <div className="flex-shrink-0 p-3 border-t" style={{ borderColor: "hsl(var(--border))" }}>
              <div className="flex items-end gap-2">
                <div className="flex-1 relative">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={recording ? "Listening... speak now" : "Ask Aria anything about your career…"}
                    rows={1}
                    disabled={streaming}
                    className="w-full px-4 py-3 text-sm rounded-xl resize-none outline-none text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                    style={{
                      background: "hsl(var(--input))", border: `1px solid ${recording ? "hsl(var(--secondary) / 0.5)" : "hsl(var(--border))"}`,
                      maxHeight: 120, transition: "border-color 0.2s",
                    }}
                    onInput={e => {
                      const t = e.currentTarget;
                      t.style.height = "auto";
                      t.style.height = Math.min(t.scrollHeight, 120) + "px";
                    }}
                  />
                </div>
                <button onClick={toggleVoiceInput}
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all hover:scale-105"
                  style={{
                    background: recording ? "hsl(var(--destructive))" : "hsl(var(--muted))",
                    border: `1px solid ${recording ? "hsl(var(--destructive))" : "hsl(var(--border))"}`,
                    boxShadow: recording ? "0 0 16px hsl(var(--destructive) / 0.4)" : "none",
                    animation: recording ? "glowPulse 1.5s ease infinite" : "none",
                  }}>
                  {recording ? <MicOff size={15} className="text-white" /> : <Mic size={15} className="text-muted-foreground" />}
                </button>
                <button onClick={() => sendMessage(input)} disabled={!input.trim() || streaming || !geminiKey}
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white transition-all hover:scale-105 disabled:opacity-40"
                  style={{ background: "linear-gradient(135deg, #c084fc, hsl(239 84% 60%))", boxShadow: input.trim() ? "0 4px 16px #c084fc40" : "none" }}>
                  {streaming ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                </button>
              </div>
              <p className="text-[9px] text-muted-foreground mt-1.5 text-center">
                Press Enter to send · Shift+Enter for new line · {ttsEnabled ? "🔊 Voice on" : "🔇 Voice off"}
              </p>
            </div>
          </div>
        </div>

        {/* ─── RIGHT: Market Panel ── */}
        <div className="w-full lg:w-80 flex-shrink-0 flex flex-col gap-3">

          {/* Tab bar */}
          <div className="flex gap-1 p-1 rounded-xl flex-shrink-0" style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))" }}>
            {([
              { id: "market", icon: TrendingUp, label: "Market" },
              { id: "skills", icon: Target, label: "Skills" },
              { id: "jobs", icon: BriefcaseIcon, label: `Jobs${jobs.length > 0 ? ` (${jobs.length})` : ""}` },
            ] as const).map(t => (
              <button key={t.id} onClick={() => setSideTab(t.id)}
                className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-[10px] font-bold transition-all"
                style={{
                  background: sideTab === t.id ? "hsl(var(--card))" : "transparent",
                  color: sideTab === t.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                  border: sideTab === t.id ? "1px solid hsl(var(--primary) / 0.3)" : "1px solid transparent",
                }}>
                <t.icon size={11} /> {t.label}
              </button>
            ))}
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-y-auto space-y-3 msg-scroll pb-4">

            {/* Market tab */}
            {sideTab === "market" && (
              <div className="space-y-4" style={{ animation: "fadeInUp 0.3s ease" }}>
                <div style={card} className="p-3">
                  <h3 className="text-xs font-bold mb-3 flex items-center gap-2">
                    <Search size={13} style={{ color: "#c084fc" }} /> Search Live Jobs
                  </h3>
                  <div className="space-y-2">
                    <input type="text" value={searchRole} onChange={e => setSearchRole(e.target.value)}
                      placeholder="Role (e.g. Frontend)"
                      className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                      style={{ background: "hsl(var(--input))", border: "1px solid hsl(var(--border))" }} />
                    <input type="text" value={searchLoc} onChange={e => setSearchLoc(e.target.value)}
                      placeholder="Location (e.g. Remote)"
                      className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                      style={{ background: "hsl(var(--input))", border: "1px solid hsl(var(--border))" }} />
                    <button onClick={handleSearch} disabled={searching || !searchRole.trim() || !rapidKey}
                      className="w-full py-2 rounded-lg text-xs font-bold text-white transition-all disabled:opacity-40"
                      style={{ background: "linear-gradient(135deg, #c084fc, hsl(239 84% 60%))" }}>
                      {searching ? <Loader2 size={13} className="animate-spin mx-auto" /> : "Search Jobs"}
                    </button>
                    {!rapidKey && <p className="text-[9px] text-center text-amber-500">RAPID_API_KEY required for search</p>}
                  </div>
                </div>

                {searchError && <p className="text-xs text-red-400 text-center">{searchError}</p>}

                {jobs.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase px-1">Trending Results</p>
                    {jobs.slice(0, 8).map((job, i) => <JobCard key={job.job_id || i} job={job} />)}
                    <button onClick={() => setSideTab("jobs")}
                      className="w-full py-2 text-xs font-bold text-primary hover:underline">View All {jobs.length} Jobs</button>
                  </div>
                )}
              </div>
            )}

            {/* Skills tab */}
            {sideTab === "skills" && (
              <div className="space-y-4" style={{ animation: "fadeInUp 0.3s ease" }}>
                {jobs.length === 0 ? (
                  <div className="text-center py-10 opacity-40">
                    <Target size={32} className="mx-auto mb-2" />
                    <p className="text-xs">Search for jobs first to analyze skills</p>
                  </div>
                ) : !skillAnalysis ? (
                  <div style={card} className="p-4 text-center">
                    <Sparkles size={20} className="mx-auto mb-2 text-primary" />
                    <p className="text-xs font-bold mb-3">Skill Gap Analysis</p>
                    <p className="text-[10px] text-muted-foreground mb-4 leading-relaxed">
                      Gemini will analyze live job requirements against your profile to find critical missing skills.
                    </p>
                    <button onClick={analyzeSkills} disabled={analyzing}
                      className="w-full py-2.5 rounded-lg text-xs font-bold text-white"
                      style={{ background: "linear-gradient(135deg, #c084fc, hsl(239 84% 60%))" }}>
                      {analyzing ? <Loader2 size={13} className="animate-spin mx-auto" /> : "Start AI Analysis"}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div style={card} className="p-3">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Market Readiness</span>
                        <span className="text-sm font-black" style={{ color: "#34d399" }}>{skillAnalysis.readinessScore}%</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ background: "hsl(var(--muted))" }}>
                        <div className="h-full transition-all duration-1000"
                          style={{ width: `${skillAnalysis.readinessScore}%`, background: "linear-gradient(90deg, #c084fc, #34d399)" }} />
                      </div>
                      <p className="text-[10px] mt-2 text-muted-foreground leading-relaxed">{skillAnalysis.marketInsights}</p>
                    </div>

                    <div style={card} className="p-3">
                      <h4 className="text-[10px] font-bold uppercase mb-2 flex items-center gap-1.5 text-red-400">
                        <XCircle size={10} /> Critical Skill Gaps
                      </h4>
                      <div className="space-y-2">
                        {skillAnalysis.userMissingSkills.map((s, i) => (
                          <div key={i} className="p-2 rounded-lg" style={{ background: "hsl(0 84% 60% / 0.05)", border: "1px solid hsl(0 84% 60% / 0.15)" }}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-bold text-foreground">{s.skill}</span>
                              <span className="text-[8px] uppercase font-black" style={{ color: s.priority === "high" ? "#f87171" : "#fbbf24" }}>{s.priority}</span>
                            </div>
                            <p className="text-[9px] text-muted-foreground leading-tight">{s.howToLearn}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={card} className="p-3">
                      <h4 className="text-[10px] font-bold uppercase mb-2 flex items-center gap-1.5 text-emerald-400">
                        <CheckCircle2 size={10} /> Matched Skills
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {skillAnalysis.userMatchedSkills.map(s => (
                          <span key={s} className="px-2 py-0.5 rounded-full text-[9px] font-medium"
                            style={{ background: "hsl(160 84% 39% / 0.15)", color: "#34d399", border: "1px solid hsl(160 84% 39% / 0.3)" }}>{s}</span>
                        ))}
                      </div>
                    </div>

                    <div style={card} className="p-3">
                      <h4 className="text-[10px] font-bold uppercase mb-2 flex items-center gap-1.5 text-amber-400">
                        <Zap size={10} /> Next Steps
                      </h4>
                      <div className="space-y-1.5">
                        {skillAnalysis.nextSteps.map((s, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-[9px] text-muted-foreground">
                            <ChevronRight size={10} className="mt-0.5 flex-shrink-0" /> {s}
                          </div>
                        ))}
                      </div>
                    </div>

                    <button onClick={() => setSkillAnalysis(null)} className="w-full text-[10px] text-muted-foreground hover:text-primary transition-colors py-2">Re-analyze Gaps</button>
                  </div>
                )}
              </div>
            )}

            {/* Jobs tab */}
            {sideTab === "jobs" && (
              <div className="space-y-3" style={{ animation: "fadeInUp 0.3s ease" }}>
                {jobs.length === 0 ? (
                  <div className="text-center py-10 opacity-40">
                    <BriefcaseIcon size={32} className="mx-auto mb-2" />
                    <p className="text-xs">Search for jobs first</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between px-1">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Live Listings ({jobs.length})</p>
                      <button onClick={handleSearch} className="text-[9px] text-primary font-bold">Refresh</button>
                    </div>
                    {jobs.map((job, i) => <JobCard key={job.job_id || i} job={job} />)}
                  </>
                )}
              </div>
            )}

          </div>
        </div>

      </div>
    </MainLayout>
  );
}
