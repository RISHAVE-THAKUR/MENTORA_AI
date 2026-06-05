import { Link } from "react-router";
import { ArrowRight, Clock } from "lucide-react";
import { LucideIcon } from "lucide-react";

type AccentColor = "rose" | "emerald" | "indigo" | "gold";
type StatusType = "ready" | "coming-soon" | "beta";

interface ModuleCardProps {
  to: string;
  icon: LucideIcon;
  title: string;
  description: string;
  status: StatusType;
  accentColor: AccentColor;
}

const accentStyles: Record<
  AccentColor,
  { glow: string; text: string; bg: string; border: string; gradient: string; gradientTop: string }
> = {
  rose: {
    glow: "hsl(345 85% 65% / 0.4)",
    text: "hsl(345 85% 78%)",
    bg: "hsl(345 85% 65% / 0.08)",
    border: "hsl(345 85% 65% / 0.22)",
    gradient: "linear-gradient(135deg, hsl(345 85% 62%), hsl(15 90% 60%))",
    gradientTop: "linear-gradient(90deg, hsl(345 85% 62% / 0.6), hsl(15 90% 60% / 0.4))",
  },
  emerald: {
    glow: "hsl(158 72% 52% / 0.4)",
    text: "hsl(158 72% 68%)",
    bg: "hsl(158 72% 52% / 0.08)",
    border: "hsl(158 72% 52% / 0.22)",
    gradient: "linear-gradient(135deg, hsl(158 72% 45%), hsl(178 68% 50%))",
    gradientTop: "linear-gradient(90deg, hsl(158 72% 45% / 0.6), hsl(178 68% 50% / 0.4))",
  },
  indigo: {
    glow: "hsl(245 85% 68% / 0.4)",
    text: "hsl(245 85% 82%)",
    bg: "hsl(245 85% 68% / 0.08)",
    border: "hsl(245 85% 68% / 0.22)",
    gradient: "linear-gradient(135deg, hsl(245 85% 65%), hsl(265 85% 65%))",
    gradientTop: "linear-gradient(90deg, hsl(245 85% 65% / 0.6), hsl(265 85% 65% / 0.4))",
  },
  gold: {
    glow: "hsl(42 95% 62% / 0.4)",
    text: "hsl(42 95% 72%)",
    bg: "hsl(42 95% 62% / 0.08)",
    border: "hsl(42 95% 62% / 0.22)",
    gradient: "linear-gradient(135deg, hsl(42 95% 58%), hsl(25 90% 58%))",
    gradientTop: "linear-gradient(90deg, hsl(42 95% 58% / 0.6), hsl(25 90% 58% / 0.4))",
  },
};

const statusConfig: Record<StatusType, { label: string; color: string; bg: string; border: string }> = {
  ready: {
    label: "Ready",
    color: "hsl(158 72% 62%)",
    bg: "hsl(158 72% 52% / 0.1)",
    border: "hsl(158 72% 52% / 0.22)",
  },
  "coming-soon": {
    label: "Soon",
    color: "hsl(42 95% 65%)",
    bg: "hsl(42 95% 62% / 0.1)",
    border: "hsl(42 95% 62% / 0.22)",
  },
  beta: {
    label: "Beta",
    color: "hsl(245 85% 82%)",
    bg: "hsl(245 85% 68% / 0.1)",
    border: "hsl(245 85% 68% / 0.22)",
  },
};

export default function ModuleCard({
  to,
  icon: Icon,
  title,
  description,
  status,
  accentColor,
}: ModuleCardProps) {
  const accent = accentStyles[accentColor];
  const stat = statusConfig[status];
  const isReady = status === "ready";

  const card = (
    <div
      className="group relative flex flex-col gap-4 p-5 rounded-2xl cursor-pointer h-full overflow-hidden"
      style={{
        background: "linear-gradient(145deg, hsl(228 22% 8%) 0%, hsl(228 20% 10%) 100%)",
        border: "1px solid hsl(228 18% 14%)",
        transition: "all 0.28s cubic-bezier(0.16, 1, 0.3, 1)",
        boxShadow: "0 2px 16px hsl(0 0% 0% / 0.25), inset 0 1px 0 hsl(220 20% 92% / 0.04)",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget;
        el.style.borderColor = accent.border;
        el.style.boxShadow = `0 12px 48px hsl(0 0% 0% / 0.4), 0 0 0 1px ${accent.border}, 0 0 48px ${accent.glow}, inset 0 1px 0 hsl(220 20% 92% / 0.06)`;
        el.style.transform = "translateY(-4px)";
        el.style.background = `linear-gradient(145deg, hsl(228 22% 9%) 0%, hsl(228 20% 11%) 100%)`;
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget;
        el.style.borderColor = "hsl(228 18% 14%)";
        el.style.boxShadow = "0 2px 16px hsl(0 0% 0% / 0.25), inset 0 1px 0 hsl(220 20% 92% / 0.04)";
        el.style.transform = "translateY(0)";
        el.style.background = "linear-gradient(145deg, hsl(228 22% 8%) 0%, hsl(228 20% 10%) 100%)";
      }}
    >
      {/* Top accent line */}
      <div
        className="absolute top-0 left-0 right-0 h-[1.5px] rounded-t-2xl"
        style={{
          background: accent.gradientTop,
          transition: "opacity 0.28s ease",
        }}
      />

      {/* Subtle corner glow */}
      <div
        className="absolute top-0 right-0 pointer-events-none"
        style={{
          width: 100,
          height: 100,
          borderRadius: "0 16px 0 0",
          background: `radial-gradient(circle at top right, ${accent.glow} 0%, transparent 70%)`,
          opacity: 0.6,
        }}
      />

      {/* Header */}
      <div className="flex items-start justify-between relative z-10">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: accent.bg,
            border: `1px solid ${accent.border}`,
            boxShadow: `0 0 20px ${accent.glow}`,
          }}
        >
          <Icon size={19} style={{ color: accent.text }} strokeWidth={2} />
        </div>

        {/* Status badge */}
        <span
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide"
          style={{
            background: stat.bg,
            border: `1px solid ${stat.border}`,
            color: stat.color,
            letterSpacing: "0.06em",
          }}
        >
          {!isReady && <Clock size={8} strokeWidth={2.5} />}
          {stat.label}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 relative z-10">
        <h3
          className="font-bold text-sm mb-1.5 transition-colors duration-200"
          style={{ color: "hsl(220 15% 88%)" }}
        >
          {title}
        </h3>
        <p className="text-xs leading-relaxed" style={{ color: "hsl(220 10% 46%)" }}>
          {description}
        </p>
      </div>

      {/* Footer CTA */}
      <div
        className="flex items-center gap-1.5 text-xs font-semibold relative z-10"
        style={{
          color: isReady ? accent.text : "hsl(220 10% 35%)",
          transition: "color 0.2s ease",
        }}
      >
        {isReady ? "Open module" : "Coming soon"}
        <ArrowRight
          size={12}
          strokeWidth={2.5}
          className="transition-transform duration-200 group-hover:translate-x-1"
        />
      </div>
    </div>
  );

  if (!isReady) {
    return <div className="opacity-55">{card}</div>;
  }

  return (
    <Link to={to} className="block h-full">
      {card}
    </Link>
  );
}
