import { useEffect, useState } from "react";
import type { ProfileData } from "@/react-app/lib/auth";

export interface RealtimeState {
  profileCompletion: number;
  completedSkills: string[];
  weakAreas: string[];
  scores: Record<string, number>;
  readinessScore: number;
  lastWeakArea: string | null;
  lastInterviewScore: number | null;
  interviewScores: number[];
  lastResumeScore: number | null;
  sessionsCount: number;
  studySessions: number;
  resumeAnalyses: number;
  documentGenerations: number;
  jobSearches: number;
  copilotTurns: number;
  targetRole: string;
  lastStudyTopic: string;
  updatedAt: string | null;
}

export interface ProgressSnapshot {
  skills_done: string[];
  weak_areas: string[];
  scores: Record<string, number>;
}

const STORAGE_KEY = "pathforge_realtime_state";
const STORAGE_EVENT = "pathforge:realtime";

const DEFAULT_SCORES: Record<string, number> = {
  "Technical Knowledge": 55,
  Communication: 50,
  "Problem Solving": 52,
  "System Design": 45,
  Behavioral: 55,
  "Coding Speed": 58,
};

const DEFAULT_STATE: RealtimeState = {
  profileCompletion: 0,
  completedSkills: [],
  weakAreas: [],
  scores: DEFAULT_SCORES,
  readinessScore: 22,
  lastWeakArea: null,
  lastInterviewScore: null,
  interviewScores: [],
  lastResumeScore: null,
  sessionsCount: 0,
  studySessions: 0,
  resumeAnalyses: 0,
  documentGenerations: 0,
  jobSearches: 0,
  copilotTurns: 0,
  targetRole: "",
  lastStudyTopic: "",
  updatedAt: null,
};

function unique(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value))
    )
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function normalize(raw?: Partial<RealtimeState> | null): RealtimeState {
  const merged = {
    ...DEFAULT_STATE,
    ...raw,
    scores: {
      ...DEFAULT_SCORES,
      ...(raw?.scores ?? {}),
    },
  };

  return {
    ...merged,
    profileCompletion: clamp(Number(merged.profileCompletion || 0), 0, 100),
    completedSkills: unique(merged.completedSkills),
    weakAreas: unique(merged.weakAreas),
    interviewScores: (merged.interviewScores ?? [])
      .map((score) => Number(score))
      .filter((score) => Number.isFinite(score) && score > 0),
    sessionsCount: Math.max(0, Number(merged.sessionsCount || 0)),
    studySessions: Math.max(0, Number(merged.studySessions || 0)),
    resumeAnalyses: Math.max(0, Number(merged.resumeAnalyses || 0)),
    documentGenerations: Math.max(0, Number(merged.documentGenerations || 0)),
    jobSearches: Math.max(0, Number(merged.jobSearches || 0)),
    copilotTurns: Math.max(0, Number(merged.copilotTurns || 0)),
    readinessScore: clamp(Number(merged.readinessScore || 0), 0, 100),
    lastInterviewScore:
      merged.lastInterviewScore == null ? null : Number(merged.lastInterviewScore),
    lastResumeScore:
      merged.lastResumeScore == null ? null : Number(merged.lastResumeScore),
  };
}

function derive(state: RealtimeState): RealtimeState {
  const interviewPercent = average(state.interviewScores) * 10;
  const resumePercent = state.lastResumeScore ?? 0;
  const profileWeight = state.profileCompletion * 0.2;
  const skillWeight = Math.min(state.completedSkills.length * 4, 28);
  const activityWeight = Math.min(
    (state.sessionsCount +
      state.studySessions +
      state.resumeAnalyses +
      state.documentGenerations +
      state.jobSearches +
      Math.ceil(state.copilotTurns / 3)) *
      2,
    24
  );
  const weaknessPenalty = Math.min(state.weakAreas.length * 4, 24);

  const readinessScore = clamp(
    Math.round(
      skillWeight +
        interviewPercent * 0.35 +
        resumePercent * 0.2 +
        profileWeight +
        activityWeight -
        weaknessPenalty
    ),
    18,
    100
  );

  return {
    ...state,
    readinessScore,
    lastWeakArea: state.weakAreas[0] ?? null,
    updatedAt: new Date().toISOString(),
  };
}

function persist(state: RealtimeState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

  if (state.lastInterviewScore != null) {
    localStorage.setItem("bm_last_interview_score", String(state.lastInterviewScore));
  }
  localStorage.setItem("bm_sessions_count", String(state.sessionsCount));
  localStorage.setItem("bm_study_sessions", String(state.studySessions));
  if (state.lastWeakArea) {
    localStorage.setItem("bm_last_weak_area", state.lastWeakArea);
  }

  window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: state }));
}

export function readRealtimeState(): RealtimeState {
  if (typeof window === "undefined") return DEFAULT_STATE;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return derive(normalize(stored ? (JSON.parse(stored) as Partial<RealtimeState>) : null));
  } catch {
    return DEFAULT_STATE;
  }
}

export function updateRealtimeState(
  updater:
    | Partial<RealtimeState>
    | ((current: RealtimeState) => Partial<RealtimeState> | RealtimeState)
): RealtimeState {
  const current = readRealtimeState();
  const patch = typeof updater === "function" ? updater(current) : updater;
  const next = derive(normalize({ ...current, ...patch }));
  persist(next);
  return next;
}

