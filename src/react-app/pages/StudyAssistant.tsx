import { useState, useRef, useCallback } from "react";
import MainLayout from "@/react-app/components/layout/MainLayout";
import { streamGeminiResponse, generateGeminiResponse, extractJSON, getGeminiKey } from "@/react-app/lib/gemini";
import { trackStudySessionRealtime } from "@/react-app/lib/realtime";
import {
  BookOpen, Sparkles, Loader2, ChevronRight,
  HelpCircle, CheckCircle2, List, RotateCcw,
  AlertTriangle, Brain, Target, GraduationCap,
  MessageSquare, Zap, ChevronDown, ChevronUp, StopCircle,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface QuizQuestion {
  id: number;
  question: string;
  hint: string;
  answer: string;
  revealed: boolean;
  userAnswer: string;
}

interface Flashcard {
  front: string;
  back: string;
  flipped: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "ai";
  content: string;
  streaming?: boolean;
}

type Mode = "chat" | "quiz" | "flashcards";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildStudySystemPrompt(content: string, topic: string): string {
  return `You are an expert study assistant and tutor. You help students deeply understand material.

${content
  ? `STUDY MATERIAL:\n${content.slice(0, 4000)}`
  : `STUDY TOPIC: ${topic}`}

Rules:
- Answer questions based on the material above when provided.
- If the question is outside the material, say so and still help with general knowledge.
- Give structured, clear explanations.
- End with one follow-up question to deepen understanding.`;
}

// ─── Markdown line renderer (minimal) ─────────────────────────────────────────

function renderLine(line: string, key: string): React.ReactNode {
  if (line.startsWith("## ")) return <p key={key} className="font-bold text-sm mt-3 mb-1 text-foreground">{line.slice(3)}</p>;
  if (line.startsWith("- ") || line.startsWith("• ")) {
    const html = line.slice(2).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return <div key={key} className="flex gap-2 text-xs my-0.5 text-foreground/85"><ChevronRight size={11} className="flex-shrink-0 mt-0.5" style={{ color: "hsl(239 84% 67%)" }} /><span dangerouslySetInnerHTML={{ __html: html }} /></div>;
  }
  if (line.match(/^\d+\.\s/)) {
    const m = line.match(/^(\d+)\.\s(.+)/);
    if (m) return <div key={key} className="flex gap-2 text-xs my-0.5"><span className="text-[10px] font-black rounded-full w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: "hsl(239 84% 67% / 0.15)", color: "hsl(239 84% 72%)" }}>{m[1]}</span><span dangerouslySetInnerHTML={{ __html: m[2].replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>") }} className="text-foreground/85" /></div>;
  }
  if (line.trim() === "---") return <div key={key} className="my-2" style={{ borderTop: "1px solid hsl(222 30% 18%)" }} />;
  if (!line.trim()) return <div key={key} className="h-1.5" />;
  const html = line.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code class='px-1 rounded text-[10px] font-mono' style='background:hsl(222 40% 14%)'>$1</code>");
  return <p key={key} className="text-xs text-foreground/90 leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />;
}

