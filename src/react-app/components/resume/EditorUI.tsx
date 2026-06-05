import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export function Section({ title, icon: Icon, color, children, defaultOpen = true }: {
  title: string; icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  color: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ background: "hsl(222 40% 8%)", border: "1px solid hsl(222 30% 16%)", borderRadius: 14 }}>
      <button
        className="w-full flex items-center justify-between p-4 text-left"
        onClick={() => setOpen(o => !o)}
      >
        <span className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Icon size={15} style={{ color }} />
          {title}
        </span>
        {open ? <ChevronUp size={14} className="text-muted-foreground" /> : <ChevronDown size={14} className="text-muted-foreground" />}
      </button>
      {open && <div className="px-4 pb-4 space-y-3">{children}</div>}
    </div>
  );
}

export const inp = "w-full px-3 py-2 text-xs rounded-lg outline-none text-foreground bg-black/25 border border-white/10 focus:border-white/25 transition-colors placeholder:text-muted-foreground";
export const ta = `${inp} resize-none font-mono`;
