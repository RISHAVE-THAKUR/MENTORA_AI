import { useState, useRef, useEffect } from "react";
import { AlertCircle, Scan, Brain } from "lucide-react";
import * as faceapi from "@vladmandic/face-api";

interface FaceCamProps {
  active: boolean;
}

export function FaceCam({ active }: FaceCamProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streaming, setStreaming] = useState(false);
  const [expression, setExpression] = useState<"Confident" | "Neutral" | "Nervous">("Neutral");
  const [error, setError] = useState("");
  const trackRef = useRef<MediaStreamTrack | null>(null);

  useEffect(() => {
    if (!active) {
      trackRef.current?.stop();
      setStreaming(false);
      return;
    }

    let mounted = true;
    let expressionInterval: NodeJS.Timeout;

    const loadModelsAndStart = async () => {
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
        await faceapi.nets.faceExpressionNet.loadFromUri('/models');

        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360, facingMode: "user" } });
        if (!mounted || !videoRef.current) { stream.getTracks().forEach(t => t.stop()); return; }
        
        videoRef.current.srcObject = stream;
        trackRef.current = stream.getVideoTracks()[0];
        setStreaming(true);
        setError("");

        expressionInterval = setInterval(async () => {
          try {
            if (!mounted || !videoRef.current || videoRef.current.paused || videoRef.current.ended) return;
            
            const detection = await faceapi.detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions()).withFaceExpressions();
            if (detection && detection.expressions) {
              const expressions = detection.expressions;
              const keys = Object.keys(expressions) as Array<keyof faceapi.FaceExpressions>;
              if (keys.length > 0) {
                const maxExpr = keys.reduce((a, b) => expressions[a] > expressions[b] ? a : b);
                
                if (maxExpr === 'happy' || maxExpr === 'surprised') setExpression("Confident");
                else if (maxExpr === 'fearful' || maxExpr === 'sad' || maxExpr === 'angry' || maxExpr === 'disgusted') setExpression("Nervous");
                else setExpression("Neutral");
              }
            }
          } catch (intervalErr) {
            console.error("FaceCam detection error:", intervalErr);
          }
        }, 1000);

      } catch (e: unknown) {
        console.error("FaceCam initialization error:", e);
        if (mounted) {
          const msg = e instanceof Error ? e.message : String(e);
          setError(msg.includes("NotAllowedError") ? "Access Denied" : msg.substring(0, 20));
        }
      }
    };

    loadModelsAndStart();

    return () => {
      mounted = false;
      trackRef.current?.stop();
      if (expressionInterval) clearInterval(expressionInterval);
    };
  }, [active]);

  if (!active) {
    return (
      <div className="relative rounded-2xl overflow-hidden group flex flex-col items-center justify-center bg-black/50 border border-white/5"
        style={{ width: 180, height: 135 }}>
        <Scan size={24} className="text-white/20 mb-2" />
        <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest text-center px-2">Camera Disabled<br/><span className="text-[8px]">Start Session to Activate</span></span>
      </div>
    );
  }
  const exprColor = expression === "Confident" ? "#34d399" : expression === "Nervous" ? "#f87171" : "#6a88ff";

  return (
    <div className="relative rounded-2xl overflow-hidden group"
      style={{ 
        width: 180, height: 135, 
        border: `1px solid ${streaming ? 'rgba(106, 136, 255, 0.2)' : 'rgba(255,255,255,0.1)'}`,
        background: "black",
        boxShadow: streaming ? "0 8px 32px rgba(0,0,0,0.4)" : "none"
      }}>
      
      {error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/50">
          <AlertCircle size={20} className="text-rose-500" />
          <span className="text-[10px] font-bold text-rose-400 uppercase tracking-tight">{error}</span>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1] opacity-80"
            style={{ display: streaming ? "block" : "none" }}
          />
          
          {/* Scanning Line Effect */}
          {streaming && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="w-full h-[1px] bg-sky-400/30 absolute top-0 animate-[scan_3s_linear_infinite]"
                style={{ boxShadow: "0 0 10px #38bdf8" }} />
              <style>{`
                @keyframes scan {
                  0% { top: 0% }
                  100% { top: 100% }
                }
              `}</style>
            </div>
          )}

          {!streaming && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900">
               <div className="w-6 h-6 rounded-full border-2 border-sky-500/20 border-t-sky-500 animate-spin" />
               <span className="text-[9px] font-bold text-sky-400/50 uppercase">Syncing...</span>
            </div>
          )}

          {/* HUD Elements */}
          {streaming && (
            <>
              <div className="absolute top-2 left-2 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-[8px] font-black text-white/50 uppercase tracking-widest">Live Feed</span>
              </div>
              
              <div className="absolute top-2 right-2 opacity-40">
                 <Scan size={12} className="text-sky-400" />
              </div>

              {/* Expression HUD */}
              <div className="absolute bottom-2 left-2 right-2 px-2 py-1.5 rounded-lg backdrop-blur-md border border-white/5 flex items-center justify-between"
                style={{ background: "rgba(0,0,0,0.6)" }}>
                <div className="flex items-center gap-1.5">
                   <Brain size={10} style={{ color: exprColor }} />
                   <span className="text-[9px] font-bold uppercase" style={{ color: exprColor }}>{expression}</span>
                </div>
                <div className="flex gap-0.5">
                   {[1,2,3].map(i => (
                     <div key={i} className={`w-0.5 h-2 rounded-full ${i <= (expression === 'Confident' ? 3 : expression === 'Neutral' ? 2 : 1) ? 'bg-sky-400' : 'bg-white/10'}`} />
                   ))}
                </div>
              </div>

              {/* Corner Brackets */}
              <div className="absolute inset-0 pointer-events-none border-[1px] border-white/5 group-hover:border-white/10 transition-colors" />
            </>
          )}
        </>
      )}
    </div>
  );
}
