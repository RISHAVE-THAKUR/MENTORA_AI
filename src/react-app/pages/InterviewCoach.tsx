import { useState, useRef, useCallback, useEffect } from "react";
import MainLayout from "@/react-app/components/layout/MainLayout";
import { useAuth } from "@/react-app/lib/auth";
import { generateGeminiResponse, extractJSON, getGeminiKey, getOpenAIKey, transcribeAudio, generateSpeech } from "@/react-app/lib/gemini";
import { trackInterviewSessionRealtime } from "@/react-app/lib/realtime";
import {
  CheckCircle2, RotateCcw, Play, Square, Power,
  Target, ThumbsUp, AlertCircle, Brain, History, Lightbulb
} from "lucide-react";

// Components
import { HolographicAvatar } from "@/react-app/components/interview/HolographicAvatar";
import { FaceCam } from "@/react-app/components/interview/FaceCam";
import { ScoreRing, MiniBar, LiveWaveform, InsightCard } from "@/react-app/components/interview/InterviewUI";

// Lib
import {
  ROLES,
  getQuestions,
  buildEvalPrompt,
  type Evaluation,
  type QuestionEntry,
  type Phase
} from "@/react-app/lib/interview";

export default function InterviewCoachPage() {
  const { profile } = useAuth();
  const [role, setRole] = useState(profile?.goalShortTerm || "");
  const [phase, setPhase] = useState<Phase>("setup");
  const [questions, setQuestions] = useState<string[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [entries, setEntries] = useState<QuestionEntry[]>([]);
  const [currentEval, setCurrentEval] = useState<Evaluation | null>(null);
  const [error, setError] = useState("");
  const [recordTime, setRecordTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(30).fill(0.1));
  const [isSpeaking, setSpeaking] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  
  const [personality, setPersonality] = useState("Friendly Mentor");
  const [roundType, setRoundType] = useState("Behavioral");
  const [maxQuestions] = useState(5);

  const geminiKey = getGeminiKey();
  const openAIKey = getOpenAIKey();

  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const totalTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // VAD Refs
  const silenceStartRef = useRef<number>(0);
  const hasSpokenRef = useRef<boolean>(false);
  const phaseRef = useRef<Phase>("setup");

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // ─── TTS Engine ─────────────────────────────────────────────────────────────
  const speak = useCallback(async (text: string, onEnd?: () => void) => {
    if (!text) {
      onEnd?.();
      return;
    }
    
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    window.speechSynthesis?.cancel();

    setSpeaking(true);

    if (openAIKey) {
      try {
        const audioBlob = await generateSpeech(text, openAIKey);
        const url = URL.createObjectURL(audioBlob);
        const audio = new Audio(url);
        audioRef.current = audio;
        
        audio.onended = () => {
          setSpeaking(false);
          onEnd?.();
        };
        audio.onerror = () => {
          setSpeaking(false);
          onEnd?.();
        };
        await audio.play();
        return;
      } catch (err) {
        console.warn("OpenAI TTS failed, falling back to Web Speech", err);
      }
    }

    // Fallback
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    let idx = 0;
    let fallbackTimeout: ReturnType<typeof setTimeout>;

    const speakPart = () => {
      clearTimeout(fallbackTimeout);
      if (idx >= sentences.length) {
        setSpeaking(false);
        onEnd?.();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(sentences[idx].trim());
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Samantha")) || voices[0];
      if (preferred) utterance.voice = preferred;

      const finishPart = () => {
        clearTimeout(fallbackTimeout);
        idx++;
        speakPart();
      };

      utterance.onend = finishPart;
      utterance.onerror = finishPart;
      
      // Failsafe timeout in case onend never fires (e.g., browser bug)
      const expectedDuration = Math.max(3000, sentences[idx].length * 100);
      fallbackTimeout = setTimeout(finishPart, expectedDuration);

      window.speechSynthesis.speak(utterance);
    };

    speakPart();
  }, [openAIKey]);

  // ─── STT Engine (Whisper + WebSpeech) ──────────────────────────────────────
  const startRecording = async () => {
    setError("");
    audioChunksRef.current = [];
    hasSpokenRef.current = false;
    silenceStartRef.current = 0;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      ctx.createMediaStreamSource(stream).connect(analyser);
      analyserRef.current = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastStateUpdate = 0;

      const animate = () => {
        if (phaseRef.current !== "recording") return;

        analyser.getByteFrequencyData(data);
        const levels = Array.from(data.slice(0, 30)).map(v => v / 255);
        
        const now = Date.now();
        if (now - lastStateUpdate > 66) {
           setAudioLevels(levels);
           lastStateUpdate = now;
        }

        // Voice Activity Detection
        const avgVolume = levels.reduce((a, b) => a + b, 0) / levels.length;
        if (avgVolume > 0.05) {
          hasSpokenRef.current = true;
          silenceStartRef.current = 0;
        } else if (hasSpokenRef.current) {
          if (silenceStartRef.current === 0) {
            silenceStartRef.current = now;
          } else if (now - silenceStartRef.current > 2000) {
            stopAndProcess();
            return;
          }
        }
        animFrameRef.current = requestAnimationFrame(animate);
      };

      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;

      setPhase("recording");
      setRecordTime(0);
      timerRef.current = setInterval(() => setRecordTime(t => t + 1), 1000);
      requestAnimationFrame(animate);
    } catch {
      setError("Microphone access denied. Please check your permissions.");
      setPhase("asking");
    }
  };

  const stopAndProcess = async () => {
    if (phaseRef.current !== "recording") return;
    setPhase("transcribing");

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    cancelAnimationFrame(animFrameRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    setAudioLevels(Array(30).fill(0.1));

    // Whisper Transcription via Groq
    await new Promise(r => setTimeout(r, 600));
    const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });

    if (blob.size < 2000 || !hasSpokenRef.current) {
      setError("Didn't catch that. Please speak again.");
      setTimeout(startRecording, 1500);
      return;
    }

    try {
      const text = await transcribeAudio(blob, geminiKey);
      if (!text || text.trim().length < 2) throw new Error("No speech detected.");
      await evaluate(text);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Transcription failed.");
      setTimeout(startRecording, 2000);
    }
  };

  const evaluate = async (text: string) => {
    setPhase("evaluating");
    try {
      const prompt = buildEvalPrompt(questions[currentQ], text, role, personality, roundType);
      const raw = await generateGeminiResponse([{ role: "user", parts: [{ text: prompt }] }], "", geminiKey, 1500);
      const ev = extractJSON<Evaluation>(raw);
      if (!ev) throw new Error("Analysis failed.");

      setCurrentEval(ev);
      setEntries(prev => [...prev, { question: questions[currentQ], answer: text, evaluation: ev }]);

      // Inject the dynamically generated next question if there's still more questions left
      if (ev.nextQuestion && currentQ + 1 < maxQuestions) {
        setQuestions(prev => {
          const updated = [...prev];
          updated[currentQ + 1] = ev.nextQuestion!;
          return updated;
        });
      }

      if (ev.voiceFeedback) {
        speak(ev.voiceFeedback, () => {
          setPhase("feedback");
          setTimeout(handleNext, 1500);
        });
      } else {
        setPhase("feedback");
        setTimeout(handleNext, 1500);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Evaluation failed.");
      setTimeout(startRecording, 2000);
    }
  };

  const startSession = () => {
    if (!role.trim()) return;
    const qs = getQuestions(role).slice(0, maxQuestions);
    setQuestions(qs); setEntries([]); setCurrentQ(0);
    setCurrentEval(null); setTotalTime(0);
    setCameraOn(true);
    totalTimerRef.current = setInterval(() => setTotalTime(t => t + 1), 1000);
    setPhase("asking");

    const intro = `Hello! I'm your Mentora AI coach. Let's start your ${roundType} interview for the ${role} position. Question one: ${qs[0]}`;
    speak(intro, () => {
      setTimeout(startRecording, 1000);
    });
  };

  const handleNext = () => {
    if (currentQ + 1 >= questions.length) {
      const finalEntries = [...entries];
      const avg = (fn: (e: QuestionEntry) => number) =>
        finalEntries.length > 0
          ? Math.round(finalEntries.reduce((s, e) => s + fn(e), 0) / finalEntries.length)
          : 0;

      trackInterviewSessionRealtime({
        overallScore: avg(e => e.evaluation.score),
        clarity: avg(e => e.evaluation.clarity),
        technicalAccuracy: avg(e => e.evaluation.technicalAccuracy),
        confidence: avg(e => e.evaluation.confidence),
        relevance: avg(e => e.evaluation.relevance),
        weakAreas: finalEntries.flatMap(e => e.evaluation.improvements).slice(0, 4),
        role,
      });

      setPhase("complete");
      setCameraOn(false);
      if (totalTimerRef.current) clearInterval(totalTimerRef.current);
      speak("That's it! You've completed the interview. Let's look at your final results.");
      return;
    }
    const nextIdx = currentQ + 1;
    setCurrentQ(nextIdx); setCurrentEval(null); setPhase("asking");
    speak(`Next question. ${questions[nextIdx]}`, () => {
      setTimeout(startRecording, 1000);
    });
  };

  const reset = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    window.speechSynthesis?.cancel();
    streamRef.current?.getTracks().forEach(t => t.stop());
    setPhase("setup");
    setError("");
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 py-6">

        {phase === "setup" ? (
          <div className="min-h-[70vh] flex flex-col items-center justify-center text-center space-y-8 animate-[fadeIn_0.6s_ease-out]">
            <div className="w-20 h-20 rounded-3xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-[0_0_40px_rgba(99,102,241,0.1)]">
              <Brain size={40} className="text-indigo-400" />
            </div>
            <div className="space-y-3">
              <h1 className="text-4xl font-black text-white tracking-tight">AI Interview Coach</h1>
              <p className="text-slate-400 text-lg max-w-lg mx-auto">
                Real-time voice-powered mock interviews with Groq & Whisper AI.
                Get professional feedback on every answer.
              </p>
            </div>

            <div className="w-full max-w-2xl space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative group">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                    <Target size={18} />
                  </div>
                  <input
                    type="text"
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    placeholder="What role are you applying for?"
                    className="w-full pl-12 pr-4 py-4 bg-white/[0.03] border border-white/10 rounded-2xl outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all text-white font-medium"
                  />
                </div>
                <div className="flex gap-4">
                  <select
                    value={roundType}
                    onChange={e => setRoundType(e.target.value)}
                    className="flex-1 px-4 py-4 bg-white/[0.03] border border-white/10 rounded-2xl outline-none focus:border-indigo-500/50 text-white font-medium appearance-none"
                  >
                    <option value="Behavioral">Behavioral Round</option>
                    <option value="Technical">Technical Round</option>
                    <option value="System Design">System Design</option>
                    <option value="HR / Cultural Fit">HR / Cultural Fit</option>
                  </select>
                  <select
                    value={personality}
                    onChange={e => setPersonality(e.target.value)}
                    className="flex-1 px-4 py-4 bg-white/[0.03] border border-white/10 rounded-2xl outline-none focus:border-indigo-500/50 text-white font-medium appearance-none"
                  >
                    <option value="Friendly Mentor">Friendly Mentor</option>
                    <option value="Strict HR">Strict HR</option>
                    <option value="Skeptical Senior Engineer">Skeptical Senior</option>
                    <option value="Enthusiastic Startup Founder">Startup Founder</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {ROLES.slice(0, 4).map(r => (
                  <button key={r} onClick={() => setRole(r)} className="px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/5 text-[10px] font-bold text-slate-400 hover:text-white hover:bg-white/10 transition-all uppercase tracking-wider">
                    {r}
                  </button>
                ))}
              </div>

              <button
                onClick={startSession}
                disabled={!role.trim()}
                className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-black tracking-widest uppercase text-sm transition-all shadow-[0_8px_30px_rgba(79,70,229,0.3)] flex items-center justify-center gap-3"
              >
                <Play size={18} fill="currentColor" />
                Start Session
              </button>
            </div>
          </div>
        ) : phase === "complete" ? (
          <div className="space-y-8 animate-[fadeIn_0.6s_ease-out]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black text-white">Interview Summary</h2>
                <p className="text-slate-400 text-sm">Role: {role} • Duration: {fmt(totalTime)}</p>
              </div>
              <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold hover:bg-white/10 transition-all flex items-center gap-2">
                <RotateCcw size={14} /> New Session
              </button>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {entries.map((entry, i) => (
                  <div key={i} className="p-6 rounded-3xl bg-white/[0.03] border border-white/5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Question {i + 1}</span>
                      <span className="text-xs font-black text-white">{entry.evaluation.score}/10</span>
                    </div>
                    <h4 className="text-lg font-bold text-white leading-relaxed">{entry.question}</h4>
                    <p className="text-sm text-slate-400 italic">"{entry.answer}"</p>
                    <div className="pt-4 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <InsightCard title="Strengths" items={entry.evaluation.strengths} color="#34d399" icon={CheckCircle2} />
                      <InsightCard title="Weak Areas" items={entry.evaluation.improvements} color="#f87171" icon={AlertCircle} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-indigo-600 space-y-6 text-white shadow-[0_20px_50px_rgba(79,70,229,0.2)]">
                  <div className="text-center">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">Overall Performance</p>
                    <h3 className="text-5xl font-black">
                      {Math.round(entries.reduce((s, e) => s + e.evaluation.score, 0) / entries.length)}
                      <span className="text-xl opacity-40">/10</span>
                    </h3>
                  </div>
                  <div className="space-y-3 pt-4 border-t border-white/10">
                    <div className="flex justify-between text-xs font-bold"><span>Clarity</span><span>{Math.round(entries.reduce((s, e) => s + e.evaluation.clarity, 0) / entries.length)}/10</span></div>
                    <div className="flex justify-between text-xs font-bold"><span>Confidence</span><span>{Math.round(entries.reduce((s, e) => s + e.evaluation.confidence, 0) / entries.length)}/10</span></div>
                    <div className="flex justify-between text-xs font-bold"><span>Technical</span><span>{Math.round(entries.reduce((s, e) => s + e.evaluation.technicalAccuracy, 0) / entries.length)}/10</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start min-h-[80vh]">

            {/* Main Stage */}
            <div className="flex flex-col h-full gap-6">
              <div className="flex-1 rounded-[2.5rem] bg-slate-900/40 border border-white/5 relative overflow-hidden flex flex-col items-center justify-center p-8">
                {/* Backdrop FX */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(99,102,241,0.05),transparent_70%)]" />

                <HolographicAvatar
                  speaking={isSpeaking}
                  listening={phase === "recording"}
                  thinking={["transcribing", "evaluating"].includes(phase)}
                />

                <div className="mt-12 text-center max-w-xl space-y-4 relative z-10">
                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em]">Question {currentQ + 1} of {questions.length}</p>
                  <h2 className="text-2xl font-bold text-white leading-relaxed">{questions[currentQ]}</h2>

                  <div className="pt-8 flex flex-col items-center gap-4">
                    <LiveWaveform levels={audioLevels} active={phase === "recording"} />

                    {phase === "recording" && (
                      <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-rose-500/10 border border-rose-500/20">
                        <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                        <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">{fmt(recordTime)} • Recording Answer</span>
                      </div>
                    )}

                    {error && (
                      <div className="text-rose-400 text-xs font-bold flex items-center gap-2">
                        <AlertCircle size={14} /> {error}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between p-4 rounded-3xl bg-white/[0.02] border border-white/5">
                <div className="flex items-center gap-4">
                  <FaceCam active={cameraOn} />
                  <div className="hidden md:block">
                    <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">Session Timer</p>
                    <p className="text-xl font-black text-white tabular-nums">{fmt(totalTime)}</p>
                  </div>
                  <button onClick={reset} className="ml-2 px-4 py-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold transition-all flex items-center gap-2">
                    <Power size={14} /> End Session
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  {phase === "recording" ? (
                    <button onClick={stopAndProcess} className="px-6 py-3 rounded-2xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 font-bold text-sm uppercase tracking-widest flex items-center gap-2 animate-pulse transition-all cursor-pointer">
                      <Square size={14} fill="currentColor" /> Stop & Submit
                    </button>
                  ) : (phase === "transcribing" || phase === "evaluating") ? (
                    <div className="px-6 py-3 rounded-2xl bg-white/5 text-white/50 font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                      <RotateCcw size={14} className="animate-spin" /> Processing
                    </div>
                  ) : (phase === "feedback" || phase === "asking") ? (
                    <div className="px-6 py-3 rounded-2xl bg-emerald-500/10 text-emerald-400 font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                      <CheckCircle2 size={14} /> Auto-Pilot Active
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Sidebar Stats */}
            <div className="space-y-6">
              {currentEval ? (
                <div className="p-6 rounded-[2rem] bg-white/[0.03] border border-white/5 space-y-8 animate-[fadeIn_0.4s_ease-out]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-white uppercase tracking-widest">Live Analysis</h3>
                    <div className="px-2 py-1 rounded-md bg-indigo-500/10 text-indigo-400 text-[10px] font-black">AI SCORE</div>
                  </div>

                  <div className="flex justify-center">
                    <ScoreRing value={currentEval.score} label="Overall" />
                  </div>

                  <div className="space-y-6">
                    <MiniBar label="Clarity" value={currentEval.clarity} />
                    <MiniBar label="Technical" value={currentEval.technicalAccuracy} />
                    <MiniBar label="Confidence" value={currentEval.confidence} />
                  </div>

                  <div className="space-y-4 pt-6 border-t border-white/5">
                    <InsightCard title="Strengths" items={currentEval.strengths.slice(0, 2)} color="#34d399" icon={ThumbsUp} />
                    <InsightCard title="Keep in mind" items={currentEval.improvements.slice(0, 2)} color="#fbbf24" icon={Lightbulb} />
                  </div>
                </div>
              ) : (
                <div className="p-10 rounded-[2rem] border border-dashed border-white/10 flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                  <History size={32} className="text-white/20" />
                  <p className="text-[10px] font-bold text-white uppercase tracking-[0.2em]">Analysis will appear here after you answer</p>
                </div>
              )}
            </div>

          </div>
        )}

      </div>

      <style>{`
        @keyframes fadeIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </MainLayout>
  );
}
