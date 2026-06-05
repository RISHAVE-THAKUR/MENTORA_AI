import { useEffect, useState } from "react";
import { TrendingUp, Mic, BookOpen, Zap } from "lucide-react";
import { useRealtimeState } from "@/react-app/lib/realtime";

const statColors = {
  rose: {
    bg: "hsl(345 85% 65% / 0.08)",
    border: "hsl(345 85% 65% / 0.2)",
    icon: "hsl(345 85% 78%)",
    glow: "hsl(345 85% 65% / 0.3)",
    hoverBorder: "hsl(345 85% 65% / 0.4)",
    gradient: "linear-gradient(135deg, hsl(345 85% 62%), hsl(15 90% 60%))",
  },
  indigo: {
    bg: "hsl(245 85% 68% / 0.08)",
    border: "hsl(245 85% 68% / 0.2)",
    icon: "hsl(245 85% 82%)",
    glow: "hsl(245 85% 68% / 0.3)",
    hoverBorder: "hsl(245 85% 68% / 0.4)",
    gradient: "linear-gradient(135deg, hsl(245 85% 65%), hsl(265 85% 65%))",
  },
  emerald: {
    bg: "hsl(158 72% 52% / 0.08)",
    border: "hsl(158 72% 52% / 0.2)",
    icon: "hsl(158 72% 68%)",
    glow: "hsl(158 72% 52% / 0.3)",
    hoverBorder: "hsl(158 72% 52% / 0.4)",
    gradient: "linear-gradient(135deg, hsl(158 72% 45%), hsl(178 68% 50%))",
  },
  gold: {
    bg: "hsl(42 95% 62% / 0.08)",
    border: "hsl(42 95% 62% / 0.2)",
    icon: "hsl(42 95% 72%)",
    glow: "hsl(42 95% 62% / 0.3)",
    hoverBorder: "hsl(42 95% 62% / 0.4)",
    gradient: "linear-gradient(135deg, hsl(42 95% 58%), hsl(25 90% 58%))",
  },
};

type StatColorKey = keyof typeof statColors;

function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  color,
  delay = 0,
}: {
  icon: typeof Zap;
  label: string;
  value: string;
  delta?: string;
  color: StatColorKey;
  delay?: number;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  const c = statColors[color];

  return (
    <div
      className="flex items-center gap-3.5 p-4 rounded-xl flex-1 min-w-0 relative overflow-hidden"
      style={{
        background: "linear-gradient(145deg, hsl(228 22% 8%) 0%, hsl(228 20% 10%) 100%)",
        border: `1px solid hsl(228 18% 14%)`,
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(16px)",
        transition: "opacity 0.55s cubic-bezier(0.16, 1, 0.3, 1), transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.22s ease, box-shadow 0.22s ease",
        cursor: "default",
        boxShadow: "inset 0 1px 0 hsl(220 20% 92% / 0.04)",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = c.hoverBorder;
        el.style.boxShadow = `0 6px 32px hsl(0 0% 0% / 0.3), 0 0 0 1px ${c.border}, 0 0 30px ${c.glow}`;
        el.style.transform = "translateY(-2px)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = "hsl(228 18% 14%)";
        el.style.boxShadow = "inset 0 1px 0 hsl(220 20% 92% / 0.04)";
        el.style.transform = "translateY(0)";
      }}
    >
      {/* Subtle corner glow */}
      <div
        className="absolute top-0 left-0 pointer-events-none"
        style={{
          width: 60,
          height: 60,
          background: `radial-gradient(circle at top left, ${c.glow} 0%, transparent 70%)`,
          opacity: 0.5,
        }}
      />

      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 relative"
        style={{
          background: c.bg,
          border: `1px solid ${c.border}`,
          boxShadow: `0 0 20px ${c.glow}`,
        }}
      >
        <Icon size={17} style={{ color: c.icon }} strokeWidth={2} />
      </div>

      <div className="min-w-0 relative">
        <p className="text-xs font-medium truncate" style={{ color: "hsl(220 10% 46%)" }}>
          {label}
        </p>
        <div className="flex items-baseline gap-1.5 mt-0.5">
          <p className="text-lg font-black" style={{ color: "hsl(220 15% 90%)" }}>
            {value}
          </p>
          {delta && (
            <span
              className="text-[10px] font-bold"
              style={{ color: "hsl(158 72% 60%)" }}
            >
              {delta}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function QuickStats() {
  const realtime = useRealtimeState();
  const interviewScore =
    realtime.lastInterviewScore == null ? "—" : String(realtime.lastInterviewScore);
  const sessionsCount = String(realtime.sessionsCount);
  const studySessions = String(realtime.studySessions);
  const readiness = `${realtime.readinessScore}%`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
      <StatCard
        icon={Mic}
        label="Last Interview Score"
        value={interviewScore === "—" ? "—" : `${interviewScore}/10`}
        color="rose"
        delay={0}
      />
      <StatCard
        icon={TrendingUp}
        label="Sessions Completed"
        value={sessionsCount}
        delta={Number(sessionsCount) > 0 ? "+1 today" : undefined}
        color="indigo"
        delay={80}
      />
      <StatCard
        icon={BookOpen}
        label="Study Sessions"
        value={studySessions}
        color="emerald"
        delay={160}
      />
      <StatCard
        icon={Zap}
        label="Career Readiness"
        value={readiness}
        color="gold"
        delay={240}
      />
    </div>
  );
}