function MdBlock({ text, streaming }: { text: string; streaming?: boolean }) {
  const lines = text.split("\n");
  return <>{lines.map((l, i) => renderLine(l, `l${i}`))}{streaming && <span className="inline-block w-0.5 h-3.5 ml-0.5 rounded-full animate-pulse align-middle" style={{ background: "hsl(239 84% 67%)" }} />}</>;
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function StudyAssistantPage() {
  const [topic, setTopic] = useState("");
  const [content, setContent] = useState("");
  const [mode, setMode] = useState<Mode>("chat");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [flashLoading, setFlashLoading] = useState(false);
  const [error, setError] = useState("");
  const [contentSet, setContentSet] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const geminiKey = getGeminiKey();

  const handleSetContent = () => {
    if (!topic.trim() && !content.trim()) return;
    setContentSet(true);
    setChatMessages([]);
    setQuiz([]);
    setFlashcards([]);
    setQuizScore(null);
    setError("");
    trackStudySessionRealtime({ topic: topic || "Custom Study Session" });
  };

  const sendChat = useCallback(async (text?: string) => {
    const q = (text ?? chatInput).trim();
    if (!q || chatLoading || !geminiKey) return;

    const userMsg: ChatMessage = { id: `u${Date.now()}`, role: "user", content: q };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    const aiId = `a${Date.now()}`;
    setChatMessages(prev => [...prev, { id: aiId, role: "ai", content: "", streaming: true }]);

    const history = chatMessages.slice(-10).map(m => ({
      role: m.role === "user" ? "user" as const : "model" as const,
      parts: [{ text: m.content }],
    }));
    history.push({ role: "user", parts: [{ text: q }] });

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      await streamGeminiResponse(history, buildStudySystemPrompt(content, topic), geminiKey,
        (_, acc) => {
          setChatMessages(prev => prev.map(m => m.id === aiId ? { ...m, content: acc, streaming: true } : m));
          bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        },
        ctrl.signal
      );
      setChatMessages(prev => prev.map(m => m.id === aiId ? { ...m, streaming: false } : m));
    } catch { setChatMessages(prev => prev.map(m => m.id === aiId ? { ...m, streaming: false } : m)); }
    finally { setChatLoading(false); abortRef.current = null; }
  }, [chatInput, chatLoading, chatMessages, content, topic, geminiKey]);

  const generateQuiz = async () => {
    if (!geminiKey) return;
    setQuizLoading(true); setQuiz([]); setQuizScore(null); setError("");
    const prompt = `${content ? `Based on this study material:\n${content.slice(0, 3000)}` : `Based on this topic: ${topic}`}

Generate 5 diverse quiz questions to test deep understanding.
Return ONLY valid JSON:
{
  "questions": [
    {"id": 1, "question": "<clear question>", "hint": "<helpful hint>", "answer": "<detailed answer with explanation>"}
  ]
}`;
    try {
      const raw = await generateGeminiResponse([{ role: "user", parts: [{ text: prompt }] }], "", geminiKey, 1000);
      const parsed = extractJSON<{ questions: Omit<QuizQuestion, "revealed" | "userAnswer">[] }>(raw);
      if (parsed?.questions) setQuiz(parsed.questions.map(q => ({ ...q, revealed: false, userAnswer: "" })));
      else throw new Error("Could not generate quiz. Try again.");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Quiz generation failed"); }
    finally { setQuizLoading(false); }
  };

  const generateFlashcards = async () => {
    if (!geminiKey) return;
    setFlashLoading(true); setFlashcards([]); setError("");
    const prompt = `${content ? `From this material:\n${content.slice(0, 3000)}` : `Topic: ${topic}`}

Create 8 flashcards for active recall learning.
Return ONLY valid JSON:
{
  "flashcards": [
    {"front": "<question or term>", "back": "<answer or definition with brief explanation>"}
  ]
}`;
    try {
      const raw = await generateGeminiResponse([{ role: "user", parts: [{ text: prompt }] }], "", geminiKey, 800);
      const parsed = extractJSON<{ flashcards: { front: string; back: string }[] }>(raw);
      if (parsed?.flashcards) setFlashcards(parsed.flashcards.map(f => ({ ...f, flipped: false })));
      else throw new Error("Could not generate flashcards.");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Flashcard generation failed"); }
    finally { setFlashLoading(false); }
  };

  const toggleFlashcard = (i: number) =>
    setFlashcards(prev => prev.map((f, idx) => idx === i ? { ...f, flipped: !f.flipped } : f));

  const revealAnswer = (id: number) =>
    setQuiz(prev => prev.map(q => q.id === id ? { ...q, revealed: true } : q));

  const submitQuiz = () => {
    const correct = quiz.filter(q => q.revealed).length;
    setQuizScore(correct);
    trackStudySessionRealtime({
      topic: topic || "Quiz Review",
      masteredSkills: correct > 0 ? [`Quiz mastery ${correct}/${quiz.length}`] : [],
      weakAreas:
        correct === quiz.length ? [] : [`Quiz revision for ${topic || "current material"}`],
    });
  };

  const card = { background: "hsl(222 40% 8%)", border: "1px solid hsl(222 30% 16%)", borderRadius: 16, padding: 20 } as const;
  const QUICK_QUESTIONS = ["Summarize the main concepts", "What are the key terms to know?", "Give me 3 practice questions", "What are common mistakes to avoid?"];

  return (
    <MainLayout>
      <style>{`
        @keyframes fadeInUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes flip3d{0%{transform:perspective(600px) rotateY(0deg)}100%{transform:perspective(600px) rotateY(180deg)}}
      `}</style>

      <div style={{ maxWidth: 820, margin: "0 auto" }} className="space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, hsl(38 92% 50%), hsl(263 70% 60%))", boxShadow: "0 4px 16px hsl(38 92% 50% / 0.35)" }}>
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Study Assistant</h1>
            <p className="text-xs text-muted-foreground">AI-powered Q&A, quiz generation & flashcards · Powered by Gemini</p>
          </div>
        </div>

        {!geminiKey && (
          <div className="rounded-xl px-4 py-3 flex items-center gap-2 text-xs" style={{ background: "hsl(38 92% 50% / 0.08)", border: "1px solid hsl(38 92% 50% / 0.3)", color: "hsl(38 92% 60%)" }}>
            <AlertTriangle size={14} /> Gemini API key required. Set it in the AI Copilot page.
          </div>
        )}

        {error && (
          <div className="rounded-xl px-4 py-3 flex items-center gap-2 text-xs" style={{ background: "hsl(0 84% 60% / 0.08)", border: "1px solid hsl(0 84% 60% / 0.3)", color: "hsl(0 84% 65%)" }}>
            <AlertTriangle size={14} /> {error} <button onClick={() => setError("")} className="ml-auto opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* ── Content Setup ── */}
        {!contentSet && (
          <div style={card}>
            <h2 className="font-bold text-sm text-foreground mb-4 flex items-center gap-2">
              <GraduationCap size={15} style={{ color: "hsl(38 92% 55%)" }} />
              What would you like to study?
            </h2>
            <div className="space-y-3">
              <input value={topic} onChange={e => setTopic(e.target.value)}
                placeholder="Topic (e.g. 'Machine Learning basics', 'React hooks', 'DBMS indexes')…"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none text-foreground placeholder:text-muted-foreground"
                style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 20%)" }} />
              <textarea value={content} onChange={e => setContent(e.target.value)} rows={8}
                placeholder="(Optional) Paste your study material, notes, or textbook content here. The AI will ground all answers in this content…"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-foreground placeholder:text-muted-foreground"
                style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 20%)" }} />
              <button onClick={handleSetContent} disabled={!topic.trim() && !content.trim()}
                className="w-full py-3 rounded-xl text-sm font-bold text-white disabled:opacity-40 flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(135deg, hsl(38 92% 46%), hsl(263 70% 60%))" }}>
                <Sparkles size={16} /> Start Studying
              </button>
            </div>
          </div>
        )}

        {/* ── Study Interface ── */}
        {contentSet && (
          <div className="space-y-4" style={{ animation: "fadeInUp 0.4s ease" }}>
            {/* Context banner */}
            <div className="flex items-center justify-between gap-2 rounded-xl px-4 py-2.5 flex-wrap"
              style={{ background: "hsl(38 92% 50% / 0.06)", border: "1px solid hsl(38 92% 50% / 0.2)" }}>
              <div className="flex items-center gap-2 text-xs">
                <BookOpen size={12} style={{ color: "hsl(38 92% 60%)" }} />
                <span className="font-semibold text-foreground">{topic || "Custom Content"}</span>
                {content && <span className="text-muted-foreground">· {content.split(/\s+/).filter(Boolean).length} words loaded</span>}
              </div>
              <button onClick={() => setContentSet(false)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
                <RotateCcw size={11} /> Change
              </button>
            </div>

            {/* Mode tabs */}
            <div className="flex gap-1 p-1 rounded-xl" style={{ background: "hsl(222 40% 10%)" }}>
              {([
                { id: "chat", label: "💬 Q&A Chat", icon: MessageSquare },
                { id: "quiz", label: "🎯 Quiz", icon: Target },
                { id: "flashcards", label: "🗂️ Flashcards", icon: List },
              ] as const).map(t => (
                <button key={t.id} onClick={() => setMode(t.id)}
                  className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all"
                  style={{
                    background: mode === t.id ? "hsl(222 40% 8%)" : "transparent",
                    color: mode === t.id ? "hsl(239 84% 72%)" : "hsl(215 20% 55%)",
                    border: mode === t.id ? "1px solid hsl(239 84% 67% / 0.3)" : "1px solid transparent",
                  }}>
                  {t.label}
                </button>
              ))}
            </div>

            {/* ── CHAT MODE ── */}
            {mode === "chat" && (
              <div className="flex flex-col gap-3" style={{ minHeight: 400 }}>
                <div className="flex-1 space-y-3 max-h-[480px] overflow-y-auto pr-1">
                  {chatMessages.length === 0 && (
                    <div className="text-center py-8">
                      <Brain size={32} className="mx-auto mb-3" style={{ color: "hsl(239 84% 67%)" }} />
                      <p className="text-sm text-foreground font-semibold mb-1">Ask me anything about your material</p>
                      <p className="text-xs text-muted-foreground mb-4">I'll answer based on what you've loaded</p>
                      <div className="flex flex-wrap gap-2 justify-center">
                        {QUICK_QUESTIONS.map(q => (
                          <button key={q} onClick={() => sendChat(q)}
                            className="px-3 py-1.5 rounded-full text-xs border text-muted-foreground hover:text-foreground transition-all"
                            style={{ background: "hsl(222 40% 10%)", border: "1px solid hsl(222 30% 18%)" }}>
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {chatMessages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      {msg.role === "ai" && (
                        <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 flex-shrink-0 mt-1"
                          style={{ background: "hsl(38 92% 50% / 0.15)", border: "1px solid hsl(38 92% 50% / 0.3)" }}>
                          <Brain size={14} style={{ color: "hsl(38 92% 60%)" }} />
                        </div>
                      )}
                      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${msg.role === "user" ? "rounded-br-sm text-white" : "rounded-tl-sm"}`}
                        style={msg.role === "user"
                          ? { background: "linear-gradient(135deg, hsl(239 84% 62%), hsl(263 70% 62%))" }
                          : { background: "hsl(222 40% 10%)", border: "1px solid hsl(222 30% 17%)" }}>
                        {msg.role === "ai"
                          ? <MdBlock text={msg.content || (msg.streaming ? "…" : "")} streaming={msg.streaming} />
                          : <span>{msg.content}</span>}
                      </div>
                    </div>
                  ))}
                  <div ref={bottomRef} />
                </div>

                <div className="flex gap-2">
                  <textarea value={chatInput} onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                    placeholder="Ask anything about your study material…" rows={1}
                    disabled={chatLoading}
                    className="flex-1 px-4 py-3 rounded-xl text-sm resize-none outline-none text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                    style={{ background: "hsl(222 40% 10%)", border: "1px solid hsl(222 30% 18%)", maxHeight: 100 }}
                    onInput={e => { const el = e.currentTarget; el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 100) + "px"; }} />
                  {chatLoading
                    ? <button onClick={() => abortRef.current?.abort()} className="px-3 rounded-xl text-white flex items-center" style={{ background: "hsl(0 84% 55%)" }}><StopCircle size={16} /></button>
                    : <button onClick={() => sendChat()} disabled={!chatInput.trim() || !geminiKey}
                        className="px-4 rounded-xl text-white disabled:opacity-40 transition-all hover:scale-105"
                        style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))" }}>
                        <ChevronRight size={16} />
                      </button>}
                </div>
              </div>
            )}

            {/* ── QUIZ MODE ── */}
            {mode === "quiz" && (
              <div className="space-y-4">
                {quiz.length === 0
                  ? <div style={{ ...card, textAlign: "center", padding: 40 }}>
                      <Target size={32} className="mx-auto mb-3" style={{ color: "hsl(239 84% 67%)" }} />
                      <h3 className="font-bold text-foreground mb-2">Gemini-Generated Quiz</h3>
                      <p className="text-sm text-muted-foreground mb-4">5 deep-understanding questions tailored to your study material</p>
                      <button onClick={generateQuiz} disabled={quizLoading || !geminiKey}
                        className="px-6 py-3 rounded-xl text-sm font-bold text-white disabled:opacity-40 flex items-center gap-2 mx-auto"
                        style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))" }}>
                        {quizLoading ? <><Loader2 size={16} className="animate-spin" />Generating…</> : <><Zap size={16} />Generate Quiz</>}
                      </button>
                    </div>
                  : <>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-foreground">{quiz.length} questions</p>
                        <div className="flex gap-2">
                          {quizScore === null && <button onClick={submitQuiz} className="px-3 py-1.5 rounded-xl text-xs font-bold text-white" style={{ background: "linear-gradient(135deg, hsl(160 84% 35%), hsl(199 89% 42%))" }}>Submit Quiz</button>}
                          <button onClick={generateQuiz} className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground" style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 18%)" }}>
                            <RotateCcw size={11} /> New Quiz
                          </button>
                        </div>
                      </div>

                      {quizScore !== null && (
                        <div className="rounded-xl p-4 text-center" style={{ background: "hsl(239 84% 67% / 0.08)", border: "1px solid hsl(239 84% 67% / 0.3)" }}>
                          <p className="text-2xl font-black text-foreground">{quizScore}/{quiz.length}</p>
                          <p className="text-xs text-muted-foreground">answers revealed</p>
                        </div>
                      )}

                      {quiz.map(q => (
                        <div key={q.id} style={card}>
                          <div className="flex items-start gap-3 mb-3">
                            <span className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black text-white flex-shrink-0 mt-0.5"
                              style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))" }}>{q.id}</span>
                            <p className="text-sm font-semibold text-foreground">{q.question}</p>
                          </div>
                          <textarea value={q.userAnswer}
                            onChange={e => setQuiz(prev => prev.map(x => x.id === q.id ? { ...x, userAnswer: e.target.value } : x))}
                            placeholder="Write your answer here…" rows={2}
                            className="w-full px-3 py-2 rounded-xl text-xs resize-none outline-none text-foreground placeholder:text-muted-foreground mb-3"
                            style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 20%)" }} />
                          {!q.revealed
                            ? <div className="flex gap-2">
                                <button onClick={() => revealAnswer(q.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-white" style={{ background: "hsl(239 84% 60%)" }}>
                                  <CheckCircle2 size={11} /> Show Answer
                                </button>
                                <span className="text-xs text-muted-foreground flex items-center gap-1"><HelpCircle size={11} />Hint: {q.hint}</span>
                              </div>
                            : <div className="rounded-xl p-3" style={{ background: "hsl(160 84% 39% / 0.07)", border: "1px solid hsl(160 84% 39% / 0.2)" }}>
                                <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "hsl(160 84% 50%)" }}>Gemini Answer</p>
                                <p className="text-xs text-foreground/85 leading-relaxed">{q.answer}</p>
                              </div>}
                        </div>
                      ))}
                    </>}
              </div>
            )}

            {/* ── FLASHCARDS MODE ── */}
            {mode === "flashcards" && (
              <div className="space-y-4">
                {flashcards.length === 0
                  ? <div style={{ ...card, textAlign: "center", padding: 40 }}>
                      <List size={32} className="mx-auto mb-3" style={{ color: "hsl(38 92% 55%)" }} />
                      <h3 className="font-bold text-foreground mb-2">AI Flashcards</h3>
                      <p className="text-sm text-muted-foreground mb-4">8 active recall cards generated from your material</p>
                      <button onClick={generateFlashcards} disabled={flashLoading || !geminiKey}
                        className="px-6 py-3 rounded-xl text-sm font-bold text-white disabled:opacity-40 flex items-center gap-2 mx-auto"
                        style={{ background: "linear-gradient(135deg, hsl(38 92% 46%), hsl(263 70% 60%))" }}>
                        {flashLoading ? <><Loader2 size={16} className="animate-spin" />Generating…</> : <><Sparkles size={16} />Generate Flashcards</>}
                      </button>
                    </div>
                  : <>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-foreground">{flashcards.length} flashcards · click to flip</p>
                        <button onClick={generateFlashcards} className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground" style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 18%)" }}>
                          <RotateCcw size={11} /> New Cards
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        {flashcards.map((card_fc, i) => (
                          <button key={i} onClick={() => toggleFlashcard(i)}
                            className="relative h-44 rounded-2xl p-4 text-left transition-all hover:scale-[1.02] cursor-pointer"
                            style={{
                              background: card_fc.flipped ? "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))" : "hsl(222 40% 9%)",
                              border: card_fc.flipped ? "1px solid hsl(239 84% 67% / 0.5)" : "1px solid hsl(222 30% 17%)",
                            }}>
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: card_fc.flipped ? "rgba(255,255,255,0.7)" : "hsl(239 84% 67%)" }}>
                                {card_fc.flipped ? "Answer" : `Card ${i + 1}`}
                              </span>
                              {card_fc.flipped ? <ChevronDown size={14} color="rgba(255,255,255,0.7)" /> : <ChevronUp size={14} style={{ color: "hsl(239 84% 67%)" }} />}
                            </div>
                            <p className={`text-sm leading-relaxed ${card_fc.flipped ? "text-white font-medium" : "text-foreground font-semibold"}`}>
                              {card_fc.flipped ? card_fc.back : card_fc.front}
                            </p>
                            <span className="absolute bottom-3 right-3 text-[9px] font-medium" style={{ color: card_fc.flipped ? "rgba(255,255,255,0.5)" : "hsl(215 20% 45%)" }}>
                              tap to {card_fc.flipped ? "flip back" : "reveal"}
                            </span>
                          </button>
                        ))}
                      </div>
                    </>}
              </div>
            )}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
