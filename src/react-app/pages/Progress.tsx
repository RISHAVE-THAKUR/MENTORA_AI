import { useState, useEffect, useRef, useMemo } from "react";
import MainLayout from "@/react-app/components/layout/MainLayout";
import { useAuth } from "@/react-app/lib/auth";
import { buildProgressSnapshot, useRealtimeState, type ProgressSnapshot } from "@/react-app/lib/realtime";
import {
  BarChart3,
  Sparkles,
  Trophy,
  Target,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ChevronRight,
  Brain,
  Zap,
  Star,
  Clock,
  ArrowUpRight,
  Loader2,
  RefreshCw,
  BookOpen,
  Mic,
  Code2,
  MessageSquare,
  Shield,
  Flame,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type ProgressData = ProgressSnapshot;

interface AnalysisResult {
  readinessScore: number;
  readinessLabel: string;
  readinessColor: string;
  readinessReason: string;
  top3Weaknesses: { area: string; reason: string; priority: "high" | "medium" | "low" }[];
  sevenDayPlan: { day: string; task: string; icon: React.ReactNode; category: string }[];
  skillsSummary: string;
  avgScore: number;
}

// ─── Analysis Engine ──────────────────────────────────────────────────────────

function analyzeProgress(data: ProgressData): AnalysisResult {
  const skillCount = data.skills_done.length;
  const weakCount = data.weak_areas.length;
  const scoreValues = Object.values(data.scores);
  const avgScore = scoreValues.length > 0
    ? Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length)
    : 0;

  // Career readiness formula
  const skillWeight = Math.min(skillCount * 5, 35);
  const scoreWeight = avgScore * 0.4;
  const weakPenalty = weakCount * 4;
  const rawScore = skillWeight + scoreWeight - weakPenalty;
  const readinessScore = Math.max(10, Math.min(100, Math.round(rawScore)));

  let readinessLabel = "Beginner";
  let readinessColor = "text-red-500";
  if (readinessScore >= 80) { readinessLabel = "Job Ready"; readinessColor = "text-emerald-500"; }
  else if (readinessScore >= 65) { readinessLabel = "Nearly Ready"; readinessColor = "text-primary"; }
  else if (readinessScore >= 50) { readinessLabel = "Developing"; readinessColor = "text-amber-500"; }
  else if (readinessScore >= 30) { readinessLabel = "Early Stage"; readinessColor = "text-orange-500"; }

  const readinessReason = `You've completed ${skillCount} skills and your average interview score is ${avgScore}%. ${
    weakCount > 0
      ? `Addressing ${weakCount} weak area${weakCount > 1 ? "s" : ""} (especially ${data.weak_areas[0]}) will significantly boost your readiness.`
      : "Keep reinforcing your strong skills to stay competitive."
  }`;

  // Top 3 weaknesses from weak_areas + low-scoring categories
  const weaknessCandidates: { area: string; reason: string; score: number }[] = [];

  data.weak_areas.forEach((area) => {
    const relatedScore = Object.entries(data.scores).find(([k]) =>
      k.toLowerCase().includes(area.toLowerCase().split(" ")[0])
    );
    const score = relatedScore ? relatedScore[1] : 45;
    weaknessCandidates.push({
      area,
      score,
      reason: score < 50
        ? "Critical gap — directly impacts hiring decisions"
        : score < 65
        ? "Moderate gap — needs focused practice"
        : "Listed as weak — review fundamentals",
    });
  });

  Object.entries(data.scores).forEach(([k, v]) => {
    if (v < 60 && !weaknessCandidates.find((w) => w.area.toLowerCase().includes(k.toLowerCase()))) {
      weaknessCandidates.push({
        area: k,
        score: v,
        reason: `Score of ${v}% is below the 60% hiring threshold`,
      });
    }
  });

  weaknessCandidates.sort((a, b) => a.score - b.score);
  const top3Weaknesses = weaknessCandidates.slice(0, 3).map((w, i) => ({
    area: w.area,
    reason: w.reason,
    priority: i === 0 ? ("high" as const) : i === 1 ? ("medium" as const) : ("low" as const),
  }));

  // 7-day improvement plan (dynamic based on weak areas)
  const planTemplates: Record<string, { task: string; icon: React.ReactNode; category: string }> = {
    "System Design": {
      task: "Study Load Balancing & Caching patterns with Grokking the System Design Interview",
      icon: <Code2 className="w-4 h-4" />,
      category: "Design",
    },
    "Data Structures & Algorithms": {
      task: "Solve 3 LeetCode medium problems: Arrays, Hashmaps, and Two Pointers",
      icon: <Brain className="w-4 h-4" />,
      category: "Coding",
    },
    "Behavioral Interviews": {
      task: "Write out 5 STAR-method stories covering leadership, conflict, and failure",
      icon: <MessageSquare className="w-4 h-4" />,
      category: "Soft Skills",
    },
    "Negotiation Skills": {
      task: "Research market salaries on Levels.fyi; practice counter-offer scripts",
      icon: <Shield className="w-4 h-4" />,
      category: "Career",
    },
    "Communication": {
      task: "Record yourself explaining a technical concept and review for clarity",
      icon: <Mic className="w-4 h-4" />,
      category: "Soft Skills",
    },
    "Problem Solving": {
      task: "Work through 2 algorithm challenges using rubber-duck debugging",
      icon: <Zap className="w-4 h-4" />,
      category: "Coding",
    },
  };

  const defaultDayTasks = [
    { task: "Review completed skills list and identify gaps in fundamentals", icon: <BookOpen className="w-4 h-4" />, category: "Review" },
    { task: "Take a timed mock interview covering your weakest topic area", icon: <Mic className="w-4 h-4" />, category: "Practice" },
    { task: "Build a mini-project demo using your strongest 2 skills", icon: <Code2 className="w-4 h-4" />, category: "Build" },
    { task: "Read 1 case study on industry-relevant architecture decisions", icon: <Brain className="w-4 h-4" />, category: "Learning" },
    { task: "Update your resume to reflect newly completed skills", icon: <Star className="w-4 h-4" />, category: "Career" },
    { task: "Run 2 full mock interviews using NavIQ's AI coach", icon: <Mic className="w-4 h-4" />, category: "Practice" },
    { task: "Rest & reflect — journal what clicked this week and what needs more time", icon: <Trophy className="w-4 h-4" />, category: "Reflect" },
  ];

  const dayLabels = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"];
  const sevenDayPlan = dayLabels.map((day, i) => {
    const weakIdx = i % top3Weaknesses.length;
    const weakness = top3Weaknesses[weakIdx]?.area;
    const template = weakness ? planTemplates[weakness] : null;
    const fallback = defaultDayTasks[i];
    return {
      day,
      task: template ? template.task : fallback.task,
      icon: template ? template.icon : fallback.icon,
      category: template ? template.category : fallback.category,
    };
  });

  const skillsSummary =
    skillCount >= 8
      ? "Strong skill foundation"
      : skillCount >= 4
      ? "Solid core skills"
      : "Building fundamentals";

  return {
    readinessScore,
    readinessLabel,
    readinessColor,
    readinessReason,
    top3Weaknesses,
    sevenDayPlan,
    skillsSummary,
    avgScore,
  };
}

