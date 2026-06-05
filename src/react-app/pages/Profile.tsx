import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import MainLayout from "@/react-app/components/layout/MainLayout";
import ProfileForm from "@/react-app/components/profile/ProfileForm";
import { useAuth, ProfileData } from "@/react-app/lib/auth";
import {
  User, LogOut, ShieldCheck, ArrowRight, Loader2,
  Star, Clock, Sparkles, BrainCircuit, Award
} from "lucide-react";

export default function ProfilePage() {
  const { user, profile, isLoading, logout, saveProfile } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Track last saved time
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      const ts = localStorage.getItem(`pathforge_profile_ts_${user?.id}`);
      if (ts) setLastSaved(ts);
    }
  }, [profile, user]);

  const handleSave = async (data: ProfileData) => {
    setSaving(true);
    try {
      saveProfile(data);
      const now = new Date().toLocaleString("en-IN", {
        day: "numeric", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      });
      if (user) localStorage.setItem(`pathforge_profile_ts_${user.id}`, now);
      setLastSaved(now);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="profile-loading">
          <Loader2 className="profile-loader-spin" />
        </div>
      </MainLayout>
    );
  }

  // Not logged in — show a beautiful gate card
  if (!user) {
    return (
      <MainLayout>
        <div className="profile-gate">
          <div className="profile-gate-card">
            <div className="profile-gate-icon">
              <ShieldCheck size={40} />
            </div>
            <h2 className="profile-gate-title">Sign in to access your profile</h2>
            <p className="profile-gate-desc">
              Your profile powers all of NavIQ — personalized career guidance,
              interview coaching, and study plans tailored just for you.
            </p>
            <div className="profile-gate-perks">
              {[
                { icon: BrainCircuit, label: "Personalized AI guidance" },
                { icon: Award, label: "Track your progress" },
                { icon: Sparkles, label: "Smart recommendations" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="profile-gate-perk">
                  <Icon size={16} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className="profile-gate-actions">
              <Link to="/auth" className="profile-gate-btn-primary">
                <Star size={18} />
                Sign up — it's free
                <ArrowRight size={18} />
              </Link>
              <Link to="/auth" className="profile-gate-btn-secondary">
                Already have an account? Sign in
              </Link>
            </div>
          </div>
        </div>

        <style>{profileStyles}</style>
      </MainLayout>
    );
  }

  // Get initials for avatar
  const initials = (profile?.name || user.name || "?")
    .split(" ")
    .map(w => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const avatarColor = profile?.avatarColor || "#10b981";
  const completionFields = [
    profile?.name, profile?.email, profile?.bio,
    profile?.educationLevel, profile?.educationField,
    profile?.yearsExperience, profile?.goalShortTerm, profile?.goalLongTerm,
    ...(profile?.interests || []).slice(0, 1),
    ...(profile?.skills || []).slice(0, 1),
  ];
  const completion = Math.round(
    (completionFields.filter(Boolean).length / completionFields.length) * 100
  );

  return (
    <MainLayout>
      <div className="profile-page">
        {/* Header bar */}
        <div className="profile-header">
          <div className="profile-header-left">
            <div className="profile-avatar" style={{ background: avatarColor }}>
              {initials}
            </div>
            <div>
              <div className="profile-user-name">{profile?.name || user.name}</div>
              <div className="profile-user-email">{user.email}</div>
            </div>
          </div>
          <div className="profile-header-right">
            {lastSaved && (
              <div className="profile-last-saved">
                <Clock size={13} />
                Saved {lastSaved}
              </div>
            )}
            <button onClick={handleLogout} className="profile-logout-btn">
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </div>

        {/* Completion bar */}
        <div className="profile-completion-card">
          <div className="profile-completion-info">
            <span className="profile-completion-label">
              <User size={15} />
              Profile Completion
            </span>
            <span className="profile-completion-pct">{completion}%</span>
          </div>
          <div className="profile-completion-bar-track">
            <div
              className="profile-completion-bar-fill"
              style={{ width: `${completion}%` }}
            />
          </div>
          {completion < 100 && (
            <p className="profile-completion-tip">
              Complete your profile to unlock fully personalized AI guidance.
            </p>
          )}
          {completion === 100 && (
            <p className="profile-completion-tip profile-completion-done">
              🎉 Your profile is 100% complete — NavIQ is fully personalized for you!
            </p>
          )}
        </div>

        {/* Save feedback banner */}
        {saved && (
          <div className="profile-save-toast">
            ✓ Profile saved successfully!
          </div>
        )}

        {/* Section header */}
        <div className="profile-section-header">
          <div className="profile-section-icon">
            <User size={22} />
          </div>
          <div>
            <h1 className="profile-section-title">Your Profile</h1>
            <p className="profile-section-desc">
              Keep your profile up to date to get the best personalized guidance
            </p>
          </div>
        </div>

        {/* Form */}
        <ProfileForm
          initialData={profile || undefined}
          onSave={handleSave}
          saving={saving}
          saved={saved}
        />
      </div>

      <style>{profileStyles}</style>
    </MainLayout>
  );
}

const profileStyles = `
  /* Loading */
  .profile-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 60vh;
  }
  .profile-loader-spin {
    width: 36px; height: 36px;
    color: hsl(173 80% 40%);
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* Gate (not logged in) */
  .profile-gate {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 70vh;
  }
  .profile-gate-card {
    background: hsl(var(--card));
    border: 1px solid hsl(var(--border));
    border-radius: 24px;
    padding: 48px 40px;
    max-width: 480px;
    width: 100%;
    text-align: center;
    box-shadow: 0 8px 40px hsl(222 47% 8% / 0.12);
  }
  .profile-gate-icon {
    width: 72px; height: 72px;
    background: hsl(var(--primary) / 0.1);
    border-radius: 20px;
    display: flex; align-items: center; justify-content: center;
    color: hsl(var(--primary));
    margin: 0 auto 24px;
  }
  .profile-gate-title {
    font-size: 22px;
    font-weight: 800;
    color: hsl(var(--foreground));
    margin: 0 0 12px;
  }
  .profile-gate-desc {
    font-size: 14px;
    color: hsl(var(--muted-foreground));
    line-height: 1.7;
    margin: 0 0 24px;
  }
  .profile-gate-perks {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 32px;
  }
  .profile-gate-perk {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 14px;
    background: hsl(var(--muted));
    border-radius: 10px;
    font-size: 13px;
    color: hsl(var(--foreground));
    text-align: left;
  }
  .profile-gate-perk svg { color: hsl(var(--primary)); flex-shrink: 0; }
  .profile-gate-actions { display: flex; flex-direction: column; gap: 12px; }
  .profile-gate-btn-primary {
    display: flex; align-items: center; justify-content: center; gap: 8px;
    padding: 14px 24px;
    background: linear-gradient(135deg, hsl(var(--primary)), hsl(173 70% 52%));
    border-radius: 12px;
    color: #fff;
    font-size: 15px;
    font-weight: 700;
    text-decoration: none;
    transition: opacity 0.2s, transform 0.15s;
    box-shadow: 0 4px 20px hsl(var(--primary) / 0.3);
  }
  .profile-gate-btn-primary:hover { opacity: 0.9; transform: translateY(-1px); }
  .profile-gate-btn-secondary {
    color: hsl(var(--muted-foreground));
    font-size: 13px;
    text-decoration: none;
    transition: color 0.2s;
  }
  .profile-gate-btn-secondary:hover { color: hsl(var(--foreground)); }

  /* Logged-in page */
  .profile-page { max-width: 740px; display: flex; flex-direction: column; gap: 24px; }

  .profile-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
    background: hsl(var(--card));
    border: 1px solid hsl(var(--border));
    border-radius: 16px;
    gap: 16px;
  }
  .profile-header-left { display: flex; align-items: center; gap: 14px; }
  .profile-avatar {
    width: 48px; height: 48px;
    border-radius: 14px;
    display: flex; align-items: center; justify-content: center;
    color: #fff;
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -0.5px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.2);
    flex-shrink: 0;
  }
  .profile-user-name { font-size: 15px; font-weight: 700; color: hsl(var(--foreground)); }
  .profile-user-email { font-size: 12px; color: hsl(var(--muted-foreground)); }
  .profile-header-right { display: flex; align-items: center; gap: 14px; flex-shrink: 0; }
  .profile-last-saved {
    display: flex; align-items: center; gap: 5px;
    font-size: 12px;
    color: hsl(var(--muted-foreground));
  }
  .profile-logout-btn {
    display: flex; align-items: center; gap: 7px;
    padding: 8px 16px;
    background: hsl(0 84% 60% / 0.08);
    border: 1px solid hsl(0 84% 60% / 0.2);
    border-radius: 10px;
    color: hsl(0 84% 60%);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
  }
  .profile-logout-btn:hover { background: hsl(0 84% 60% / 0.16); }
  
  @media (max-width: 600px) {
    .profile-header {
      flex-direction: column;
      align-items: flex-start;
      padding: 16px;
    }
    .profile-header-right {
      width: 100%;
      justify-content: space-between;
      border-top: 1px solid hsl(var(--border));
      padding-top: 14px;
    }
    .profile-gate-card {
      padding: 32px 20px;
    }
  }

  /* Completion */
  .profile-completion-card {
    padding: 18px 20px;
    background: hsl(var(--card));
    border: 1px solid hsl(var(--border));
    border-radius: 16px;
  }
  .profile-completion-info {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 10px;
  }
  .profile-completion-label {
    display: flex; align-items: center; gap: 7px;
    font-size: 13px; font-weight: 600;
    color: hsl(var(--foreground));
  }
  .profile-completion-pct {
    font-size: 15px; font-weight: 800;
    color: hsl(var(--primary));
  }
  .profile-completion-bar-track {
    height: 8px;
    background: hsl(var(--muted));
    border-radius: 999px;
    overflow: hidden;
  }
  .profile-completion-bar-fill {
    height: 100%;
    background: linear-gradient(90deg, hsl(var(--primary)), hsl(173 70% 55%));
    border-radius: 999px;
    transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0 0 8px hsl(var(--primary) / 0.4);
  }
  .profile-completion-tip {
    margin: 10px 0 0;
    font-size: 12px;
    color: hsl(var(--muted-foreground));
  }
  .profile-completion-done { color: hsl(160 84% 42%); }

  /* Save toast */
  .profile-save-toast {
    padding: 14px 20px;
    background: hsl(160 84% 39% / 0.12);
    border: 1px solid hsl(160 84% 39% / 0.3);
    border-radius: 12px;
    color: hsl(160 84% 48%);
    font-size: 14px;
    font-weight: 600;
    animation: fadeSlideIn 0.25s ease;
  }
  @keyframes fadeSlideIn {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: translateY(0); }
  }

  /* Section header */
  .profile-section-header {
    display: flex; align-items: flex-start; gap: 14px;
  }
  .profile-section-icon {
    width: 44px; height: 44px;
    background: hsl(var(--primary) / 0.1);
    border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    color: hsl(var(--primary));
    flex-shrink: 0;
  }
  .profile-section-title {
    font-size: 22px; font-weight: 800;
    color: hsl(var(--foreground));
    margin: 0 0 4px;
  }
  .profile-section-desc {
    font-size: 14px;
    color: hsl(var(--muted-foreground));
    margin: 0;
  }
`;