export function useRealtimeState(): RealtimeState {
  const [state, setState] = useState<RealtimeState>(() => readRealtimeState());

  useEffect(() => {
    const sync = () => setState(readRealtimeState());
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) sync();
    };

    window.addEventListener(STORAGE_EVENT, sync as EventListener);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener(STORAGE_EVENT, sync as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return state;
}

export function trackProfileRealtime(profile: ProfileData) {
  const completionFields = [
    profile.name,
    profile.email,
    profile.bio,
    profile.educationLevel,
    profile.educationField,
    profile.educationInstitution,
    profile.yearsExperience,
    profile.goalShortTerm,
    profile.goalLongTerm,
    profile.interests[0],
    profile.skills[0],
  ];

  const profileCompletion = Math.round(
    (completionFields.filter(Boolean).length / completionFields.length) * 100
  );

  updateRealtimeState((current) => ({
    profileCompletion,
    completedSkills: unique([...current.completedSkills, ...profile.skills]),
    weakAreas: current.weakAreas.filter(
      (area) => !profile.skills.some((skill) => skill.toLowerCase() === area.toLowerCase())
    ),
    targetRole: profile.goalShortTerm || current.targetRole,
  }));
}

export function trackCareerSearchRealtime(input: {
  role: string;
  matchedSkills?: string[];
  missingSkills?: string[];
}) {
  updateRealtimeState((current) => ({
    jobSearches: current.jobSearches + 1,
    sessionsCount: current.sessionsCount + 1,
    targetRole: input.role || current.targetRole,
    completedSkills: unique([...current.completedSkills, ...(input.matchedSkills ?? [])]),
    weakAreas: unique([...(input.missingSkills ?? []), ...current.weakAreas]).slice(0, 8),
  }));
}

export function trackResumeAnalysisRealtime(input: {
  score: number;
  matchedKeywords?: string[];
  missingKeywords?: string[];
}) {
  updateRealtimeState((current) => ({
    resumeAnalyses: current.resumeAnalyses + 1,
    sessionsCount: current.sessionsCount + 1,
    lastResumeScore: input.score,
    completedSkills: unique([...current.completedSkills, ...(input.matchedKeywords ?? [])]),
    weakAreas: unique([...(input.missingKeywords ?? []), ...current.weakAreas]).slice(0, 8),
    scores: {
      ...current.scores,
      "Technical Knowledge": Math.max(
        current.scores["Technical Knowledge"] ?? 0,
        Math.round(input.score * 0.9)
      ),
      "Problem Solving": Math.max(
        current.scores["Problem Solving"] ?? 0,
        Math.round(input.score * 0.8)
      ),
    },
  }));
}

export function trackInterviewSessionRealtime(input: {
  overallScore: number;
  clarity: number;
  technicalAccuracy: number;
  confidence: number;
  relevance: number;
  weakAreas?: string[];
  role?: string;
}) {
  updateRealtimeState((current) => ({
    sessionsCount: current.sessionsCount + 1,
    lastInterviewScore: input.overallScore,
    interviewScores: [...current.interviewScores, input.overallScore].slice(-10),
    weakAreas: unique([...(input.weakAreas ?? []), ...current.weakAreas]).slice(0, 8),
    targetRole: input.role || current.targetRole,
    scores: {
      ...current.scores,
      Communication: Math.round(((input.clarity + input.confidence) / 20) * 100),
      "Technical Knowledge": Math.round((input.technicalAccuracy / 10) * 100),
      Behavioral: Math.round((input.relevance / 10) * 100),
      "Coding Speed": Math.max(
        current.scores["Coding Speed"] ?? 0,
        Math.round(((input.overallScore + input.confidence) / 20) * 100)
      ),
    },
  }));
}

export function trackStudySessionRealtime(input: {
  topic: string;
  masteredSkills?: string[];
  weakAreas?: string[];
}) {
  updateRealtimeState((current) => ({
    studySessions: current.studySessions + 1,
    sessionsCount: current.sessionsCount + 1,
    lastStudyTopic: input.topic || current.lastStudyTopic,
    completedSkills: unique([...current.completedSkills, ...(input.masteredSkills ?? [])]),
    weakAreas: unique([...(input.weakAreas ?? []), ...current.weakAreas]).slice(0, 8),
  }));
}

export function trackDocumentGenerationRealtime(documentType: string) {
  updateRealtimeState((current) => ({
    documentGenerations: current.documentGenerations + 1,
    sessionsCount: current.sessionsCount + 1,
    weakAreas: current.weakAreas.filter(
      (area) => area.toLowerCase() !== documentType.toLowerCase()
    ),
  }));
}

export function trackCopilotTurnRealtime() {
  updateRealtimeState((current) => ({
    copilotTurns: current.copilotTurns + 1,
  }));
}

export function buildProgressSnapshot(
  state: RealtimeState,
  profile: ProfileData | null
): ProgressSnapshot {
  const profileSkills = profile?.skills ?? [];
  const focusAreas = unique([
    ...state.weakAreas,
    !profile?.goalShortTerm ? "Career Direction" : null,
    state.lastResumeScore != null && state.lastResumeScore < 70 ? "Resume Optimization" : null,
    state.interviewScores.length === 0 ? "Interview Practice" : null,
    state.studySessions === 0 ? "Study Consistency" : null,
  ]).slice(0, 8);

  const scores = {
    ...DEFAULT_SCORES,
    ...state.scores,
  };

  if (state.lastResumeScore != null) {
    scores["Resume Fit"] = state.lastResumeScore;
  }
  if (state.lastInterviewScore != null) {
    scores["Interview Readiness"] = state.lastInterviewScore * 10;
  }

  return {
    skills_done: unique([...state.completedSkills, ...profileSkills]),
    weak_areas: focusAreas.length > 0 ? focusAreas : ["Build consistent momentum"],
    scores,
  };
}
