import { generateGeminiResponse } from "@/react-app/lib/gemini";

export type TemplateId = "modern" | "classic" | "executive" | "minimal";

export interface ContactInfo {
  name: string; title: string; email: string; phone: string;
  location: string; linkedin: string; website: string;
}

export interface ExperienceEntry {
  id: string; company: string; role: string; date: string;
  bullets: string[];
}

export interface EducationEntry {
  id: string; degree: string; school: string; date: string; gpa: string;
}

export interface ProjectEntry {
  id: string; name: string; tech: string; description: string;
}

export interface ResumeData {
  contact: ContactInfo;
  summary: string;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: string;
  projects: ProjectEntry[];
  certifications: string;
}

export interface AtsResult {
  score: number;
  breakdown: { label: string; score: number; max: number; detail: string }[];
  keywords: string[];
  missing: string[];
  warnings: string[];
  tips: string[];
}

const COMMON_SKILLS = [
  "javascript","typescript","react","vue","angular","node.js","python","java","go","rust","c#","c++",
  "sql","postgresql","mysql","mongodb","redis","graphql","rest api","html","css","tailwind","aws","azure","gcp",
  "docker","kubernetes","terraform","ci/cd","git","linux","machine learning","ai","deep learning","nlp",
  "tensorflow","pytorch","data analysis","tableau","power bi","excel","agile","scrum","jira","figma",
  "microservices","system design","devops","cloud","spark","kafka","etl","snowflake",
];

const ACTION_VERBS = [
  "achieved","analyzed","architected","automated","built","collaborated","created","delivered",
  "designed","developed","drove","enabled","engineered","executed","grew","improved","increased",
  "launched","led","managed","migrated","optimized","owned","reduced","scaled","shipped","streamlined",
];

export function scoreResume(data: ResumeData): AtsResult {
  const fullText = [
    data.contact.name, data.contact.title, data.summary,
    ...data.experience.flatMap(e => [e.role, e.company, ...e.bullets]),
    ...data.education.map(e => `${e.degree} ${e.school}`),
    data.skills,
    ...data.projects.map(p => `${p.name} ${p.tech} ${p.description}`),
    data.certifications,
  ].join(" ").toLowerCase();

  const foundSkills = COMMON_SKILLS.filter(s => fullText.includes(s));
  const missingSkills = COMMON_SKILLS.filter(s => !fullText.includes(s)).slice(0, 10);
  const keywordScore = Math.min(35, Math.round((foundSkills.length / 20) * 35));

  const hasContact = !!(data.contact.email && data.contact.phone && data.contact.name);
  const hasSummary = data.summary.trim().length > 50;
  const hasExperience = data.experience.some(e => e.company && e.role);
  const hasEducation = data.education.some(e => e.school && e.degree);
  const hasSkills = data.skills.trim().length > 20;
  const hasProjects = data.projects.some(p => p.name);
  const sectionHits = [hasContact, hasSummary, hasExperience, hasEducation, hasSkills, hasProjects].filter(Boolean).length;
  const sectionScore = Math.round((sectionHits / 6) * 25);

  const allBullets = data.experience.flatMap(e => e.bullets).filter(Boolean);
  const quantified = allBullets.filter(b => /\d+(\.\d+)?(%|x|k|m|\$|hrs?|days?|weeks?|months?|users?|revenue|customers?)/i.test(b)).length;
  const verbCount = ACTION_VERBS.filter(v => new RegExp(`\\b${v}\\b`, "i").test(fullText)).length;
  const bulletScore = Math.min(25, Math.round((quantified * 5) + (verbCount * 2)));

  const wordCount = fullText.split(/\s+/).filter(Boolean).length;
  const warnings: string[] = [];
  if (!data.contact.email) warnings.push("Missing email address");
  if (!data.contact.phone) warnings.push("Missing phone number");
  if (!data.contact.linkedin) warnings.push("Add a LinkedIn URL — ATS systems look for it");
  if (data.summary.length < 50) warnings.push("Summary is too short — aim for 3–4 impactful sentences");
  if (wordCount < 200) warnings.push("Resume is too brief — aim for 300–700 words");
  if (wordCount > 1000) warnings.push("Resume may be too long — trim to 1 page for <10 years experience");
  if (allBullets.length < 3) warnings.push("Add more experience bullet points — at least 2–3 per role");
  if (quantified === 0) warnings.push("No quantified achievements found — add metrics (%, $, users, time)");
  const formattingScore = Math.max(3, 15 - warnings.length * 3);

  const total = Math.min(100, keywordScore + sectionScore + bulletScore + formattingScore);

  const tips: string[] = [];
  if (quantified < 3) tips.push("Add 3+ quantified results (e.g., 'Reduced load time by 40%', 'Grew user base by 2x')");
  if (verbCount < 5) tips.push(`Start bullets with strong action verbs: ${ACTION_VERBS.slice(0, 5).join(", ")}`);
  if (!hasSummary) tips.push("Write a 3-sentence summary targeting your specific role");
  if (missingSkills.length > 5) tips.push(`Add relevant skills you have: ${missingSkills.slice(0, 4).join(", ")}`);
  if (!hasProjects) tips.push("Add 1–2 projects to demonstrate hands-on experience");

  return {
    score: total,
    breakdown: [
      { label: "Keyword Coverage", score: keywordScore, max: 35, detail: `${foundSkills.length} tech keywords found` },
      { label: "Section Completeness", score: sectionScore, max: 25, detail: `${sectionHits}/6 sections filled` },
      { label: "Impact Evidence", score: bulletScore, max: 25, detail: `${quantified} metrics, ${verbCount} action verbs` },
      { label: "ATS Formatting", score: formattingScore, max: 15, detail: `${warnings.length} formatting issues` },
    ],
    keywords: foundSkills.slice(0, 20),
    missing: missingSkills,
    warnings,
    tips,
  };
}

export async function enhanceWithAI(section: string, content: string, context: string, geminiKey: string): Promise<string> {
  const prompt = `You are an expert resume writer. Improve this "${section}" section to be more impactful, ATS-optimized, and FAANG-level professional.

CONTEXT: ${context}
CURRENT CONTENT:
${content}

Rules:
- For bullets: Use "Did X by doing Y, resulting in Z with metric" format. Start with strong action verbs.
- For summaries: 3-4 sentences, include target role, top 3 skills, and unique value.
- Quantify where possible (even estimates like "team of 4", "10+ features").
- Keep it concise and impactful.
- Return ONLY the improved text, no explanation, no markdown headers.`;

  const raw = await generateGeminiResponse(
    [{ role: "user", parts: [{ text: prompt }] }],
    "", geminiKey, 600
  );
  return raw.trim();
}
