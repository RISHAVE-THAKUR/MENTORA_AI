import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import MainLayout from "@/react-app/components/layout/MainLayout";
import { useAuth } from "@/react-app/lib/auth";
import { streamGeminiResponse, buildSystemPrompt, getGeminiKey, type GeminiMessage } from "@/react-app/lib/gemini";
import { trackCopilotTurnRealtime } from "@/react-app/lib/realtime";
import {
  Brain, Sparkles, Send, Loader2, Trash2, User,
  ChevronRight, Target, TrendingUp, Lightbulb, AlertTriangle,
  CheckCircle2, Clock, MessageSquare, History, Zap, StopCircle,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  streaming?: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY = "bm_copilot_history_v2";

const QUICK_PROMPTS = [
  { label: "Career Path", text: "What career path suits me best given my background and goals?", icon: Target },
  { label: "Skill Gaps", text: "What are my key skill gaps right now and how do I fix them?", icon: AlertTriangle },
  { label: "This Week", text: "What should I focus on this week to make the most progress?", icon: Zap },
  { label: "Interview Prep", text: "How should I prepare for technical interviews for my target role?", icon: MessageSquare },
  { label: "Resume Tips", text: "How can I make my resume stand out for my target role?", icon: TrendingUp },
  { label: "Stuck? Help", text: "I'm feeling overwhelmed and stuck. Help me get back on track.", icon: Lightbulb },
];

// ─── Markdown Renderer ────────────────────────────────────────────────────────

function renderMarkdown(content: string): React.ReactNode[] {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith("## ")) {
      const title = line.slice(3);
      const isInsight = title.includes("Insight") || title.includes("💡");
      const isNextStep = title.includes("Next Step") || title.includes("🚀");
      const isSection = title.includes("📌");
      elements.push(
        <div key={`h-${i}`} className={`flex items-center gap-2 mt-4 mb-2 ${i > 0 ? "pt-2" : ""}`}>
          <div
            className="px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wide"
            style={{
              background: isInsight ? "hsl(263 70% 63% / 0.15)" : isNextStep ? "hsl(160 84% 39% / 0.15)" : isSection ? "hsl(239 84% 67% / 0.15)" : "hsl(222 40% 14%)",
              color: isInsight ? "hsl(263 70% 72%)" : isNextStep ? "hsl(160 84% 55%)" : isSection ? "hsl(239 84% 72%)" : "hsl(213 31% 72%)",
            }}
          >
            {title}
          </div>
        </div>
      );
    } else if (line.startsWith("### ")) {
      elements.push(
        <p key={`h3-${i}`} className="font-bold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</p>
      );
    } else if (line.startsWith("**") && line.endsWith("**") && line.length > 4) {
      elements.push(
        <p key={`b-${i}`} className="font-semibold text-sm mt-2.5 text-foreground">{line.replace(/\*\*/g, "")}</p>
      );
    } else if (line.match(/^\*\*[^*]+\*\*/)) {
      const html = line
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`]+)`/g, "<code class='bg-muted/60 px-1 rounded text-[11px] font-mono'>$1</code>");
      elements.push(
        <p key={`ib-${i}`} className="text-sm leading-relaxed text-foreground/90" dangerouslySetInnerHTML={{ __html: html }} />
      );
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      const html = line.slice(2).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code class='bg-muted/60 px-1 rounded text-[11px] font-mono'>$1</code>");
      elements.push(
        <div key={`li-${i}`} className="flex items-start gap-2 text-sm text-foreground/85 my-1">
          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: "hsl(239 84% 67%)" }} />
          <span dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      );
    } else if (line.startsWith("✅ ")) {
      elements.push(
        <div key={`ck-${i}`} className="flex items-center gap-2 text-sm my-0.5" style={{ color: "hsl(160 84% 50%)" }}>
          <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{line.slice(3)}</span>
        </div>
      );
    } else if (line.match(/^>\s/)) {
      elements.push(
        <blockquote key={`bq-${i}`} className="border-l-2 pl-3 my-2 italic text-sm" style={{ borderColor: "hsl(239 84% 67% / 0.5)", color: "hsl(213 31% 70%)" }}>
          {line.slice(2)}
        </blockquote>
      );
    } else if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line.split("|").filter(Boolean).map((c) => c.trim());
      const isSep = cells.every((c) => /^[-:]+$/.test(c));
      if (!isSep) {
        const isHeader = i + 1 < lines.length && lines[i + 1]?.includes("---");
        elements.push(
          <div key={`tr-${i}`}
            className={`grid text-xs gap-2 py-1.5 ${cells.length === 2 ? "grid-cols-2" : cells.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}
            style={{ borderBottom: "1px solid hsl(222 30% 18%)" }}
          >
            {cells.map((cell, ci) => (
              <span key={ci}
                className={isHeader ? "font-bold text-foreground uppercase tracking-wide" : "text-foreground/75"}
                dangerouslySetInnerHTML={{ __html: cell.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>") }}
              />
            ))}
          </div>
        );
      }
    } else if (line.match(/^\d+\.\s/)) {
      const match = line.match(/^(\d+)\.\s(.+)/);
      if (match) {
        const html = match[2].replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        elements.push(
          <div key={`ol-${i}`} className="flex items-start gap-2.5 text-sm my-1.5">
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5"
              style={{ background: "hsl(239 84% 67% / 0.15)", color: "hsl(239 84% 72%)" }}>
              {match[1]}
            </span>
            <span dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        );
      }
    } else if (line.trim() === "---") {
      elements.push(<div key={`hr-${i}`} className="my-3" style={{ borderTop: "1px solid hsl(222 30% 18%)" }} />);
    } else if (line.trim()) {
      const html = line
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`]+)`/g, "<code class='bg-muted/60 px-1 py-0.5 rounded text-[11px] font-mono'>$1</code>")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "<a href='$2' class='underline' style='color:hsl(239 84% 72%)' target='_blank'>$1</a>");
      elements.push(
        <p key={`p-${i}`} className="text-sm leading-relaxed text-foreground/90" dangerouslySetInnerHTML={{ __html: html }} />
      );
    }
  }

  return elements;
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({ message, isNew = false }: { message: Message; isNew?: boolean }) {
  const isUser = message.role === "user";
  const time = new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (isUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[75%]">
          <div className="rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed text-white"
            style={{ background: "linear-gradient(135deg, hsl(239 84% 62%), hsl(263 70% 62%))" }}>
            {message.content}
          </div>
          <p className="text-[10px] mt-1 text-right" style={{ color: "hsl(215 20% 45%)" }}>{time}</p>
        </div>
        <div className="w-8 h-8 rounded-full flex items-center justify-center ml-2 flex-shrink-0 self-end mb-5"
          style={{ background: "hsl(239 84% 67% / 0.2)" }}>
          <User className="w-4 h-4" style={{ color: "hsl(239 84% 72%)" }} />
        </div>
      </div>
    );
  }

  return (
    <div className={`flex mb-4 ${isNew ? "animate-[fadeInUp_0.35s_ease_both]" : ""}`}>
      <div className="w-8 h-8 rounded-full flex items-center justify-center mr-2 flex-shrink-0 self-start mt-1"
        style={{ background: "linear-gradient(135deg, hsl(239 84% 60% / 0.25), hsl(263 70% 60% / 0.25))", border: "1px solid hsl(239 84% 67% / 0.3)" }}>
        <Brain className="w-4 h-4" style={{ color: "hsl(239 84% 72%)" }} />
      </div>
      <div className="max-w-[88%] flex-1 min-w-0">
        <div className="rounded-2xl rounded-tl-sm p-4"
          style={{ background: "hsl(222 40% 9%)", border: "1px solid hsl(222 30% 17%)", boxShadow: "0 2px 12px hsl(0 0% 0% / 0.15)" }}>
          {renderMarkdown(message.content)}
          {message.streaming && (
            <span className="inline-block w-0.5 h-4 ml-0.5 rounded-full animate-pulse align-middle"
              style={{ background: "hsl(239 84% 67%)" }} />
          )}
        </div>
        <p className="text-[10px] mt-1 ml-1" style={{ color: "hsl(215 20% 45%)" }}>
          Mentora AI · {time}
        </p>
      </div>
    </div>
  );
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex mb-4">
      <div className="w-8 h-8 rounded-full flex items-center justify-center mr-2 flex-shrink-0"
        style={{ background: "linear-gradient(135deg, hsl(239 84% 60% / 0.25), hsl(263 70% 60% / 0.25))", border: "1px solid hsl(239 84% 67% / 0.3)" }}>
        <Brain className="w-4 h-4 animate-pulse" style={{ color: "hsl(239 84% 72%)" }} />
      </div>
      <div className="rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5"
        style={{ background: "hsl(222 40% 9%)", border: "1px solid hsl(222 30% 17%)" }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-2 h-2 rounded-full animate-bounce"
            style={{ background: "hsl(239 84% 67%)", animationDelay: `${i * 0.15}s` }} />
        ))}
        <span className="text-xs ml-1" style={{ color: "hsl(215 20% 55%)" }}>Mentora AI is thinking…</span>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CopilotPage() {
  const { user, profile: authProfile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastAIId, setLastAIId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [apiError, setApiError] = useState<string>("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const apiKey = getGeminiKey();

  // Build profile for Gemini from auth profile
  const geminiProfile = useMemo(
    () =>
      authProfile
        ? {
          name: authProfile.name || user?.name || "",
          skills: authProfile.skills || [],
          interests: authProfile.interests || [],
          educationLevel: authProfile.educationLevel || "",
          educationField: authProfile.educationField || "",
          yearsExperience: authProfile.yearsExperience || "",
          goalShortTerm: authProfile.goalShortTerm || "",
          goalLongTerm: authProfile.goalLongTerm || "",
          bio: authProfile.bio || "",
        }
        : null,
    [authProfile, user?.name]
  );

  // Load chat history
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setMessages(JSON.parse(stored) as Message[]);
    } catch { /* ignore */ }
  }, []);

  // Persist history
  useEffect(() => {
    if (messages.length > 0) {
      // Don't persist streaming state
      const toSave = messages.map((m) => ({ ...m, streaming: false }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    }
  }, [messages]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = useCallback(
    async (text?: string) => {
      const query = (text ?? input).trim();
      if (!query || isTyping || !apiKey) return;

      setApiError("");

      const userMsg: Message = {
        id: `u-${Date.now()}`,
        role: "user",
        content: query,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsTyping(true);
      trackCopilotTurnRealtime();

      // Build Gemini history (last 20 turns to stay within context limits)
      const historyMessages: GeminiMessage[] = messages
        .slice(-20)
        .map((m) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }],
        }));

      // Add this new message
      historyMessages.push({ role: "user", parts: [{ text: query }] });

      const systemPrompt = buildSystemPrompt(geminiProfile);
      const aiMsgId = `a-${Date.now()}`;

      // Create streaming placeholder message
      setMessages((prev) => [
        ...prev,
        { id: aiMsgId, role: "assistant", content: "", timestamp: Date.now(), streaming: true },
      ]);
      setLastAIId(aiMsgId);
      setIsStreaming(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        await streamGeminiResponse(
          historyMessages,
          systemPrompt,
          apiKey,
          (_token, accumulated) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId ? { ...m, content: accumulated, streaming: true } : m
              )
            );
          },
          controller.signal
        );

        // Finalize — remove streaming cursor
        setMessages((prev) =>
          prev.map((m) => (m.id === aiMsgId ? { ...m, streaming: false } : m))
        );
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          // User stopped — finalize current content
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, streaming: false } : m))
          );
        } else {
          // Show error in the message
          const errMsg = err instanceof Error ? err.message : "Unknown error";
          const isKeyError = errMsg.includes("400") || errMsg.includes("API_KEY") || errMsg.includes("invalid");
          setApiError(
            isKeyError
              ? "Invalid API key. Please check your Gemini API key and try again."
              : `AI error: ${errMsg.slice(0, 120)}`
          );
          setMessages((prev) => prev.filter((m) => m.id !== aiMsgId));
        }
      } finally {
        setIsTyping(false);
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [input, isTyping, messages, geminiProfile, apiKey]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearHistory = () => {
    setMessages([]);
    setLastAIId(null);
    setShowClearConfirm(false);
    localStorage.removeItem(STORAGE_KEY);
  };

  const hasHistory = messages.length > 0;
  const messageCount = messages.filter((m) => m.role === "user").length;

  // ── Chat Interface ──────────────────────────────────────────────────────────
  return (
    <MainLayout>
      <style>{`
        @keyframes fadeInUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
      `}</style>

      <div style={{ maxWidth: 760, margin: "0 auto", height: "calc(100vh - 120px)", display: "flex", flexDirection: "column" }}>

        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-4 flex-shrink-0 flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, hsl(239 84% 60% / 0.2), hsl(263 70% 60% / 0.2))", border: "1px solid hsl(239 84% 67% / 0.3)" }}>
              <Brain className="w-5 h-5" style={{ color: "hsl(239 84% 72%)" }} />
            </div>
            <div>
              <h1 className="text-xl font-black text-foreground flex items-center gap-2">
                AI Career Copilot
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider"
                  style={{ background: "hsl(160 84% 39% / 0.15)", color: "hsl(160 84% 55%)", border: "1px solid hsl(160 84% 39% / 0.3)" }}>
                  ● Live
                </span>
                {hasHistory && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    style={{ background: "hsl(239 84% 67% / 0.1)", border: "1px solid hsl(239 84% 67% / 0.25)", color: "hsl(239 84% 72%)" }}>
                    <History className="w-3 h-3" /> {messageCount} turn{messageCount !== 1 ? "s" : ""}
                  </span>
                )}
              </h1>
              <p className="text-xs text-muted-foreground">
                {geminiProfile?.name
                  ? `Personalized for ${geminiProfile.name} · Powered by Gemini`
                  : "Powered by Google Gemini · Real-time streaming"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasHistory && !showClearConfirm && (
              <button onClick={() => setShowClearConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground transition-colors"
                style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 18%)" }}>
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            )}
            {showClearConfirm && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Clear all?</span>
                <button onClick={clearHistory} className="px-2 py-1 rounded-lg text-xs font-medium text-white"
                  style={{ background: "hsl(0 84% 55%)" }}>Yes</button>
                <button onClick={() => setShowClearConfirm(false)} className="px-2 py-1 rounded-lg text-xs text-muted-foreground hover:text-foreground transition-colors"
                  style={{ background: "hsl(222 40% 12%)" }}>Cancel</button>
              </div>
            )}
          </div>
        </div>

        {/* ── Profile Context Banner ── */}
        {geminiProfile && (geminiProfile.skills?.length > 0 || geminiProfile.goalShortTerm) && (
          <div className="flex items-start gap-3 rounded-xl px-4 py-3 mb-4 flex-shrink-0"
            style={{ background: "hsl(239 84% 67% / 0.06)", border: "1px solid hsl(239 84% 67% / 0.2)" }}>
            <Sparkles className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "hsl(239 84% 72%)" }} />
            <div className="text-xs text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground">Profile loaded</span>
              {geminiProfile.skills?.length > 0 && (
                <> · Skills: <span style={{ color: "hsl(239 84% 72%)" }}>{geminiProfile.skills.slice(0, 4).join(", ")}</span></>
              )}
              {geminiProfile.goalShortTerm && (
                <> · Goal: <span className="italic" style={{ color: "hsl(239 84% 72%)" }}>"{geminiProfile.goalShortTerm.substring(0, 60)}"</span></>
              )}
            </div>
          </div>
        )}

        {/* ── API error banner ── */}
        {apiError && (
          <div className="flex items-center gap-2 rounded-xl px-4 py-3 mb-4 flex-shrink-0"
            style={{ background: "hsl(0 84% 60% / 0.08)", border: "1px solid hsl(0 84% 60% / 0.25)" }}>
            <AlertTriangle className="w-4 h-4 flex-shrink-0" style={{ color: "hsl(0 84% 65%)" }} />
            <span className="text-xs flex-1" style={{ color: "hsl(0 84% 65%)" }}>{apiError}</span>
            <button onClick={() => setApiError("")}
              className="text-xs opacity-60 hover:opacity-100 flex-shrink-0">
              ✕
            </button>
          </div>
        )}

        {/* ── Messages Area ── */}
        <div className="flex-1 overflow-y-auto pr-1 min-h-0">
          {!hasHistory && (
            <div className="flex flex-col items-center justify-center h-full text-center pb-8"
              style={{ animation: "fadeInUp 0.5s ease both" }}>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
                style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))", boxShadow: "0 0 32px hsl(239 84% 67% / 0.4)" }}>
                <Brain className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-black text-foreground mb-2">
                {geminiProfile?.name ? `Ready, ${geminiProfile.name.split(" ")[0]} 👋` : "Mentora AI is ready"}
              </h2>
              <p className="text-sm text-muted-foreground max-w-xs leading-relaxed mb-2">
                Powered by <strong className="text-foreground">Google Gemini</strong> — real AI responses, personalized to your profile. Ask me anything about your career.
              </p>
              {!geminiProfile?.goalShortTerm && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl mt-2 text-xs"
                  style={{ background: "hsl(38 92% 50% / 0.08)", border: "1px solid hsl(38 92% 50% / 0.25)", color: "hsl(38 92% 60%)" }}>
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>Fill your <a href="/profile" className="underline font-medium">Profile</a> for sharper, personalized advice</span>
                </div>
              )}
            </div>
          )}

          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} isNew={msg.id === lastAIId && !msg.streaming} />
          ))}

          {isTyping && !isStreaming && <TypingIndicator />}

          <div ref={bottomRef} />
        </div>

        {/* ── Quick Prompts ── */}
        {!hasHistory && !isTyping && (
          <div className="mt-3 flex-shrink-0">
            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
              <Zap className="w-3 h-3" /> Quick prompts to get started
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((p) => (
                <button key={p.text} onClick={() => sendMessage(p.text)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground transition-all duration-150"
                  style={{ background: "hsl(222 40% 10%)", border: "1px solid hsl(222 30% 18%)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "hsl(239 84% 67% / 0.4)"; e.currentTarget.style.color = "hsl(239 84% 72%)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "hsl(222 30% 18%)"; e.currentTarget.style.color = ""; }}
                >
                  <p.icon className="w-3 h-3" />
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Inline quick prompts for ongoing chat */}
        {hasHistory && !isTyping && (
          <div className="flex gap-1.5 mt-2 mb-1 overflow-x-auto pb-1 flex-shrink-0">
            {QUICK_PROMPTS.slice(0, 4).map((p) => (
              <button key={p.text} onClick={() => sendMessage(p.text)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-all"
                style={{ background: "hsl(222 40% 10%)", border: "1px solid hsl(222 30% 18%)" }}>
                <p.icon className="w-3 h-3" /> {p.label}
              </button>
            ))}
          </div>
        )}

        {/* ── Input Area ── */}
        <div className="mt-2 flex-shrink-0">
          <div className="relative flex items-end gap-2 rounded-2xl transition-all duration-200"
            style={{
              background: "hsl(222 40% 9%)",
              border: `1px solid ${isTyping ? "hsl(239 84% 67% / 0.5)" : "hsl(222 30% 18%)"}`,
              boxShadow: isTyping ? "0 0 0 3px hsl(239 84% 67% / 0.1)" : "none",
            }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isTyping ? "Mentora AI is responding…" : hasHistory ? "Follow up on anything…" : "Ask Mentora AI anything about your career…"}
              disabled={isTyping}
              rows={1}
              className="flex-1 bg-transparent text-sm px-4 py-3.5 outline-none resize-none placeholder:text-muted-foreground max-h-32 overflow-y-auto disabled:opacity-50 text-foreground"
              style={{ minHeight: "52px" }}
              onInput={(e) => {
                const el = e.currentTarget;
                el.style.height = "auto";
                el.style.height = Math.min(el.scrollHeight, 128) + "px";
              }}
            />

            <div className="flex items-center gap-1.5 pr-3 pb-2.5">
              <div className="flex items-center gap-1 text-[10px]" style={{ color: "hsl(215 20% 45%)" }}>
                <Clock className="w-3 h-3" />
                <span>{messageCount} turns</span>
              </div>

              {/* Stop button when streaming */}
              {isStreaming && (
                <button onClick={() => { abortControllerRef.current?.abort(); setIsTyping(false); setIsStreaming(false); setMessages(prev => prev.map(m => m.streaming ? { ...m, streaming: false } : m)); }}
                  title="Stop generating"
                  className="w-8 h-8 rounded-xl flex items-center justify-center transition-all hover:scale-105"
                  style={{ background: "hsl(0 84% 55%)", color: "white" }}>
                  <StopCircle className="w-4 h-4" />
                </button>
              )}

              {/* Send / Loading button */}
              {!isStreaming && (
                <button onClick={() => sendMessage()}
                  disabled={!input.trim() || isTyping}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))" }}>
                  {isTyping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          <p className="text-[10px]" style={{ color: "hsl(215 20% 40%)" }}>
            Enter to send · Shift+Enter for newline · History auto-saved
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
