import { Compass, FileText, Mic, BookOpen, BarChart3, Brain, Sparkles, FileOutput } from "lucide-react";
import MainLayout from "@/react-app/components/layout/MainLayout";
import WelcomeHero from "@/react-app/components/dashboard/WelcomeHero";
import QuickStats from "@/react-app/components/dashboard/QuickStats";
import ModuleCard from "@/react-app/components/dashboard/ModuleCard";
import { useAuth } from "@/react-app/lib/auth";
import { useRealtimeState } from "@/react-app/lib/realtime";

const modules = [
  {
    to: "/copilot",
    icon: Brain,
    title: "AI Career Copilot",
    description:
      "Your persistent AI advisor with memory. Ask anything — it tracks your history, references past weaknesses, and gives continuous personalized guidance.",
    status: "ready" as const,
    accentColor: "indigo" as const,
  },
  {
    to: "/career",
    icon: Compass,
    title: "Career Counselor",
    description:
      "Get personalized career paths based on your interests, skills, and goals. Receive step-by-step roadmaps with adaptive guidance.",
    status: "ready" as const,
    accentColor: "rose" as const,
  },
  {
    to: "/resume",
    icon: FileText,
    title: "Resume Intelligence",
    description:
      "Upload your resume for AI analysis. Get skill gap detection, job matching scores, and improvement suggestions.",
    status: "ready" as const,
    accentColor: "emerald" as const,
  },
  {
    to: "/interview",
    icon: Mic,
    title: "AI Interview Coach",
    description:
      "Voice-powered mock interviews with a live AI avatar. Get scored on clarity, confidence, technical accuracy, and relevance.",
    status: "ready" as const,
    accentColor: "rose" as const,
  },
  {
    to: "/study",
    icon: BookOpen,
    title: "Study Assistant",
    description:
      "Upload PDFs and notes. Ask questions, generate summaries, flashcards, and quizzes for personalized learning.",
    status: "ready" as const,
    accentColor: "emerald" as const,
  },
  {
    to: "/progress",
    icon: BarChart3,
    title: "Progress Dashboard",
    description:
      "Track skills completed, interview scores, weak areas, and your overall career readiness percentage.",
    status: "ready" as const,
    accentColor: "gold" as const,
  },
  {
    to: "/resume-builder",
    icon: FileOutput,
    title: "Resume Generator",
    description:
      "Build ATS-optimized resumes with AI-powered templates. Choose from professional designs and download polished PDFs.",
    status: "ready" as const,
    accentColor: "indigo" as const,
  },
];

export default function HomePage() {
  const { profile } = useAuth();
  const realtime = useRealtimeState();
  const lastStruggle = realtime.lastWeakArea;

  return (
    <MainLayout>
      <WelcomeHero />
      <QuickStats />

      {/* Personalization insight */}
      {(lastStruggle || profile?.goalShortTerm) && (
        <div
          className="flex items-start gap-3 p-4 rounded-2xl mb-6"
          style={{
            background: "linear-gradient(135deg, hsl(245 85% 68% / 0.06) 0%, hsl(345 85% 65% / 0.05) 100%)",
            border: "1px solid hsl(245 85% 68% / 0.18)",
            boxShadow: "0 4px 24px hsl(245 85% 68% / 0.06)",
          }}
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{
              background: "linear-gradient(135deg, hsl(245 85% 68% / 0.15), hsl(345 85% 65% / 0.12))",
              border: "1px solid hsl(245 85% 68% / 0.25)",
              boxShadow: "0 0 16px hsl(245 85% 68% / 0.2)",
            }}
          >
            <Sparkles size={15} style={{ color: "hsl(245 85% 78%)" }} />
          </div>
          <div>
            <p
              className="text-sm font-bold mb-0.5"
              style={{ color: "hsl(220 15% 88%)" }}
            >
              Mentora AI remembers you
            </p>
            <p className="text-xs leading-relaxed" style={{ color: "hsl(220 10% 52%)" }}>
              {lastStruggle
                ? `Last time you struggled with ${lastStruggle}. Let's tackle it together in today's session.`
                : profile?.goalShortTerm
                  ? `Your goal: "${profile.goalShortTerm}". Your AI modules are ready to help you get there.`
                  : `Complete your profile to improve your current readiness score of ${realtime.readinessScore}%.`}
            </p>
          </div>
        </div>
      )}

      {/* Modules grid */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2
            className="text-base font-bold mb-0.5"
            style={{ color: "hsl(220 15% 90%)" }}
          >
            Your AI Modules
          </h2>
          <p className="text-xs" style={{ color: "hsl(220 10% 46%)" }}>
            Tools designed to guide every step of your career journey
          </p>
        </div>
        <span
          className="text-[10px] font-bold px-3 py-1 rounded-full"
          style={{
            background: "hsl(158 72% 52% / 0.1)",
            border: "1px solid hsl(158 72% 52% / 0.22)",
            color: "hsl(158 72% 62%)",
            letterSpacing: "0.07em",
          }}
        >
          {modules.length} ACTIVE
        </span>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {modules.map((module, i) => (
          <div
            key={module.to}
            style={{
              animation: `fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both`,
              animationDelay: `${i * 65}ms`,
            }}
          >
            <ModuleCard {...module} />
          </div>
        ))}
      </div>
    </MainLayout>
  );
}
