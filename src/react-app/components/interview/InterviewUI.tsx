import { Sparkles, type LucideIcon } from "lucide-react";

export function ScoreRing({ value, max = 10, size = 84, label }: { value: number; max?: number; size?: number; label?: string }) {
  const r = size / 2 - 6;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / max) * circ;
  const color = value >= 8 ? "#34d399" : value >= 6 ? "#6a88ff" : value >= 4 ? "#fbbf24" : "#f87171";
  
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        {/* Glow behind */}
        <div className="absolute inset-2 rounded-full" style={{ background: color, opacity: 0.1, filter: "blur(12px)" }} />
        
        <svg className="absolute inset-0 -rotate-90" viewBox={`0 0 ${size} ${size}`}>
          {/* Outer Ring */}
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
          {/* Progress Ring */}
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="4"
            strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
            style={{ 
              transition: "stroke-dashoffset 1.5s cubic-bezier(0.16, 1, 0.3, 1)", 
              filter: `drop-shadow(0 0 8px ${color}80)` 
            }} />
        </svg>
        <div className="text-center z-10">
          <span className="text-xl font-black tracking-tight" style={{ color }}>{value}</span>
          <span className="text-[10px] text-white/30 block -mt-1 font-bold">/{max}</span>
        </div>
      </div>
      {label && <p className="text-[10px] font-black uppercase tracking-[0.1em] text-white/40">{label}</p>}
    </div>
  );
}

export function MiniBar({ label, value }: { label: string; value: number }) {
  const color = value >= 8 ? "#34d399" : value >= 6 ? "#6366f1" : value >= 4 ? "#fbbf24" : "#f87171";
  return (
    <div className="w-full flex flex-col gap-1.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[10px] font-bold text-white/50 uppercase tracking-wider">{label}</span>
        <span className="text-[10px] font-black" style={{ color }}>{value * 10}%</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden bg-white/5 border border-white/5">
        <div className="h-full rounded-full transition-all duration-1000 cubic-bezier(0.16, 1, 0.3, 1)"
          style={{ 
            width: `${(value / 10) * 100}%`, 
            background: `linear-gradient(90deg, ${color}cc, ${color})`,
            boxShadow: `0 0 10px ${color}40` 
          }} />
      </div>
    </div>
  );
}

export function LiveWaveform({ levels, active = true }: { levels: number[], active?: boolean }) {
  return (
    <div className="flex items-center gap-[3px] h-14" aria-hidden>
      {levels.map((level, i) => (
        <div key={i} className="w-[3px] rounded-full transition-all duration-75"
          style={{
            height: active ? `${Math.max(12, level * 100)}%` : '12%',
            background: active ? `linear-gradient(to top, #6366f1, #c084fc)` : 'rgba(255,255,255,0.1)',
            boxShadow: active && level > 0.4 ? "0 0 10px rgba(99, 102, 241, 0.4)" : "none",
            opacity: active ? 0.8 : 0.2,
          }} />
      ))}
    </div>
  );
}

export function InsightCard({ title, items, icon: Icon = Sparkles, color = "#6a88ff" }: { title: string; items: string[]; icon?: LucideIcon; color?: string }) {
  return (
    <div className="rounded-2xl p-4 bg-white/[0.03] border border-white/5 space-y-3">
      <div className="flex items-center gap-2">
         <div className="p-1.5 rounded-lg" style={{ background: `${color}15`, color }}>
           <Icon size={14} />
         </div>
         <h4 className="text-xs font-black uppercase tracking-wider text-white/80">{title}</h4>
      </div>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-xs leading-relaxed text-white/60">
            <span className="mt-1.5 w-1 h-1 rounded-full shrink-0" style={{ background: color }} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
