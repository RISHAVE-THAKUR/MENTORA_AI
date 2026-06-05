import { useRef, useEffect } from "react";
import * as THREE from "three";

interface AvatarProps {
  speaking: boolean;
  listening: boolean;
  thinking: boolean;
}

export function HolographicAvatar({ speaking, listening, thinking }: AvatarProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ speaking, listening, thinking });

  useEffect(() => {
    stateRef.current = { speaking, listening, thinking };
  }, [speaking, listening, thinking]);

  useEffect(() => {
    if (!mountRef.current) return;
    const currentMount = mountRef.current;
    const w = 320, h = 320;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.z = 6;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    currentMount.appendChild(renderer.domElement);

    // ─── Fluid AI Core (High Detail Sphere) ──────────────────────────────
    const geometry = new THREE.SphereGeometry(1.4, 64, 64);

    // Store original positions for vertex displacement
    const posAttribute = geometry.attributes.position;
    const originalPositions = new Float32Array(posAttribute.array);
    geometry.setAttribute('basePosition', new THREE.BufferAttribute(originalPositions, 3));

    // Custom Shader Material for Plasma/Fluid effect
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color1: { value: new THREE.Color("#6366f1") }, // Indigo
        color2: { value: new THREE.Color("#ec4899") }, // Pink/Rose
        stateIntensity: { value: 0.0 }, // 0: Idle, 1: Listening, 2: Thinking, 3: Speaking
      },
      vertexShader: `
        uniform float time;
        uniform float stateIntensity;
        attribute vec3 basePosition;
        varying vec2 vUv;
        varying float vNoise;

        // Simple 3D noise function approximation
        float hash(vec3 p) {
            p = fract(p * 0.3183099 + .1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float noise(in vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                           mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                       mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                           mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }

        void main() {
          vUv = uv;
          vec3 pos = basePosition;
          
          float speed = time * (1.0 + stateIntensity * 1.5);
          float noiseFreq = 1.5 + stateIntensity * 0.5;
          float noiseAmp = 0.15 + stateIntensity * 0.15;
          
          vec3 noisePos = vec3(pos.x * noiseFreq + speed, pos.y * noiseFreq + speed * 0.8, pos.z * noiseFreq);
          float n = noise(noisePos);
          vNoise = n;
          
          pos += normal * n * noiseAmp;
          
          // Pulse scale based on state
          float scale = 1.0 + sin(time * 3.0) * (0.02 + stateIntensity * 0.03);
          pos *= scale;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 color1;
        uniform vec3 color2;
        uniform float time;
        varying vec2 vUv;
        varying float vNoise;

        void main() {
          // Mix colors based on UV and noise to create swirling plasma
          float mixVal = vNoise + sin(vUv.x * 10.0 + time) * 0.2;
          vec3 finalColor = mix(color1, color2, mixVal);
          
          // Add rim lighting
          float rim = smoothstep(0.0, 1.0, 1.0 - vUv.y) * 0.5;
          finalColor += vec3(rim);
          
          gl_FragColor = vec4(finalColor, 0.85); // slight transparency
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      wireframe: false,
      side: THREE.DoubleSide
    });

    const orb = new THREE.Mesh(geometry, material);
    scene.add(orb);

    // ─── Inner Core ──────────────────────────────────────────────────────────
    const coreGeo = new THREE.SphereGeometry(0.8, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    scene.add(core);

    // ─── Outer Rings (Holo Tech aesthetic) ────────────────────────────────────
    const ringGeo = new THREE.TorusGeometry(1.9, 0.005, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.15 });
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI / 2.5;
    scene.add(ring1);

    const ring2 = ring1.clone();
    ring2.rotation.y = Math.PI / 2.5;
    scene.add(ring2);

    let time = 0;
    let reqId: number;
    let targetIntensity = 0;

    const animate = () => {
      reqId = requestAnimationFrame(animate);
      time += 0.015;

      const st = stateRef.current;

      // Update Uniforms
      material.uniforms.time.value = time;

      // Smoothly transition states
      let desiredIntensity = 0;
      const targetColor1 = new THREE.Color();
      const targetColor2 = new THREE.Color();

      if (st.listening) {
        desiredIntensity = 0.8;
        targetColor1.set("#10b981"); // Emerald
        targetColor2.set("#34d399"); // Light Emerald
        coreMat.color.set("#a7f3d0");
      } else if (st.thinking) {
        desiredIntensity = 0.5;
        targetColor1.set("#8b5cf6"); // Violet
        targetColor2.set("#d946ef"); // Fuchsia
        coreMat.color.set("#e879f9");
      } else if (st.speaking) {
        desiredIntensity = 1.0;
        targetColor1.set("#3b82f6"); // Blue
        targetColor2.set("#06b6d4"); // Cyan
        coreMat.color.set("#67e8f9");
      } else {
        // Idle
        desiredIntensity = 0.1;
        targetColor1.set("#6366f1"); // Indigo
        targetColor2.set("#a855f7"); // Purple
        coreMat.color.set("#c7d2fe");
      }

      targetIntensity += (desiredIntensity - targetIntensity) * 0.05;
      material.uniforms.stateIntensity.value = targetIntensity;

      material.uniforms.color1.value.lerp(targetColor1, 0.05);
      material.uniforms.color2.value.lerp(targetColor2, 0.05);

      // Rotations
      orb.rotation.y += 0.005 + targetIntensity * 0.02;
      orb.rotation.z += 0.002;

      ring1.rotation.z += 0.01 + targetIntensity * 0.01;
      ring1.rotation.x += 0.005;
      ring2.rotation.x -= 0.01 + targetIntensity * 0.01;

      // Core pulse
      const pulse = 1.0 + Math.sin(time * (5.0 + targetIntensity * 10.0)) * (0.05 + targetIntensity * 0.1);
      core.scale.setScalar(pulse);
      core.material.opacity = 0.5 + Math.sin(time * 3.0) * 0.2;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(reqId);
      geometry.dispose();
      material.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      if (currentMount && renderer.domElement.parentNode) {
        currentMount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  const stateLabel = speaking ? "Speaking" : listening ? "Listening" : thinking ? "Analyzing" : "Awaiting Input";
  const stateColor = speaking ? "#06b6d4" : listening ? "#10b981" : thinking ? "#d946ef" : "#a855f7";

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative" style={{ width: 320, height: 320 }}>
        {/* Deep Glow Backdrop */}
        <div className="absolute inset-0 rounded-full"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${stateColor}30 0%, transparent 70%)`,
            filter: "blur(40px)",
            transition: "all 0.8s ease",
          }} />

        {/* Canvas */}
        <div ref={mountRef} className="absolute inset-0" style={{ mixBlendMode: "screen" }} />

        {/* Advanced Tech Ring */}
        <div className="absolute inset-2 rounded-full border-[1px] border-dashed animate-[spin_30s_linear_infinite] opacity-30 mix-blend-overlay"
          style={{ borderColor: stateColor }} />
        <div className="absolute inset-8 rounded-full border-[1px] border-dotted animate-[spin_20s_linear_infinite_reverse] opacity-20 mix-blend-overlay"
          style={{ borderColor: stateColor }} />

        {/* State Badge */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full backdrop-blur-2xl border flex items-center gap-3 transition-all duration-500 shadow-2xl"
          style={{
            background: "rgba(15, 23, 42, 0.6)",
            borderColor: `${stateColor}50`,
            boxShadow: `0 10px 30px -10px ${stateColor}`
          }}>
          <div className="relative flex items-center justify-center">
            <div className={`w-2 h-2 rounded-full ${speaking || listening || thinking ? 'animate-ping absolute' : 'hidden'}`}
              style={{ backgroundColor: stateColor, opacity: 0.6 }} />
            <div className="w-2 h-2 rounded-full relative z-10"
              style={{ backgroundColor: stateColor }} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: stateColor }}>
            {stateLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
