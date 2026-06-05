import { useAuth } from "@/react-app/lib/auth";
import { Sparkles, ArrowRight, Zap, BarChart2 } from "lucide-react";
import { Link } from "react-router";

export default function WelcomeHero() {
  const { user, profile } = useAuth();
  const name = profile?.name || user?.name;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const skills = ["React", "Python", "SQL", "AWS", "DSA"];

  return (
    <div
      className="relative overflow-hidden rounded-2xl mb-6 p-8"
      style={{
        background:
          "linear-gradient(145deg, hsl(230 28% 7%) 0%, hsl(245 30% 10%) 45%, hsl(345 25% 9%) 80%, hsl(230 28% 7%) 100%)",
        border: "1px solid hsl(245 30% 16%)",
        boxShadow:
          "0 8px 48px hsl(0 0% 0% / 0.4), inset 0 1px 0 hsl(220 20% 92% / 0.04), 0 0 80px hsl(245 85% 68% / 0.06)",
      }}
    >
      {/* Background orb — indigo */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: -100,
          right: -80,
          width: 340,
          height: 340,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, hsl(245 85% 68% / 0.14) 0%, transparent 65%)",
          animation: "orbDrift 14s ease-in-out infinite",
        }}
      />
      {/* Background orb — rose */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: -70,
          left: -50,
          width: 260,
          height: 260,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, hsl(345 85% 65% / 0.1) 0%, transparent 65%)",
          animation: "orbDrift 18s ease-in-out infinite reverse",
        }}
      />
      {/* Background orb — emerald small */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "40%",
          right: "30%",
          width: 140,
          height: 140,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, hsl(158 72% 52% / 0.07) 0%, transparent 65%)",
          animation: "orbDrift 22s ease-in-out infinite",
          animationDelay: "3s",
        }}
      />

      {/* Hex pattern */}
      <div className="absolute inset-0 hex-pattern opacity-30 pointer-events-none rounded-2xl" />

      <div className="relative z-10 flex items-start justify-between gap-8 flex-wrap">
        <div className="flex-1 min-w-0">
          {/* Badge */}
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold mb-5"
            style={{
              background: "linear-gradient(135deg, hsl(245 85% 68% / 0.12), hsl(345 85% 65% / 0.08))",
              border: "1px solid hsl(245 85% 68% / 0.28)",
              color: "hsl(245 85% 82%)",
              boxShadow: "0 0 16px hsl(245 85% 68% / 0.12)",
            }}
          >
            <Zap size={10} fill="currentColor" />
            AI-Powered Career Platform
          </div>

          {/* Headline */}
          <h1 className="text-2xl sm:text-3xl font-black leading-tight mb-2 tracking-tight">
            {name ? (
              <>
                {greeting},{" "}
                <span
                  style={{
                    background:
                      "linear-gradient(135deg, hsl(220 20% 96%) 0%, hsl(345 85% 78%) 50%, hsl(245 85% 80%) 100%)",
                    backgroundSize: "200% 200%",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    animation: "gradientShift 6s ease infinite",
                  }}
                >
                  {name.split(" ")[0]}
                </span>{" "}
                👋
              </>
            ) : (
              <>
                Welcome to{" "}
                <span
                  style={{
                    background:
                      "linear-gradient(135deg, hsl(245 85% 82%) 0%, hsl(345 85% 78%) 50%, hsl(158 72% 68%) 100%)",
                    backgroundSize: "200% 200%",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    animation: "gradientShift 5s ease infinite",
                  }}
                >
                  MENTORA AI
                </span>
              </>
            )}
          </h1>

          <p className="text-sm leading-relaxed max-w-md" style={{ color: "hsl(220 12% 56%)" }}>
            Your intelligent career copilot — practice interviews, build resumes,
            and forge your path, all powered by cutting-edge AI.
          </p>

          {/* Skill pills */}
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            {skills.map((skill, i) => (
              <span
                key={skill}
                className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                style={{
                  background: i % 3 === 0
                    ? "hsl(245 85% 68% / 0.08)"
                    : i % 3 === 1
                    ? "hsl(158 72% 52% / 0.08)"
                    : "hsl(345 85% 65% / 0.08)",
                  border: i % 3 === 0
                    ? "1px solid hsl(245 85% 68% / 0.2)"
                    : i % 3 === 1
                    ? "1px solid hsl(158 72% 52% / 0.2)"
                    : "1px solid hsl(345 85% 65% / 0.2)",
                  color: i % 3 === 0
                    ? "hsl(245 85% 80%)"
                    : i % 3 === 1
                    ? "hsl(158 72% 68%)"
                    : "hsl(345 85% 78%)",
                  letterSpacing: "0.04em",
                }}
              >
                {skill}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-3 mt-6 flex-wrap">
            <Link
              to="/interview"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all duration-250"
              style={{
                background: "linear-gradient(135deg, hsl(345 85% 62%), hsl(15 90% 60%))",
                boxShadow: "0 4px 22px hsl(345 85% 62% / 0.45), 0 1px 0 hsl(345 85% 80% / 0.2) inset",
                letterSpacing: "0.01em",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
                (e.currentTarget as HTMLElement).style.boxShadow =
                  "0 10px 36px hsl(345 85% 62% / 0.6), 0 1px 0 hsl(345 85% 80% / 0.2) inset";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                (e.currentTarget as HTMLElement).style.boxShadow =
                  "0 4px 22px hsl(345 85% 62% / 0.45), 0 1px 0 hsl(345 85% 80% / 0.2) inset";
              }}
            >
              <Sparkles size={15} />
              Start AI Interview
              <ArrowRight size={14} />
            </Link>

            <Link
              to="/copilot"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-250"
              style={{
                background: "hsl(228 22% 10%)",
                border: "1px solid hsl(245 85% 68% / 0.22)",
                color: "hsl(245 85% 80%)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "hsl(245 85% 68% / 0.4)";
                (e.currentTarget as HTMLElement).style.background = "hsl(245 85% 68% / 0.1)";
                (e.currentTarget as HTMLElement).style.transform = "translateY(-1px)";
                (e.currentTarget as HTMLElement).style.boxShadow = "0 4px 20px hsl(245 85% 68% / 0.15)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "hsl(245 85% 68% / 0.22)";
                (e.currentTarget as HTMLElement).style.background = "hsl(228 22% 10%)";
                (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                (e.currentTarget as HTMLElement).style.boxShadow = "none";
              }}
            >
              <BarChart2 size={14} />
              View Progress
            </Link>
          </div>
        </div>

        {/* Right decoration */}
        <div
          className="hidden sm:flex items-center justify-center flex-shrink-0"
          style={{ minWidth: 170, minHeight: 170, position: "relative" }}
        >
          {/* Rotating gradient ring */}
          <div
            style={{
              position: "absolute",
              width: 110,
              height: 110,
              borderRadius: "50%",
              background: "conic-gradient(from 0deg, hsl(245 85% 68% / 0.5), hsl(345 85% 65% / 0.5), hsl(158 72% 52% / 0.4), hsl(245 85% 68% / 0.5))",
              animation: "gradientRing 8s linear infinite",
              filter: "blur(1px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              width: 100,
              height: 100,
              borderRadius: "50%",
              background: "hsl(230 25% 7%)",
            }}
          />

          {/* Central orb */}
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 20,
              background: "linear-gradient(135deg, hsl(245 85% 62%) 0%, hsl(345 85% 60%) 50%, hsl(158 72% 48%) 100%)",
              backgroundSize: "200% 200%",
              animation: "avatarBreath 3.5s ease-in-out infinite, gradientShift 6s ease infinite",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow:
                "0 0 28px hsl(245 85% 68% / 0.55), 0 0 70px hsl(345 85% 65% / 0.2)",
              flexShrink: 0,
              zIndex: 1,
            }}
          >
            <Zap size={28} className="text-white" fill="white" />
          </div>

          {/* Floating skill chips */}
          {[
            { skill: "AI", x: 66, y: -48, color: "hsl(245 85% 68%)", bg: "hsl(245 85% 68% / 0.1)", border: "hsl(245 85% 68% / 0.25)" },
            { skill: "ML", x: -62, y: -30, color: "hsl(345 85% 78%)", bg: "hsl(345 85% 65% / 0.1)", border: "hsl(345 85% 65% / 0.25)" },
            { skill: "DSA", x: 60, y: 36, color: "hsl(158 72% 68%)", bg: "hsl(158 72% 52% / 0.1)", border: "hsl(158 72% 52% / 0.25)" },
            { skill: "AWS", x: -56, y: 48, color: "hsl(42 95% 72%)", bg: "hsl(42 95% 62% / 0.1)", border: "hsl(42 95% 62% / 0.25)" },
          ].map(({ skill, x, y, color, bg, border }, i) => (
            <div
              key={skill}
              style={{
                position: "absolute",
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
                transform: "translate(-50%, -50%)",
                padding: "3px 10px",
                borderRadius: 100,
                fontSize: 9,
                fontWeight: 800,
                background: bg,
                border: `1px solid ${border}`,
                color: color,
                letterSpacing: "0.06em",
                animation: `float ${3 + i * 0.45}s ease-in-out infinite`,
                animationDelay: `${i * 0.6}s`,
                whiteSpace: "nowrap",
                boxShadow: `0 0 10px ${border}`,
              }}
            >
              {skill}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