// ─── Animated Counter ─────────────────────────────────────────────────────────

function AnimatedNumber({ value, duration = 1400 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration]);

  return <>{display}</>;
}

// ─── Radial Readiness Gauge ───────────────────────────────────────────────────

function ReadinessGauge({ score }: { score: number }) {
  const size = 180;
  const strokeWidth = 12;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  // Only show 270° arc (three-quarter circle)
  const arcRatio = 0.75;
  const arcLength = circ * arcRatio;
  const offset = arcLength - (score / 100) * arcLength;

  const getColor = () => {
    if (score >= 80) return "#10b981";
    if (score >= 65) return "hsl(173 80% 40%)";
    if (score >= 50) return "#f59e0b";
    if (score >= 30) return "#f97316";
    return "#ef4444";
  };

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        style={{ width: size, height: size, transform: "rotate(135deg)" }}
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circ - arcLength}`}
          strokeLinecap="round"
        />
        {/* Progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circ - arcLength}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{
            transition: "stroke-dashoffset 1.6s cubic-bezier(0.34, 1.56, 0.64, 1)",
            filter: `drop-shadow(0 0 8px ${getColor()}60)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-black tabular-nums">
          <AnimatedNumber value={score} />%
        </span>
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mt-1">
          Readiness
        </span>
      </div>
    </div>
  );
}

// ─── Score Bar ────────────────────────────────────────────────────────────────

