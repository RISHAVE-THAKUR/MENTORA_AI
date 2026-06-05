// ─── JSearch API Client (via RapidAPI) ───────────────────────────────────────
// Provides real-time job listings sourced from LinkedIn, Indeed, Glassdoor.
// Free tier: 500 requests/month. Docs: rapidapi.com/jsearch

const JSEARCH_HOST = "jsearch.p.rapidapi.com";
const JSEARCH_BASE = `https://${JSEARCH_HOST}`;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Job {
  job_id: string;
  employer_name: string;
  employer_logo?: string | null;
  job_title: string;
  job_description: string;
  job_employment_type?: string;
  job_posted_at_datetime_utc?: string;
  job_min_salary?: number | null;
  job_max_salary?: number | null;
  job_salary_currency?: string;
  job_salary_period?: string;
  job_city?: string | null;
  job_state?: string | null;
  job_country?: string;
  job_apply_link: string;
  job_is_remote?: boolean;
  job_highlights?: {
    Qualifications?: string[];
    Responsibilities?: string[];
    Benefits?: string[];
  } | null;
}

export interface JobSearchResult {
  jobs: Job[];
  total: number;
  status: "ok" | "error";
}

// ─── Job search ───────────────────────────────────────────────────────────────

/**
 * Search for jobs using JSearch (RapidAPI).
 * @param query  Role/title, e.g. "Frontend Developer"
 * @param location  City or country, e.g. "Remote" | "New York" | "India"
 * @param apiKey  Your RapidAPI key
 * @param page  Pagination page (1-based)
 */
export async function searchJobs(
  query: string,
  location: string,
  apiKey: string,
  page = 1
): Promise<JobSearchResult> {
  if (!apiKey) throw new Error("RapidAPI key is not set. Please add it in Settings.");

  const params = new URLSearchParams({
    query: location ? `${query} in ${location}` : query,
    page: String(page),
    num_pages: "1",
    date_posted: "month",
    employment_types: "FULLTIME,CONTRACTOR",
  });

  const response = await fetch(`${JSEARCH_BASE}/search?${params}`, {
    method: "GET",
    headers: {
      "X-RapidAPI-Key": apiKey,
      "X-RapidAPI-Host": JSEARCH_HOST,
    },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const msg = (err as { message?: string })?.message || `JSearch error: ${response.status}`;
    throw new Error(msg);
  }

  const data = await response.json();

  return {
    jobs: (data.data as Job[]) || [],
    total: data.data?.length || 0,
    status: data.status === "OK" ? "ok" : "error",
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Format salary range into a readable string */
export function formatSalary(job: Job): string {
  if (!job.job_min_salary && !job.job_max_salary) return "";
  const currency = job.job_salary_currency ?? "USD";
  const period = job.job_salary_period?.toLowerCase() ?? "year";
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);

  if (job.job_min_salary && job.job_max_salary) {
    return `${fmt(job.job_min_salary)} – ${fmt(job.job_max_salary)} / ${period}`;
  }
  if (job.job_max_salary) return `Up to ${fmt(job.job_max_salary)} / ${period}`;
  if (job.job_min_salary) return `From ${fmt(job.job_min_salary)} / ${period}`;
  return "";
}

/** Days since posting */
export function daysAgo(dateStr?: string): string {
  if (!dateStr) return "Recently";
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return `${diff}d ago`;
  if (diff < 30) return `${Math.floor(diff / 7)}w ago`;
  return `${Math.floor(diff / 30)}mo ago`;
}

/** Extract the top required skills from a job's requirements section */
export function extractJobSkills(job: Job): string[] {
  const text = [
    ...(job.job_highlights?.Qualifications ?? []),
    job.job_description,
  ].join(" ").toLowerCase();

  const skillLib = [
    "python", "javascript", "typescript", "java", "golang", "rust", "c++", "c#",
    "react", "next.js", "vue", "angular", "node.js", "express", "fastapi", "django",
    "sql", "postgresql", "mysql", "mongodb", "redis", "dynamodb",
    "aws", "gcp", "azure", "docker", "kubernetes", "terraform", "ci/cd",
    "machine learning", "deep learning", "nlp", "pytorch", "tensorflow",
    "graphql", "rest api", "microservices", "kafka", "spark",
    "git", "agile", "scrum", "jira", "figma",
    "data analysis", "tableau", "power bi", "excel",
  ];

  return skillLib.filter((s) => text.includes(s));
}
