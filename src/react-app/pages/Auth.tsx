import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { useAuth } from "@/react-app/lib/auth";
import { useTheme } from "@/react-app/lib/theme";
import {
  Eye, EyeOff, Mail, Lock, User, ArrowRight,
  Sparkles, BrainCircuit, CheckCircle2,
  AlertCircle, Zap, Shield, Star, Sun, Moon,
  Rocket, Target, TrendingUp,
} from "lucide-react";

type AuthMode = "login" | "signup";

export default function AuthPage() {
  const navigate = useNavigate();
  const { login, signup, verifyCode } = useAuth();

  const { theme, toggleTheme } = useTheme();

  const [mode, setMode] = useState<AuthMode>("login");
  const [phase, setPhase] = useState<"form" | "verify">("form");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [otp, setOtp] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const switchMode = (m: AuthMode) => {
    setMode(m);
    setError("");
    setSuccess("");
    setPhase("form");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (mode === "login") {
        const res = await login(email, password);
        if (res.success) {
          setSuccess("Welcome back! Redirecting…");
          setTimeout(() => navigate("/profile"), 800);
        } else {
          setError(res.error || "Login failed.");
        }
      } else {
        if (!name.trim()) { setError("Please enter your name."); setLoading(false); return; }
        if (password.length < 6) { setError("Password must be at least 6 characters."); setLoading(false); return; }
        const res = await signup(name, email, password);
        if (res.success) {
          setSuccess("Account created! Please verify your email.");
          setPhase("verify");
        } else {
          setError(res.error || "Signup failed.");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) { setError("Please enter a 6-digit code."); return; }
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await verifyCode(email, otp);
      if (res.success) {
        setSuccess("Email verified! Welcome to Mentora AI.");
        setTimeout(() => navigate("/profile"), 800);
      } else {
        setError(res.error || "Verification failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: Rocket, text: "AI-Powered Career Guidance", color: "rose" },
    { icon: Target, text: "Real-time Interview Coaching", color: "indigo" },
    { icon: Shield, text: "Smart Resume Analysis", color: "emerald" },
    { icon: TrendingUp, text: "Personalized Study Plans", color: "gold" },
  ];

  const isLight = theme === "light";

  return (
    <div className="auth-root">
      {/* Theme toggle floating button */}
      <button
        onClick={toggleTheme}
        className="auth-theme-toggle"
        aria-label="Toggle theme"
        title={isLight ? "Dark mode" : "Light mode"}
      >
        {isLight ? <Moon size={16} /> : <Sun size={16} />}
      </button>

      {/* Animated background orbs */}
      <div className="auth-orbs" aria-hidden="true">
        <div className="auth-orb orb-1" />
        <div className="auth-orb orb-2" />
        <div className="auth-orb orb-3" />
        <div className="auth-mesh" />
      </div>

      <div className="auth-wrap">
        {/* ── LEFT PANEL ── */}
        <div className="auth-left">
          {/* Brand */}
          <div className="auth-brand">
            <div className="auth-brand-icon">
              <BrainCircuit size={26} />
            </div>
            <div>
              <h1 className="auth-brand-name">Mentora AI</h1>
              <p className="auth-brand-sub">Your Intelligent Career Copilot</p>
            </div>
          </div>

          {/* Headline */}
          <div className="auth-hero">
            <div className="auth-hero-badge">
              <Zap size={11} fill="currentColor" />
              <span>Powered by Google Gemini</span>
            </div>
            <h2 className="auth-hero-title">
              Shape your future<br />
              <span className="auth-shimmer-text">with AI precision</span>
            </h2>
            <p className="auth-hero-desc">
              Join thousands of professionals using Mentora AI to navigate their career with personalized AI guidance.
            </p>
          </div>

          {/* Feature list */}
          <div className="auth-features">
            {features.map(({ icon: Icon, text, color }) => (
              <div key={text} className={`auth-feature-item af-${color}`}>
                <div className="auth-feature-dot" />
                <div className={`auth-feature-icon afi-${color}`}>
                  <Icon size={14} />
                </div>
                <span className="auth-feature-text">{text}</span>
              </div>
            ))}
          </div>

          {/* Testimonial */}
          <div className="auth-testimonial">
            <div className="auth-stars">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={13} fill="currentColor" />
              ))}
              <span className="auth-rating">4.9/5</span>
            </div>
            <p className="auth-quote">
              "Mentora AI transformed my career switch into a structured, achievable journey. I landed my dream role in 3 months."
            </p>
            <div className="auth-author">
              <div className="auth-author-avatar">PS</div>
              <div>
                <p className="auth-author-name">Priya S.</p>
                <p className="auth-author-role">Software Engineer at Google</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL — FORM ── */}
        <div className="auth-right">
          <div className="auth-card">
            {/* Glow accent */}
            <div className="auth-card-glow" aria-hidden="true" />

            {/* Mode tabs */}
            <div className="auth-tabs">
              <button
                type="button"
                id="tab-signin"
                className={`auth-tab ${mode === "login" ? "auth-tab-active" : ""}`}
                onClick={() => switchMode("login")}
              >
                Sign In
              </button>
              <button
                type="button"
                id="tab-signup"
                className={`auth-tab ${mode === "signup" ? "auth-tab-active" : ""}`}
                onClick={() => switchMode("signup")}
              >
                Create Account
              </button>
              <div
                className="auth-tab-slider"
                style={{ transform: mode === "signup" ? "translateX(100%)" : "translateX(0%)" }}
              />
            </div>

            {/* Form body */}
            <div className="auth-body">
              {phase === "form" ? (
                <>
                  <div className="auth-form-header">
                    <h2 className="auth-form-title">
                      {mode === "login" ? "Welcome back 👋" : "Start your journey 🚀"}
                    </h2>
                    <p className="auth-form-sub">
                      {mode === "login"
                        ? "Sign in to continue your career journey with Mentora AI"
                        : "Create your free account and unlock AI-powered career tools"}
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="auth-form" noValidate>
                    {mode === "signup" && (
                      <div className="auth-field" key="name-field">
                        <label htmlFor="auth-name" className="auth-label">Full Name</label>
                        <div className="auth-input-wrap">
                          <User size={16} className="auth-icon" />
                          <input
                            id="auth-name"
                            type="text"
                            className="auth-input"
                            placeholder="John Doe"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                            autoComplete="name"
                          />
                        </div>
                      </div>
                    )}

                    <div className="auth-field">
                      <label htmlFor="auth-email" className="auth-label">Email Address</label>
                      <div className="auth-input-wrap">
                        <Mail size={16} className="auth-icon" />
                        <input
                          id="auth-email"
                          type="email"
                          className="auth-input"
                          placeholder="you@example.com"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          required
                          autoComplete="email"
                        />
                      </div>
                    </div>

                    <div className="auth-field">
                      <div className="auth-label-row">
                        <label htmlFor="auth-password" className="auth-label">Password</label>
                        {mode === "signup" && <span className="auth-hint">Min. 6 characters</span>}
                      </div>
                      <div className="auth-input-wrap">
                        <Lock size={16} className="auth-icon" />
                        <input
                          id="auth-password"
                          type={showPassword ? "text" : "password"}
                          className="auth-input auth-input-pr"
                          placeholder="••••••••"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          required
                          autoComplete={mode === "login" ? "current-password" : "new-password"}
                        />
                        <button
                          type="button"
                          id="toggle-password"
                          className="auth-eye"
                          onClick={() => setShowPassword(p => !p)}
                          tabIndex={-1}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {error && (
                      <div className="auth-alert auth-alert-err" role="alert">
                        <AlertCircle size={15} />
                        <span>{error}</span>
                      </div>
                    )}

                    {success && (
                      <div className="auth-alert auth-alert-ok" role="status">
                        <CheckCircle2 size={15} />
                        <span>{success}</span>
                      </div>
                    )}

                    <button
                      id="auth-submit"
                      type="submit"
                      className="auth-submit"
                      disabled={loading}
                    >
                      {loading ? (
                        <span className="auth-spinner" />
                      ) : (
                        <>
                          <Sparkles size={16} />
                          {mode === "login" ? "Sign In to Mentora AI" : "Create My Account"}
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>

                  <p className="auth-switch">
                    {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
                    <button
                      type="button"
                      className="auth-switch-btn"
                      onClick={() => switchMode(mode === "login" ? "signup" : "login")}
                    >
                      {mode === "login" ? "Create one free" : "Sign in"}
                    </button>
                  </p>
                </>
              ) : (
                <>
                  <div className="auth-form-header">
                    <h2 className="auth-form-title">Verify your email 📧</h2>
                    <p className="auth-form-sub">
                      We've sent a 6-digit verification code to <strong>{email}</strong>. Please enter it below to activate your account.
                    </p>
                  </div>

                  <form onSubmit={handleVerify} className="auth-form" noValidate>
                    <div className="auth-field">
                      <label htmlFor="auth-otp" className="auth-label">Verification Code</label>
                      <div className="auth-input-wrap">
                        <Shield size={16} className="auth-icon" />
                        <input
                          id="auth-otp"
                          type="text"
                          className="auth-input"
                          placeholder="123456"
                          value={otp}
                          onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          required
                          maxLength={6}
                          style={{ letterSpacing: "0.5em", fontWeight: "bold", textAlign: "center", paddingLeft: 12 }}
                        />
                      </div>
                    </div>

                    {error && (
                      <div className="auth-alert auth-alert-err" role="alert">
                        <AlertCircle size={15} />
                        <span>{error}</span>
                      </div>
                    )}

                    {success && (
                      <div className="auth-alert auth-alert-ok" role="status">
                        <CheckCircle2 size={15} />
                        <span>{success}</span>
                      </div>
                    )}

                    <button
                      id="verify-submit"
                      type="submit"
                      className="auth-submit"
                      disabled={loading || otp.length !== 6}
                    >
                      {loading ? (
                        <span className="auth-spinner" />
                      ) : (
                        <>
                          <CheckCircle2 size={16} />
                          Verify & Complete Signup
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="mt-6 flex flex-col gap-3">
                    <button
                      type="button"
                      className="auth-switch-btn text-xs"
                      onClick={() => {
                        setPhase("form");
                        setSuccess("");
                        setError("");
                      }}
                    >
                      Back to sign up
                    </button>
                    <p className="text-[11px] text-muted-foreground text-center">
                      Tip: For this demo, the code is <code className="bg-muted px-1 rounded">123456</code>
                    </p>
                  </div>
                </>
              )}

              <div className="auth-sep">
                <span>or</span>
              </div>

              <Link to="/" id="browse-guest" className="auth-guest">
                Browse Mentora AI without signing in
              </Link>
            </div>
          </div>

          {/* Trust badges */}
          <div className="auth-trust">
            <div className="auth-trust-item">
              <Shield size={12} />
              <span>Secure & Private</span>
            </div>
            <div className="auth-trust-dot" />
            <div className="auth-trust-item">
              <Zap size={12} />
              <span>AI-Powered</span>
            </div>
            <div className="auth-trust-dot" />
            <div className="auth-trust-item">
              <Star size={12} />
              <span>Free to Start</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        /* ── Auth Root ── */
        .auth-root {
          min-height: 100vh;
          display: flex;
          align-items: stretch;
          position: relative;
          overflow: hidden;
          background: hsl(var(--background));
          font-family: 'Plus Jakarta Sans', 'Space Grotesk', system-ui, sans-serif;
        }

        /* ── Theme toggle ── */
        .auth-theme-toggle {
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 100;
          width: 38px;
          height: 38px;
          border-radius: 12px;
          background: hsl(var(--card));
          border: 1px solid hsl(var(--border));
          color: hsl(var(--muted-foreground));
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 4px 16px hsl(0 0% 0% / 0.12);
        }
        .auth-theme-toggle:hover {
          background: hsl(var(--accent) / 0.1);
          border-color: hsl(var(--accent) / 0.3);
          color: hsl(var(--accent));
          transform: scale(1.05);
        }

        /* ── Background orbs ── */
        .auth-orbs {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          overflow: hidden;
        }
        .auth-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(90px);
          animation: authOrbFloat 12s ease-in-out infinite alternate;
        }
        .orb-1 {
          width: 600px; height: 600px;
          background: hsl(var(--primary) / 0.12);
          top: -200px; left: -150px;
          animation-delay: 0s;
        }
        .orb-2 {
          width: 500px; height: 500px;
          background: hsl(var(--accent) / 0.1);
          bottom: -150px; right: -100px;
          animation-delay: 3s;
        }
        .orb-3 {
          width: 350px; height: 350px;
          background: hsl(var(--secondary) / 0.08);
          top: 40%; left: 40%;
          animation-delay: 6s;
        }
        @keyframes authOrbFloat {
          from { transform: translateY(0) scale(1); }
          to   { transform: translateY(-40px) scale(1.06); }
        }
        .auth-mesh {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(to right, hsl(var(--foreground) / 0.03) 1px, transparent 1px),
            linear-gradient(to bottom, hsl(var(--foreground) / 0.03) 1px, transparent 1px);
          background-size: 40px 40px;
        }

        /* ── Layout wrap ── */
        .auth-wrap {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          max-width: 1160px;
          margin: 0 auto;
          padding: 48px 24px;
          gap: 72px;
          position: relative;
          z-index: 1;
        }

        /* ── LEFT PANEL ── */
        .auth-left {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 36px;
          color: hsl(var(--foreground));
        }

        /* Brand */
        .auth-brand {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .auth-brand-icon {
          width: 52px; height: 52px;
          background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)));
          border-radius: 16px;
          display: flex; align-items: center; justify-content: center;
          color: #fff;
          box-shadow: 0 8px 30px hsl(var(--primary) / 0.4);
          flex-shrink: 0;
        }
        .auth-brand-name {
          font-size: 20px;
          font-weight: 900;
          color: hsl(var(--foreground));
          margin: 0;
          letter-spacing: -0.02em;
        }
        .auth-brand-sub {
          font-size: 12px;
          color: hsl(var(--muted-foreground));
          margin: 2px 0 0;
        }

        /* Hero */
        .auth-hero { display: flex; flex-direction: column; gap: 16px; }
        .auth-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 100px;
          font-size: 11px;
          font-weight: 700;
          width: fit-content;
          background: linear-gradient(135deg, hsl(var(--accent) / 0.12), hsl(var(--primary) / 0.08));
          border: 1px solid hsl(var(--accent) / 0.25);
          color: hsl(var(--accent));
          letter-spacing: 0.02em;
        }
        .auth-hero-title {
          font-size: clamp(30px, 3.5vw, 46px);
          font-weight: 900;
          line-height: 1.15;
          color: hsl(var(--foreground));
          margin: 0;
          letter-spacing: -0.03em;
        }
        /* Animated shimmer text */
        .auth-shimmer-text {
          background: linear-gradient(
            135deg,
            hsl(var(--primary)) 0%,
            hsl(var(--accent)) 40%,
            hsl(var(--secondary)) 70%,
            hsl(var(--primary)) 100%
          );
          background-size: 300% 300%;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: gradientShift 5s ease infinite;
        }
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        /* ── Mobile & Tablet Adjustments ── */
        @media (max-width: 1024px) {
          .auth-wrap {
            flex-direction: column;
            gap: 48px;
            padding: 80px 24px 48px;
          }
          .auth-left {
            align-items: center;
            text-align: center;
          }
          .auth-hero-desc {
            margin: 0 auto;
          }
          .auth-features {
            max-width: 440px;
            width: 100%;
          }
          .auth-right {
            width: 100%;
            max-width: 440px;
          }
        }

        @media (max-width: 640px) {
          .auth-hero-title {
            font-size: 32px;
          }
          .auth-testimonial {
            display: none;
          }
          .auth-brand-name {
            font-size: 18px;
          }
          .auth-body {
            padding: 24px 20px;
          }
          .auth-card {
            border-radius: 20px;
          }
        }

        .auth-hero-desc {
          font-size: 15px;
          line-height: 1.7;
          color: hsl(var(--muted-foreground));
          max-width: 400px;
          margin: 0;
        }

        /* Features */
        .auth-features { display: flex; flex-direction: column; gap: 8px; }
        .auth-feature-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 14px;
          border-radius: 12px;
          background: hsl(var(--card) / 0.6);
          border: 1px solid hsl(var(--border));
          cursor: default;
          transition: all 0.2s ease;
          position: relative;
          overflow: hidden;
        }
        .auth-feature-item:hover {
          border-color: hsl(var(--accent) / 0.3);
          background: hsl(var(--card));
          transform: translateX(4px);
        }
        .auth-feature-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
          background: hsl(var(--accent));
        }
        .af-rose .auth-feature-dot { background: hsl(var(--primary)); }
        .af-indigo .auth-feature-dot { background: hsl(var(--accent)); }
        .af-emerald .auth-feature-dot { background: hsl(var(--secondary)); }
        .af-gold .auth-feature-dot { background: hsl(var(--gold, 42 90% 50%)); }

        .auth-feature-icon {
          width: 30px; height: 30px;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .afi-rose { background: hsl(var(--primary) / 0.12); color: hsl(var(--primary)); }
        .afi-indigo { background: hsl(var(--accent) / 0.12); color: hsl(var(--accent)); }
        .afi-emerald { background: hsl(var(--secondary) / 0.12); color: hsl(var(--secondary)); }
        .afi-gold { background: hsl(42 90% 50% / 0.12); color: hsl(42 90% 52%); }

        .auth-feature-text {
          font-size: 13px;
          font-weight: 600;
          color: hsl(var(--foreground));
        }

        /* Testimonial */
        .auth-testimonial {
          padding: 20px;
          border-radius: 16px;
          background: hsl(var(--card) / 0.5);
          border: 1px solid hsl(var(--primary) / 0.15);
          backdrop-filter: blur(12px);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .auth-stars {
          display: flex;
          align-items: center;
          gap: 3px;
          color: hsl(42 90% 55%);
        }
        .auth-rating {
          font-size: 11px;
          font-weight: 700;
          color: hsl(42 90% 55%);
          margin-left: 6px;
        }
        .auth-quote {
          font-size: 14px;
          line-height: 1.65;
          color: hsl(var(--foreground) / 0.85);
          font-style: italic;
          margin: 0;
        }
        .auth-author {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .auth-author-avatar {
          width: 32px; height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)));
          color: #fff;
          font-size: 10px;
          font-weight: 800;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .auth-author-name {
          font-size: 12px;
          font-weight: 700;
          color: hsl(var(--foreground));
          margin: 0;
        }
        .auth-author-role {
          font-size: 10px;
          color: hsl(var(--muted-foreground));
          margin: 0;
        }

        /* ── RIGHT PANEL ── */
        .auth-right {
          flex: 0 1 440px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .auth-card {
          width: 100%;
          background: hsl(var(--card));
          backdrop-filter: blur(24px) saturate(150%);
          -webkit-backdrop-filter: blur(24px) saturate(150%);
          border: 1px solid hsl(var(--border));
          border-radius: 24px;
          overflow: hidden;
          position: relative;
          box-shadow:
            0 24px 80px hsl(0 0% 0% / 0.2),
            inset 0 1px 0 hsl(var(--foreground) / 0.04);
        }
        .auth-card-glow {
          position: absolute;
          top: -60px; left: 50%;
          transform: translateX(-50%);
          width: 280px; height: 120px;
          background: linear-gradient(135deg, hsl(var(--primary) / 0.18), hsl(var(--accent) / 0.15));
          filter: blur(40px);
          border-radius: 50%;
          pointer-events: none;
        }

        /* Tabs */
        .auth-tabs {
          display: flex;
          position: relative;
          padding: 6px;
          background: hsl(var(--muted) / 0.5);
          border-bottom: 1px solid hsl(var(--border));
          gap: 2px;
        }
        .auth-tab {
          flex: 1;
          padding: 10px 16px;
          background: none;
          border: none;
          color: hsl(var(--muted-foreground));
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: color 0.2s;
          position: relative;
          z-index: 1;
          border-radius: 10px;
          font-family: inherit;
        }
        .auth-tab-active {
          color: hsl(var(--foreground));
        }
        .auth-tab-slider {
          position: absolute;
          top: 6px;
          left: 6px;
          width: calc(50% - 5px);
          bottom: 6px;
          background: hsl(var(--card));
          border-radius: 10px;
          border: 1px solid hsl(var(--border));
          box-shadow: 0 2px 8px hsl(0 0% 0% / 0.08);
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        /* Form body */
        .auth-body { padding: 28px; }

        .auth-form-header { margin-bottom: 24px; }
        .auth-form-title {
          font-size: 22px;
          font-weight: 800;
          color: hsl(var(--foreground));
          margin: 0 0 6px;
          letter-spacing: -0.02em;
        }
        .auth-form-sub {
          font-size: 13px;
          color: hsl(var(--muted-foreground));
          margin: 0;
          line-height: 1.5;
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .auth-field { display: flex; flex-direction: column; gap: 6px; }
        .auth-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .auth-label {
          font-size: 12px;
          font-weight: 700;
          color: hsl(var(--foreground) / 0.75);
          letter-spacing: 0.02em;
          text-transform: uppercase;
        }
        .auth-hint {
          font-size: 11px;
          color: hsl(var(--muted-foreground));
        }

        .auth-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .auth-icon {
          position: absolute;
          left: 13px;
          color: hsl(var(--muted-foreground));
          pointer-events: none;
          flex-shrink: 0;
        }
        .auth-input {
          width: 100%;
          padding: 12px 13px 12px 40px;
          background: hsl(var(--input));
          border: 1.5px solid hsl(var(--border));
          border-radius: 12px;
          color: hsl(var(--foreground));
          font-size: 14px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
          box-sizing: border-box;
        }
        .auth-input::placeholder {
          color: hsl(var(--muted-foreground) / 0.6);
        }
        .auth-input:focus {
          border-color: hsl(var(--primary) / 0.5);
          box-shadow: 0 0 0 3px hsl(var(--primary) / 0.1);
        }
        .auth-input-pr { padding-right: 40px; }
        .auth-eye {
          position: absolute;
          right: 12px;
          background: none;
          border: none;
          color: hsl(var(--muted-foreground));
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 4px;
          border-radius: 6px;
          transition: color 0.2s;
        }
        .auth-eye:hover { color: hsl(var(--foreground)); }

        /* Alerts */
        .auth-alert {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 11px 14px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 500;
          line-height: 1.4;
        }
        .auth-alert-err {
          background: hsl(var(--destructive) / 0.1);
          border: 1px solid hsl(var(--destructive) / 0.25);
          color: hsl(var(--destructive));
        }
        .auth-alert-ok {
          background: hsl(var(--secondary) / 0.1);
          border: 1px solid hsl(var(--secondary) / 0.25);
          color: hsl(var(--secondary));
        }

        /* Submit */
        .auth-submit {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 13px;
          background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)));
          background-size: 200% 200%;
          border: none;
          border-radius: 12px;
          color: #fff;
          font-size: 14px;
          font-weight: 700;
          font-family: inherit;
          cursor: pointer;
          letter-spacing: 0.01em;
          transition: all 0.25s ease;
          box-shadow: 0 4px 20px hsl(var(--primary) / 0.35);
          animation: gradientShift 4s ease infinite;
          margin-top: 4px;
        }
        .auth-submit:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 32px hsl(var(--primary) / 0.55);
        }
        .auth-submit:active:not(:disabled) { transform: translateY(0px); }
        .auth-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          animation: none;
        }

        @keyframes spin { to { transform: rotate(360deg); } }
        .auth-spinner {
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          display: inline-block;
        }

        /* Switch */
        .auth-switch {
          text-align: center;
          font-size: 13px;
          color: hsl(var(--muted-foreground));
          margin-top: 18px;
          margin-bottom: 0;
        }
        .auth-switch-btn {
          background: none;
          border: none;
          color: hsl(var(--primary));
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          font-family: inherit;
          text-decoration: underline;
          text-decoration-color: transparent;
          transition: text-decoration-color 0.2s;
        }
        .auth-switch-btn:hover {
          text-decoration-color: hsl(var(--primary));
        }

        /* Separator */
        .auth-sep {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 18px;
          color: hsl(var(--muted-foreground) / 0.5);
          font-size: 12px;
        }
        .auth-sep::before, .auth-sep::after {
          content: "";
          flex: 1;
          height: 1px;
          background: hsl(var(--border));
        }

        /* Guest link */
        .auth-guest {
          display: block;
          text-align: center;
          padding: 11px;
          margin-top: 12px;
          border: 1.5px solid hsl(var(--border));
          border-radius: 12px;
          color: hsl(var(--muted-foreground));
          font-size: 13px;
          font-weight: 500;
          text-decoration: none;
          transition: all 0.2s ease;
        }
        .auth-guest:hover {
          background: hsl(var(--muted) / 0.5);
          border-color: hsl(var(--accent) / 0.3);
          color: hsl(var(--foreground));
        }

        /* Trust badges */
        .auth-trust {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 14px;
          border-radius: 14px;
          background: hsl(var(--card) / 0.5);
          border: 1px solid hsl(var(--border));
        }
        .auth-trust-item {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 600;
          color: hsl(var(--muted-foreground));
        }
        .auth-trust-dot {
          width: 3px; height: 3px;
          border-radius: 50%;
          background: hsl(var(--border));
        }

        /* ── Responsive ── */
        @media (max-width: 900px) {
          .auth-wrap {
            flex-direction: column;
            padding: 24px 16px;
            gap: 32px;
          }
          .auth-left {
            align-items: center;
            text-align: center;
          }
          .auth-left .auth-features {
            width: 100%;
            max-width: 420px;
          }
          .auth-hero-badge,
          .auth-author {
            justify-content: center;
          }
          .auth-hero-desc {
            max-width: 100%;
          }
          .auth-right {
            flex: none;
            width: 100%;
            max-width: 460px;
          }
          .auth-feature-item:hover {
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}