function ScoreBar({
  label,
  value,
  animated = true,
}: {
  label: string;
  value: number;
  animated?: boolean;
}) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (animated) {
      const t = setTimeout(() => setWidth(value), 200);
      return () => clearTimeout(t);
    } else {
      setWidth(value);
    }
  }, [value, animated]);

  const color =
    value >= 80
      ? "from-emerald-500 to-emerald-400"
      : value >= 65
      ? "from-primary to-primary/70"
      : value >= 50
      ? "from-amber-500 to-amber-400"
      : "from-red-500 to-rose-400";

  const textColor =
    value >= 80
      ? "text-emerald-500"
      : value >= 65
      ? "text-primary"
      : value >= 50
      ? "text-amber-500"
      : "text-red-500";

  return (
    <div className="group">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-medium">{label}</span>
        <span className={`text-sm font-bold tabular-nums ${textColor}`}>{value}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-1000 ease-out`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

// ─── Skill Chip ───────────────────────────────────────────────────────────────

function SkillChip({ skill, i }: { skill: string; i: number }) {
  return (
    <div
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-medium text-primary"
      style={{ animationDelay: `${i * 60}ms` }}
    >
      <CheckCircle2 className="w-3 h-3 flex-shrink-0" />
      {skill}
    </div>
  );
}

// ─── Priority Badge ───────────────────────────────────────────────────────────

function PriorityBadge({ priority }: { priority: "high" | "medium" | "low" }) {
  const styles = {
    high: "bg-red-500/10 text-red-500 border-red-500/20",
    medium: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    low: "bg-primary/10 text-primary border-primary/20",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${styles[priority]}`}>
      <Flame className="w-2.5 h-2.5" />
      {priority}
    </span>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ProgressPage() {
  const { profile } = useAuth();
  const realtime = useRealtimeState();
  const derivedData = useMemo(
    () => buildProgressSnapshot(realtime, profile),
    [profile, realtime]
  );
  const [inputJson, setInputJson] = useState<string>(JSON.stringify(derivedData, null, 2));
  const [data, setData] = useState<ProgressData>(derivedData);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const [parseError, setParseError] = useState("");
  const [analyzed, setAnalyzed] = useState(false);

  const runAnalysis = async (d: ProgressData) => {
    setIsAnalyzing(true);
    setAnalyzed(false);
    await new Promise((r) => setTimeout(r, 1600));
    const result = analyzeProgress(d);
    setAnalysis(result);
    setIsAnalyzing(false);
    setAnalyzed(true);
  };

  // Auto-analyze on mount
  useEffect(() => {
    setData(derivedData);
    setInputJson(JSON.stringify(derivedData, null, 2));
    runAnalysis(derivedData);
  }, [derivedData, profile, realtime.updatedAt]);

  const handleAnalyze = () => {
    setParseError("");
    try {
      const parsed = JSON.parse(inputJson) as ProgressData;
      if (!Array.isArray(parsed.skills_done) || !Array.isArray(parsed.weak_areas) || typeof parsed.scores !== "object") {
        setParseError("Invalid format. Need skills_done[], weak_areas[], and scores{}.");
        return;
      }
      setData(parsed);
      setShowInput(false);
      runAnalysis(parsed);
    } catch {
      setParseError("Invalid JSON. Please fix the syntax errors.");
    }
  };

  const categoryColors: Record<string, string> = {
    Design: "bg-violet-500/10 text-violet-500 border-violet-500/20",
    Coding: "bg-primary/10 text-primary border-primary/20",
    "Soft Skills": "bg-pink-500/10 text-pink-500 border-pink-500/20",
    Career: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    Review: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    Practice: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    Build: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    Learning: "bg-teal-500/10 text-teal-500 border-teal-500/20",
    Reflect: "bg-indigo-500/10 text-indigo-500 border-indigo-500/20",
  };

  const cardStyle = {
    background: "hsl(222 40% 8%)",
    border: "1px solid hsl(222 30% 16%)",
    borderRadius: 16,
    padding: 24,
  } as const;

  return (
    <MainLayout>
      <style>{`
        @keyframes fadeInUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        .fade-in-up { animation: fadeInUp 0.5s ease both; }
        .shimmer-bar {
          background: linear-gradient(90deg, hsl(222 40% 12%) 25%, hsl(222 30% 18%) 50%, hsl(222 40% 12%) 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
        }
      `}</style>

      <div style={{ maxWidth: 900 }} className="space-y-5">
        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))", boxShadow: "0 4px 16px hsl(239 84% 60% / 0.35)" }}>
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-foreground">Progress Dashboard</h1>
              <p className="text-xs text-muted-foreground">AI-powered career readiness analysis</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button id="toggle-input-btn" onClick={() => setShowInput((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 18%)" }}
            >
              <Code2 className="w-3.5 h-3.5" />
              {showInput ? "Hide Input" : "Edit Data"}
            </button>
            <button id="re-analyze-btn" onClick={() => runAnalysis(data)} disabled={isAnalyzing}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60 transition-all"
              style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))", boxShadow: "0 4px 14px hsl(239 84% 60% / 0.35)" }}
            >
              {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Re-analyze
            </button>
          </div>
        </div>

        {/* ── Data Input Panel ── */}
        {showInput && (
          <div className="fade-in-up rounded-2xl p-5" style={cardStyle}>
            <p className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: "hsl(239 84% 67%)" }}>
              <Code2 className="w-4 h-4" /> Input Your Progress Data (JSON)
            </p>
            <textarea id="progress-json-input" value={inputJson} onChange={(e) => setInputJson(e.target.value)}
              rows={14} spellCheck={false}
              className="w-full rounded-xl px-4 py-3 text-xs font-mono outline-none resize-none text-foreground placeholder:text-muted-foreground transition-all"
              style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 20%)" }}
            />
            {parseError && (
              <p className="text-xs mt-2 flex items-center gap-1" style={{ color: "hsl(0 84% 65%)" }}>
                <AlertTriangle className="w-3.5 h-3.5" /> {parseError}
              </p>
            )}
            <button id="analyze-btn" onClick={handleAnalyze}
              className="mt-3 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
              style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))" }}
            >
              <Sparkles className="w-4 h-4" /> Analyze Progress <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ── Loading State ── */}
        {isAnalyzing && (
          <div className="fade-in-up rounded-2xl p-10 text-center" style={cardStyle}>
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
              style={{ background: "hsl(239 84% 67% / 0.1)" }}>
              <Sparkles className="w-8 h-8 animate-pulse" style={{ color: "hsl(239 84% 67%)" }} />
            </div>
            <h3 className="font-bold text-lg mb-2 text-foreground">Analyzing Your Progress…</h3>
            <p className="text-muted-foreground text-sm mb-6">Computing career readiness, identifying weaknesses & building your plan</p>
            <div className="space-y-3 max-w-xs mx-auto text-left">
              {["Evaluating completed skills", "Analyzing interview scores", "Identifying top weaknesses", "Generating 7-day plan"].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full shimmer-bar flex-shrink-0" />
                  <div className="h-3 rounded-full shimmer-bar flex-1" style={{ animationDelay: `${i * 0.15}s` }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Main Analysis ── */}
        {!isAnalyzing && analysis && analyzed && (
          <>
            {/* ── Row 1: Readiness Gauge + Score Breakdown ── */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-5 fade-in-up">
              {/* Readiness Gauge */}
              <div className="md:col-span-2 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-4" style={cardStyle}>
                <div className="flex items-center gap-2 self-start w-full">
                  <Trophy className="w-4 h-4" style={{ color: "hsl(38 92% 55%)" }} />
                  <span className="text-sm font-semibold text-foreground">Career Readiness</span>
                </div>
                <ReadinessGauge score={analysis.readinessScore} />
                <div>
                  <div className={`text-lg font-black ${analysis.readinessColor} mb-1`}>{analysis.readinessLabel}</div>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-[220px]">{analysis.readinessReason}</p>
                </div>
                <div className="grid grid-cols-3 gap-3 w-full pt-3 mt-1" style={{ borderTop: "1px solid hsl(222 30% 16%)" }}>
                  {[
                    { label: "Skills Done", value: data.skills_done.length, color: "hsl(160 84% 50%)" },
                    { label: "Avg Score", value: `${analysis.avgScore}%`, color: "hsl(38 92% 55%)" },
                    { label: "Weak Areas", value: data.weak_areas.length, color: "hsl(0 84% 60%)" },
                  ].map((stat) => (
                    <div key={stat.label} className="text-center">
                      <div className="text-base font-black" style={{ color: stat.color }}>{stat.value}</div>
                      <div className="text-[10px] text-muted-foreground leading-tight">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Score Breakdown */}
              <div className="md:col-span-3 rounded-2xl p-6" style={cardStyle}>
                <div className="flex items-center gap-2 mb-5">
                  <BarChart3 className="w-4 h-4" style={{ color: "hsl(239 84% 67%)" }} />
                  <span className="text-sm font-semibold text-foreground">Interview Score Breakdown</span>
                  <span className="ml-auto text-xs text-muted-foreground px-2 py-0.5 rounded-full"
                    style={{ background: "hsl(222 40% 12%)" }}>{analysis.skillsSummary}</span>
                </div>
                <div className="space-y-4">
                  {Object.entries(data.scores).map(([label, value]) => (
                    <ScoreBar key={label} label={label} value={value} />
                  ))}
                </div>
              </div>
            </div>

            {/* ── Row 2: Top 3 Weaknesses ── */}
            <div className="rounded-2xl p-6 fade-in-up" style={{ ...cardStyle, animationDelay: "0.1s" }}>
              <div className="flex items-center gap-2 mb-5">
                <Target className="w-4 h-4" style={{ color: "hsl(0 84% 60%)" }} />
                <h2 className="font-bold text-foreground">Top 3 Weaknesses to Fix</h2>
                <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" /> Sorted by impact
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {analysis.top3Weaknesses.map((w, i) => (
                  <div key={w.area} className="relative rounded-xl p-4 overflow-hidden"
                    style={{
                      background: "hsl(222 40% 10%)",
                      border: `1px solid ${w.priority === "high" ? "hsl(0 84% 60% / 0.3)" : w.priority === "medium" ? "hsl(38 92% 50% / 0.3)" : "hsl(239 84% 67% / 0.2)"}`,
                    }}
                  >
                    <div className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-white"
                      style={{ background: i === 0 ? "hsl(0 84% 55%)" : i === 1 ? "hsl(38 92% 50%)" : "hsl(239 84% 60%)" }}>
                      #{i + 1}
                    </div>
                    <div className="flex flex-col gap-3">
                      <PriorityBadge priority={w.priority} />
                      <div>
                        <p className="font-bold text-sm text-foreground">{w.area}</p>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{w.reason}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Row 3: 7-Day Plan ── */}
            <div className="rounded-2xl p-6 fade-in-up" style={{ ...cardStyle, animationDelay: "0.2s" }}>
              <div className="flex items-center gap-2 mb-5">
                <Calendar className="w-4 h-4" style={{ color: "hsl(239 84% 67%)" }} />
                <h2 className="font-bold text-foreground">7-Day Improvement Plan</h2>
                <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Starts today
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {analysis.sevenDayPlan.map((item, i) => (
                  <div key={item.day}
                    className="group rounded-xl p-3 hover:border-indigo-500/30 transition-all duration-200 cursor-default"
                    style={{ background: "hsl(222 40% 10%)", border: "1px solid hsl(222 30% 18%)", animationDelay: `${i * 0.06}s` }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "hsl(222 40% 12%)"; e.currentTarget.style.borderColor = "hsl(239 84% 67% / 0.3)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "hsl(222 40% 10%)"; e.currentTarget.style.borderColor = "hsl(222 30% 18%)"; }}
                  >
                    <div className="flex items-center gap-1.5 mb-2">
                      <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform"
                        style={{ background: "hsl(239 84% 67% / 0.12)", color: "hsl(239 84% 67%)" }}>
                        {item.icon}
                      </div>
                      <span className="text-xs font-bold" style={{ color: "hsl(239 84% 67%)" }}>{item.day}</span>
                    </div>
                    <span className={`inline-block px-1.5 py-0.5 rounded-md text-[10px] font-semibold border mb-2 ${categoryColors[item.category] ?? "bg-muted text-muted-foreground border-border"}`}>
                      {item.category}
                    </span>
                    <p className="text-[11px] text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors">
                      {item.task}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Row 4: Completed Skills ── */}
            <div className="rounded-2xl p-6 fade-in-up" style={{ ...cardStyle, animationDelay: "0.3s" }}>
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-4 h-4" style={{ color: "hsl(160 84% 50%)" }} />
                <h2 className="font-bold text-foreground">Completed Skills</h2>
                <span className="ml-auto text-xs font-black" style={{ color: "hsl(160 84% 50%)" }}>{data.skills_done.length} done</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {data.skills_done.map((skill, i) => (
                  <SkillChip key={skill} skill={skill} i={i} />
                ))}
              </div>
            </div>

            {/* ── Row 5: Weak Areas List ── */}
            <div className="rounded-2xl p-6 fade-in-up" style={{ ...cardStyle, animationDelay: "0.35s" }}>
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4" style={{ color: "hsl(38 92% 55%)" }} />
                <h2 className="font-bold text-foreground">Focus Areas</h2>
                <span className="ml-auto text-xs text-muted-foreground">{data.weak_areas.length} to improve</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {data.weak_areas.map((area, i) => (
                  <div key={area}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium"
                    style={{
                      background: "hsl(38 92% 50% / 0.08)",
                      border: "1px solid hsl(38 92% 50% / 0.25)",
                      color: "hsl(38 92% 60%)",
                      animationDelay: `${i * 60}ms`,
                    }}
                  >
                    <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                    {area}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
