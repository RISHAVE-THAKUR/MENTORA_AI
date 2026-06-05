import { Zap, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { type AtsResult } from "@/react-app/lib/resume";

export function AtsPanel({ result }: { result: AtsResult }) {
  const color = result.score >= 80 ? "#34d399" : result.score >= 60 ? "#6a88ff" : result.score >= 40 ? "#fbbf24" : "#f87171";
  const label = result.score >= 80 ? "ATS Ready ✓" : result.score >= 60 ? "Good Match" : result.score >= 40 ? "Needs Work" : "Low Match";
  const circ = 2 * Math.PI * 52;

  return (
    <div style={{ background: "hsl(222 40% 8%)", border: "1px solid hsl(222 30% 16%)", borderRadius: 14, padding: 20 }}>
      <div className="flex items-center gap-2 mb-4">
        <Zap size={14} style={{ color: "#fbbf24" }} />
        <span className="text-xs font-bold uppercase tracking-wider text-foreground">Live ATS Score</span>
      </div>

      {/* Circular gauge */}
      <div className="flex items-center gap-5 mb-5">
        <div className="relative flex-shrink-0" style={{ width: 120, height: 120 }}>
          <svg className="-rotate-90" viewBox="0 0 120 120" style={{ width: 120, height: 120 }}>
            <circle cx="60" cy="60" r="52" fill="none" stroke="hsl(222 40% 14%)" strokeWidth="9" />
            <circle cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="9"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - result.score / 100)}
              strokeLinecap="round"
              style={{ transition: "stroke-dashoffset 0.8s ease", filter: `drop-shadow(0 0 6px ${color}60)` }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-black" style={{ color }}>{result.score}</span>
            <span className="text-[10px] text-muted-foreground">/ 100</span>
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="text-sm font-bold" style={{ color }}>{label}</div>
          {result.breakdown.map(b => (
            <div key={b.label}>
              <div className="flex items-center justify-between text-[10px] mb-0.5">
                <span className="text-muted-foreground">{b.label}</span>
                <span className="font-bold" style={{ color: b.score / b.max >= 0.8 ? "#34d399" : b.score / b.max >= 0.5 ? "#6a88ff" : "#fbbf24" }}>
                  {b.score}/{b.max}
                </span>
              </div>
              <div className="h-1 rounded-full" style={{ background: "hsl(222 40% 14%)" }}>
                <div className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(b.score / b.max) * 100}%`,
                    background: b.score / b.max >= 0.8 ? "#34d399" : b.score / b.max >= 0.5 ? "#6a88ff" : "#fbbf24",
                  }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Keywords */}
      {result.keywords.length > 0 && (
        <div className="mb-3">
          <p className="text-[10px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1" style={{ color: "#34d399" }}>
            <CheckCircle2 size={10} /> Found Keywords ({result.keywords.length})
          </p>
          <div className="flex flex-wrap gap-1">
            {result.keywords.slice(0, 12).map(k => (
              <span key={k} className="px-1.5 py-0.5 rounded text-[9px] font-medium"
                style={{ background: "#34d39915", border: "1px solid #34d39930", color: "#34d399" }}>{k}</span>
            ))}
          </div>
        </div>
      )}

      {/* Missing */}
      {result.missing.length > 0 && (
        <div className="mb-3">
          <p className="text-[10px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1" style={{ color: "#f87171" }}>
            <XCircle size={10} /> Add These Keywords ({result.missing.length})
          </p>
          <div className="flex flex-wrap gap-1">
            {result.missing.slice(0, 8).map(k => (
              <span key={k} className="px-1.5 py-0.5 rounded text-[9px] font-medium"
                style={{ background: "#f8717115", border: "1px solid #f8717130", color: "#f87171" }}>{k}</span>
            ))}
          </div>
        </div>
      )}

      {/* Tips */}
      {result.tips.length > 0 && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "#6a88ff" }}>💡 Quick Wins</p>
          <ul className="space-y-1">
            {result.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-1.5 text-[10px] text-muted-foreground">
                <span style={{ color: "#6a88ff" }}>→</span> {tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="mt-3 space-y-1">
          {result.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-1.5 text-[10px] rounded p-1.5"
              style={{ background: "#fbbf2410", color: "#fbbf24" }}>
              <AlertCircle size={10} className="flex-shrink-0 mt-0.5" /> {w}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
