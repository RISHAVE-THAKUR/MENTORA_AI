import { Compass } from "lucide-react";

export interface ChatMessage {
  id: string;
  role: "user" | "counselor";
  text: string;
  timestamp: Date;
}

export function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3 rounded-2xl rounded-tl-sm w-16"
      style={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 30% 18%)" }}>
      {[0, 1, 2].map(i => (
        <div key={i} className="w-1.5 h-1.5 rounded-full animate-bounce"
          style={{ background: "#c084fc", animationDelay: `${i * 0.15}s` }} />
      ))}
    </div>
  );
}

export function Bubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
      style={{ animation: "fadeInUp 0.3s ease" }}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-1"
          style={{ background: "linear-gradient(135deg, #c084fc, #f5c842)", boxShadow: "0 0 12px #c084fc40" }}>
          <Compass size={13} className="text-white" />
        </div>
      )}
      <div className={`max-w-[78%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
        isUser ? "rounded-tr-sm" : "rounded-tl-sm"
      }`} style={{
        background: isUser
          ? "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))"
          : "hsl(222 40% 11%)",
        border: isUser ? "none" : "1px solid hsl(222 30% 18%)",
        color: isUser ? "white" : "hsl(213 31% 85%)",
        boxShadow: isUser ? "0 4px 20px hsl(239 84% 60% / 0.3)" : "none",
      }}>
        {msg.text}
        <div className="text-[9px] mt-1 opacity-40">
          {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>
      {isUser && (
        <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-1"
          style={{ background: "hsl(239 84% 60%)", flexShrink: 0 }}>
          <span className="text-[10px] font-black text-white">U</span>
        </div>
      )}
    </div>
  );
}
