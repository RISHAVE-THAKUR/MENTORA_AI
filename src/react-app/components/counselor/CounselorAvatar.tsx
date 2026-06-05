import { useRef, useEffect } from "react";

interface AvatarProps { speaking: boolean; listening: boolean; idle: boolean; }

export function CounselorAvatar({ speaking, listening, idle }: AvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ speaking, listening, idle });
  const rafRef = useRef<number>(0);

  useEffect(() => { stateRef.current = { speaking, listening, idle }; }, [speaking, listening, idle]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const gl = canvas.getContext("webgl"); if (!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 200 * dpr; canvas.height = 200 * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);

    const vsSource = `attribute vec2 aPos; void main(){gl_Position=vec4(aPos,0.0,1.0);}`;
    const fsSource = `
      precision highp float;
      uniform vec2 uRes; uniform float uTime;
      uniform float uSpeak; uniform float uListen; uniform float uIdle;
      #define PI 3.14159265
      #define TAU 6.28318530

      float sdEllipse(vec2 p,vec2 r){float k1=length(p/r);float k2=length(p/(r*r));return k1*(k1-1.0)/k2;}
      float sdRoundRect(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}

      vec3 palette(float t){
        vec3 a=vec3(0.5,0.5,0.5),b=vec3(0.5,0.5,0.5),c=vec3(1.,1.,1.),d=vec3(0.58,0.76,0.92);
        return a+b*cos(TAU*(c*t+d));
      }

      void main(){
        vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y);
        float t=uTime;
        vec3 col=vec3(0.);

        // Counselor color = warm amber-gold
        vec3 cMain=uSpeak>0.5?vec3(1.0,0.75,0.3):uListen>0.5?vec3(0.3,0.9,0.65):vec3(0.85,0.6,1.0);

        // Outer rings
        for(int i=0;i<3;i++){
          float fi=float(i);
          float r=0.68+fi*0.1;
          float d=abs(length(uv)-r-0.01*sin(t*(0.4+fi*0.2)+fi));
          float ring=smoothstep(0.007,0.,d-0.004);
          col+=cMain*ring*(0.12-fi*0.03);
        }

        // Head
        vec2 hUV=uv-vec2(0.,0.04);
        float breathe=0.007*sin(t*1.1);
        float hD=sdEllipse(hUV,vec2(0.27+breathe,0.33+breathe));
        float hMask=smoothstep(0.006,-0.006,hD);
        col+=hMask*(vec3(0.05,0.03,0.1)+cMain*0.08);
        col+=cMain*smoothstep(0.02,0.,abs(hD))*0.7;

        // Eyes - warmer
        float blinkT=sin(t*0.35)>0.96?0.0:1.0;
        vec2 lE=hUV-vec2(-0.1,0.08); vec2 rE=hUV-vec2(0.1,0.08);
        vec2 eS=vec2(0.052,0.038*blinkT);
        float eyes=smoothstep(0.004,-0.004,sdEllipse(lE,eS))+smoothstep(0.004,-0.004,sdEllipse(rE,eS));
        col+=eyes*(cMain*0.9+0.3);
        col+=cMain*0.3*exp(-14.*length(lE)*length(lE));
        col+=cMain*0.3*exp(-14.*length(rE)*length(rE));

        // Smile (counselor is friendly)
        float smileR=0.13;
        vec2 smileC=hUV-vec2(0.,-0.1);
        // Draw a curved smile arc
        float ang=atan(smileC.y,smileC.x);
        float smileD=abs(length(smileC)-smileR)-0.007;
        float smileArc=step(ang,-0.2)*step(-PI+0.2,ang); // bottom arc only
        float smile=smoothstep(0.006,0.,smileD)*smileArc;
        col+=cMain*smile*0.6;

        // Mouth open when speaking
        if(uSpeak>0.5){
          float mO=0.04+0.035*abs(sin(t*6.5));
          float mD=sdEllipse(hUV-vec2(0.,-0.13),vec2(0.09,mO+0.006));
          col+=cMain*smoothstep(0.005,-0.005,mD)*0.8;
          // Sound waves
          for(int i=0;i<4;i++){
            float fi=float(i);
            float wr=0.35+fi*0.06+0.02*sin(t*5.+fi);
            float wd=abs(length(uv)-wr)-0.003;
            float alpha=(1.-fi/4.)*0.3*abs(sin(t*4.+fi));
            col+=vec3(1.0,0.75,0.3)*smoothstep(0.005,0.,wd)*alpha;
          }
        }

        // Listening ripples
        if(uListen>0.5){
          for(int i=0;i<3;i++){
            float fi=float(i);
            float pT=fract(t*0.7+fi/3.);
            float pR=0.28+pT*0.5;
            float pA=(1.-pT)*0.4;
            col+=vec3(0.3,0.9,0.65)*smoothstep(0.006,-0.006,abs(length(uv)-pR)-0.004)*pA;
          }
        }

        // Idle sparkles
        if(uIdle>0.5){
          for(int i=0;i<6;i++){
            float fi=float(i);
            float a=fi/6.*TAU+t*0.5;
            float r2=0.52+0.05*sin(t*1.5+fi);
            vec2 pPos=vec2(cos(a),sin(a))*r2;
            float pD=length(uv-pPos)-0.012;
            col+=palette(fi/6.+t*0.15)*smoothstep(0.006,-0.006,pD)*0.6;
          }
        }

        // Collar & neck
        float nD=sdRoundRect(hUV-vec2(0.,-0.35),vec2(0.07,0.04),0.03);
        col+=smoothstep(0.006,-0.006,nD)*(vec3(0.05,0.03,0.1)+cMain*0.18);
        col+=cMain*smoothstep(0.014,0.,abs(nD))*0.45;

        // Glow bars on collar
        for(int i=0;i<3;i++){
          float fi=float(i);
          float bx=(fi-1.)*0.055;
          float bd=sdRoundRect(hUV-vec2(bx,-0.35),vec2(0.012,0.007),0.004);
          col+=palette(fi/3.+t*0.25)*smoothstep(0.003,-0.003,bd)*0.75;
        }

        float bg=exp(-length(uv)*1.9);
        col+=cMain*bg*0.07;
        col*=0.95+0.05*sin(gl_FragCoord.y*180.+t*2.);
        col*=1.-0.3*length(uv);
        col=col/(col+0.5);
        col=pow(max(col,0.),vec3(0.45));
        gl_FragColor=vec4(col,1.);
      }
    `;

    function mkShader(src: string, type: number) {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src); gl!.compileShader(s); return s;
    }
    const prog = gl.createProgram()!;
    gl.attachShader(prog, mkShader(vsSource, gl.VERTEX_SHADER));
    gl.attachShader(prog, mkShader(fsSource, gl.FRAGMENT_SHADER));
    gl.linkProgram(prog); gl.useProgram(prog);

    const buf = gl!.createBuffer();
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl!.STATIC_DRAW);
    const aPos = gl!.getAttribLocation(prog, "aPos");
    gl!.enableVertexAttribArray(aPos);
    gl!.vertexAttribPointer(aPos, 2, gl!.FLOAT, false, 0, 0);

    const uRes = gl!.getUniformLocation(prog, "uRes");
    const uTime = gl!.getUniformLocation(prog, "uTime");
    const uSpeak = gl!.getUniformLocation(prog, "uSpeak");
    const uListen = gl!.getUniformLocation(prog, "uListen");
    const uIdle = gl!.getUniformLocation(prog, "uIdle");
    gl!.uniform2f(uRes, canvas.width, canvas.height);

    const t0 = performance.now();
    function render() {
      if (!gl) return;
      gl.uniform1f(uTime, (performance.now() - t0) / 1000);
      gl.uniform1f(uSpeak, stateRef.current.speaking ? 1 : 0);
      gl.uniform1f(uListen, stateRef.current.listening ? 1 : 0);
      gl.uniform1f(uIdle, stateRef.current.idle ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      rafRef.current = requestAnimationFrame(render);
    }
    render();

    return () => { cancelAnimationFrame(rafRef.current); };
  }, []);

  const stateColor = speaking ? "#f5c842" : listening ? "#34d399" : "#c084fc";
  const stateLabel = speaking ? "Advising..." : listening ? "Listening..." : "Ready to help";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: 200, height: 200 }}>
        <div className="absolute inset-0 rounded-full"
          style={{ background: `radial-gradient(circle, ${stateColor}22 0%, transparent 70%)`, filter: "blur(12px)", transition: "all 0.5s" }} />
        <canvas ref={canvasRef} style={{ width: 200, height: 200, borderRadius: "50%", display: "block" }} />
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider backdrop-blur-sm"
          style={{ background: `${stateColor}18`, border: `1px solid ${stateColor}50`, color: stateColor, transition: "all 0.4s" }}>
          {stateLabel}
        </div>
      </div>
    </div>
  );
}
