/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { trackProfileRealtime } from "@/react-app/lib/realtime";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  isVerified: boolean;
}

export interface ProfileData {
  name: string;
  email: string;
  interests: string[];
  skills: string[];
  educationLevel: string;
  educationField: string;
  educationInstitution: string;
  yearsExperience: string;
  goalShortTerm: string;
  goalLongTerm: string;
  avatarColor: string;
  bio: string;
}

interface AuthContextType {
  user: UserAccount | null;
  profile: ProfileData | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  verifyCode: (email: string, code: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  saveProfile: (data: ProfileData) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const AVATAR_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981",
  "#3b82f6", "#ef4444", "#14b8a6", "#f97316", "#84cc16"
];

function randomColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("pathforge_session");
    if (saved) {
      try {
        const sessionUser: UserAccount = JSON.parse(saved);
        setUser(sessionUser);
        const savedProfile = localStorage.getItem(`pathforge_profile_${sessionUser.id}`);
        if (savedProfile) {
          const parsedProfile = JSON.parse(savedProfile) as ProfileData;
          setProfile(parsedProfile);
          trackProfileRealtime(parsedProfile);
        }
      } catch {
        localStorage.removeItem("pathforge_session");
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) return { success: false, error: data.error };

      setUser(data.user);
      localStorage.setItem("pathforge_session", JSON.stringify(data.user));

      const savedProfile = localStorage.getItem(`pathforge_profile_${data.user.id}`);
      if (savedProfile) setProfile(JSON.parse(savedProfile));

      return { success: true };
    } catch (_err) {
      console.error("[AUTH_LOGIN_ERROR]", _err);
      return { success: false, error: "Connection to auth server failed." };
    }
  };

  const signup = async (name: string, email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (!response.ok) return { success: false, error: data.error };
      return { success: true };
    } catch (_err) {
      console.error("[AUTH_SIGNUP_ERROR]", _err);
      return { success: false, error: "Connection to auth server failed." };
    }
  };

  const verifyCode = async (email: string, code: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await response.json();
      if (!response.ok) return { success: false, error: data.error };

      setUser(data.user);
      localStorage.setItem("pathforge_session", JSON.stringify(data.user));

      // Init profile
      const initProfile: ProfileData = {
        name: data.user.name, email: data.user.email,
        interests: [], skills: [],
        educationLevel: "", educationField: "", educationInstitution: "",
        yearsExperience: "", goalShortTerm: "", goalLongTerm: "",
        avatarColor: randomColor(),
        bio: "",
      };
      setProfile(initProfile);
      localStorage.setItem(`pathforge_profile_${data.user.id}`, JSON.stringify(initProfile));
      trackProfileRealtime(initProfile);

      return { success: true };
    } catch (_err) {
      console.error("[AUTH_VERIFY_ERROR]", _err);
      return { success: false, error: "Connection to auth server failed." };
    }
  };

  const logout = () => {
    setUser(null);
    setProfile(null);
    localStorage.removeItem("pathforge_session");
  };

  const saveProfile = (data: ProfileData) => {
    if (!user) return;
    setProfile(data);
    localStorage.setItem(`pathforge_profile_${user.id}`, JSON.stringify(data));
    trackProfileRealtime(data);
  };

  return (
    <AuthContext.Provider value={{ user, profile, isLoading, login, signup, verifyCode, logout, saveProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
