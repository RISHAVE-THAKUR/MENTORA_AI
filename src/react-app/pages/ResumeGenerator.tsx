import { useState, useCallback } from "react";
import MainLayout from "@/react-app/components/layout/MainLayout";
import { FileText, Download, User, Briefcase, GraduationCap, Code, Sparkles, Loader2, Plus, Trash2, AlertCircle, Zap } from "lucide-react";
import { useAuth } from "@/react-app/lib/auth";
import { getGeminiKey } from "@/react-app/lib/gemini";

// Components
import { AtsPanel } from "@/react-app/components/resume/AtsPanel";
import { ResumePreview } from "@/react-app/components/resume/ResumePreview";
import { Section, inp, ta } from "@/react-app/components/resume/EditorUI";

// Lib
import { 
  scoreResume, 
  enhanceWithAI, 
  type ResumeData, 
  type TemplateId, 
  type ContactInfo, 
  type ExperienceEntry, 
  type EducationEntry, 
  type ProjectEntry, 
  type AtsResult 
} from "@/react-app/lib/resume";

const printCSS = `
  @media print {
    body * { visibility: hidden !important; }
    #printable-resume, #printable-resume * { visibility: visible !important; }
    #printable-resume { position: fixed; top: 0; left: 0; width: 100%; height: 100%; margin: 0; padding: 2cm; background: white; box-shadow: none; border: none; z-index: 99999; }
    @page { size: A4; margin: 0; }
  }
`;

const makeId = () => Math.random().toString(36).slice(2, 9);

const defaultData: ResumeData = {
  contact: {
    name: "Alex Chen", title: "Senior Software Engineer",
    email: "alex@example.com", phone: "+1 (555) 010-0202",
    location: "San Francisco, CA", linkedin: "linkedin.com/in/alexchen",
    website: "alexchen.dev",
  },
  summary: "Results-driven Software Engineer with 6+ years building scalable, high-performance web applications. Proven track record of optimizing backend systems, shipping customer-facing features, and leading cross-functional teams. Passionate about clean architecture and developer experience.",
  experience: [
    {
      id: makeId(), company: "Stripe", role: "Senior Software Engineer",
      date: "Jan 2022 – Present",
      bullets: [
        "Architected a zero-downtime migration of 3 legacy Rails services to Go microservices, reducing p99 latency by 62%.",
        "Led a team of 5 engineers to ship the Stripe Checkout redesign, improving conversion rate by 18% (tracked via A/B test with 2M+ users).",
        "Reduced API error rates by 40% by implementing circuit breakers and graceful degradation across 12 services.",
      ],
    },
    {
      id: makeId(), company: "Airbnb", role: "Software Engineer II",
      date: "Mar 2019 – Dec 2021",
      bullets: [
        "Built real-time availability search using Elasticsearch and Redis, serving 50M+ queries/day with <100ms response time.",
        "Improved test coverage from 42% to 91% by introducing property-based testing across 8 core booking modules.",
        "Mentored 3 junior engineers and established bi-weekly architectural review sessions adopted team-wide.",
      ],
    },
  ],
  education: [
    { id: makeId(), degree: "B.S. Computer Science", school: "UC Berkeley", date: "2015 – 2019", gpa: "3.87/4.0" },
  ],
  skills: "Go, TypeScript, React, Python, PostgreSQL, Redis, Elasticsearch, AWS, Docker, Kubernetes, gRPC, GraphQL, Terraform, CI/CD, System Design",
  projects: [
    { id: makeId(), name: "OpenCareer", tech: "Next.js, Gemini AI, Postgres", description: "Open-source AI-powered job tracking app with 800+ GitHub stars and 1,200 monthly active users." },
  ],
  certifications: "AWS Solutions Architect – Associate (2023) · Google Cloud Professional Data Engineer (2022)",
};

export default function ResumeGeneratorPage() {
  const { profile } = useAuth();
  const geminiKey = getGeminiKey();
  const [data, setData] = useState<ResumeData>(defaultData);
  const [template, setTemplate] = useState<TemplateId>("modern");
  const [atsResult, setAtsResult] = useState<AtsResult>(() => scoreResume(defaultData));
  const [enhancing, setEnhancing] = useState<string | null>(null);
  const [aiError, setAiError] = useState("");

  const updateData = useCallback((patch: Partial<ResumeData> | ((d: ResumeData) => ResumeData)) => {
    setData(prev => {
      const next = typeof patch === "function" ? patch(prev) : { ...prev, ...patch };
      setAtsResult(scoreResume(next));
      return next;
    });
  }, []);

  const updContact = (k: keyof ContactInfo, v: string) =>
    updateData(d => ({ ...d, contact: { ...d.contact, [k]: v } }));

  const addExp = () => updateData(d => ({ ...d, experience: [...d.experience, { id: makeId(), company: "", role: "", date: "", bullets: ["", ""] }] }));
  const removeExp = (id: string) => updateData(d => ({ ...d, experience: d.experience.filter(e => e.id !== id) }));
  const updateExp = (id: string, k: keyof ExperienceEntry, v: string | string[]) =>
    updateData(d => ({ ...d, experience: d.experience.map(e => e.id === id ? { ...e, [k]: v } : e) }));
  const updateBullet = (expId: string, bi: number, val: string) =>
    updateData(d => ({
      ...d, experience: d.experience.map(e =>
        e.id === expId ? { ...e, bullets: e.bullets.map((b, i) => i === bi ? val : b) } : e)
    }));
  const addBullet = (expId: string) =>
    updateData(d => ({ ...d, experience: d.experience.map(e => e.id === expId ? { ...e, bullets: [...e.bullets, ""] } : e) }));
  const removeBullet = (expId: string, bi: number) =>
    updateData(d => ({ ...d, experience: d.experience.map(e => e.id === expId ? { ...e, bullets: e.bullets.filter((_, i) => i !== bi) } : e) }));

  const addEdu = () => updateData(d => ({ ...d, education: [...d.education, { id: makeId(), degree: "", school: "", date: "", gpa: "" }] }));
  const removeEdu = (id: string) => updateData(d => ({ ...d, education: d.education.filter(e => e.id !== id) }));
  const updateEdu = (id: string, k: keyof EducationEntry, v: string) =>
    updateData(d => ({ ...d, education: d.education.map(e => e.id === id ? { ...e, [k]: v } : e) }));

  const addProj = () => updateData(d => ({ ...d, projects: [...d.projects, { id: makeId(), name: "", tech: "", description: "" }] }));
  const removeProj = (id: string) => updateData(d => ({ ...d, projects: d.projects.filter(p => p.id !== id) }));
  const updateProj = (id: string, k: keyof ProjectEntry, v: string) =>
    updateData(d => ({ ...d, projects: d.projects.map(p => p.id === id ? { ...p, [k]: v } : p) }));

  const fillFromProfile = () => {
    if (profile) {
      updateData(d => ({
        ...d,
        contact: { ...d.contact, name: profile.name || d.contact.name },
        summary: profile.bio || d.summary,
        skills: profile.skills?.join(", ") || d.skills,
      }));
    }
  };

  const enhanceSection = async (sectionKey: string, content: string, context: string) => {
    if (!geminiKey || enhancing) return;
    setEnhancing(sectionKey);
    setAiError("");
    try {
      const improved = await enhanceWithAI(sectionKey, content, context, geminiKey);
      if (sectionKey === "summary") {
        updateData({ summary: improved });
      } else if (sectionKey.startsWith("exp-bullets-")) {
        const expId = sectionKey.replace("exp-bullets-", "");
        const bullets = improved.split("\n").filter(b => b.trim()).map(b => b.replace(/^[-•*]\s*/, ""));
        updateData(d => ({ ...d, experience: d.experience.map(e => e.id === expId ? { ...e, bullets } : e) }));
      } else if (sectionKey === "skills") {
        updateData({ skills: improved });
      }
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "AI enhancement failed");
    } finally {
      setEnhancing(null);
    }
  };

  const TEMPLATES: { id: TemplateId; label: string; accent: string }[] = [
    { id: "modern", label: "Modern Tech", accent: "#2563eb" },
    { id: "classic", label: "Classic ATS", accent: "#111" },
    { id: "executive", label: "Executive", accent: "#6b7280" },
    { id: "minimal", label: "Minimal", accent: "#0f172a" },
  ];

  return (
    <MainLayout>
      <style>{printCSS}</style>

      <div className="flex flex-col xl:flex-row gap-6" style={{ maxWidth: 1440, margin: "0 auto" }}>

        {/* ─── LEFT COLUMN: Editor ── */}
        <div className="w-full xl:w-[400px] flex-shrink-0 space-y-4">

          {/* Header */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: "linear-gradient(135deg, hsl(199 89% 45%), hsl(263 70% 60%))", boxShadow: "0 4px 16px hsl(199 89% 45% / 0.3)" }}>
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-foreground">Resume Builder</h1>
              <p className="text-xs text-muted-foreground">ATS-optimized · Live score · AI enhancement · 4 templates</p>
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex gap-2">
            <button onClick={fillFromProfile}
              className="flex-1 py-2 rounded-xl text-xs font-bold transition-all hover:opacity-90"
              style={{ background: "hsl(239 84% 67% / 0.15)", color: "hsl(239 84% 72%)", border: "1px solid hsl(239 84% 67% / 0.3)" }}>
              ✦ Fill from Profile
            </button>
            <button onClick={() => updateData(defaultData)}
              className="flex-1 py-2 rounded-xl text-xs font-bold transition-all hover:opacity-90"
              style={{ background: "hsl(222 40% 10%)", color: "hsl(220 10% 55%)", border: "1px solid hsl(222 30% 18%)" }}>
              Reset Example
            </button>
          </div>

          {aiError && (
            <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl"
              style={{ background: "hsl(0 84% 60% / 0.08)", border: "1px solid hsl(0 84% 60% / 0.25)", color: "hsl(0 84% 65%)" }}>
              <AlertCircle size={12} /> {aiError}
              <button className="ml-auto opacity-60 hover:opacity-100" onClick={() => setAiError("")}>✕</button>
            </div>
          )}

          {/* Scrollable form */}
          <div className="space-y-3 overflow-y-auto pb-16 pr-1" style={{ maxHeight: "calc(100vh - 220px)" }}>

            {/* Contact */}
            <Section title="Contact Details" icon={User} color="hsl(239 84% 67%)">
              <input value={data.contact.name} onChange={e => updContact("name", e.target.value)} placeholder="Full Name" className={inp} />
              <input value={data.contact.title} onChange={e => updContact("title", e.target.value)} placeholder="Professional Title" className={inp} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input value={data.contact.email} onChange={e => updContact("email", e.target.value)} placeholder="Email" className={inp} />
                <input value={data.contact.phone} onChange={e => updContact("phone", e.target.value)} placeholder="Phone" className={inp} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input value={data.contact.location} onChange={e => updContact("location", e.target.value)} placeholder="City, State" className={inp} />
                <input value={data.contact.linkedin} onChange={e => updContact("linkedin", e.target.value)} placeholder="LinkedIn URL" className={inp} />
              </div>
              <input value={data.contact.website} onChange={e => updContact("website", e.target.value)} placeholder="Website / GitHub" className={inp} />
            </Section>

            {/* Summary */}
            <Section title="Professional Summary" icon={FileText} color="hsl(199 89% 60%)">
              <textarea value={data.summary} onChange={e => updateData({ summary: e.target.value })}
                rows={4} placeholder="Write a compelling summary targeting your specific role…" className={ta} />
              {geminiKey && (
                <button onClick={() => enhanceSection("summary", data.summary, `Target role: ${data.contact.title}`)}
                  disabled={!!enhancing || !data.summary.trim()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40 transition-all hover:opacity-90"
                  style={{ background: "hsl(263 70% 60% / 0.15)", color: "hsl(263 70% 72%)", border: "1px solid hsl(263 70% 60% / 0.3)" }}>
                  {enhancing === "summary" ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
                  AI Enhance Summary
                </button>
              )}
            </Section>

            {/* Experience */}
            <Section title="Work Experience" icon={Briefcase} color="hsl(38 92% 55%)">
              {data.experience.map((exp) => (
                <div key={exp.id} className="space-y-2 rounded-xl p-3"
                  style={{ background: "hsl(222 40% 6%)", border: "1px solid hsl(222 30% 14%)" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "hsl(38 92% 55%)" }}>Position</span>
                    <button onClick={() => removeExp(exp.id)} className="text-muted-foreground hover:text-red-400 transition-colors">
                      <Trash2 size={11} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input value={exp.company} onChange={e => updateExp(exp.id, "company", e.target.value)} placeholder="Company" className={inp} />
                    <input value={exp.date} onChange={e => updateExp(exp.id, "date", e.target.value)} placeholder="Jan 2022 – Present" className={inp} />
                  </div>
                  <input value={exp.role} onChange={e => updateExp(exp.id, "role", e.target.value)} placeholder="Job Title" className={inp} />
                  <div className="space-y-1.5">
                    {exp.bullets.map((b, i) => (
                      <div key={i} className="flex gap-1.5 items-start">
                        <span className="text-muted-foreground mt-2 text-[10px] flex-shrink-0">•</span>
                        <textarea value={b} onChange={e => updateBullet(exp.id, i, e.target.value)}
                          rows={2} placeholder={`Achievement ${i + 1} — start with a verb, include metrics`} className={`${ta} flex-1`} />
                        <button onClick={() => removeBullet(exp.id, i)} className="mt-2 text-muted-foreground hover:text-red-400 flex-shrink-0">
                          <Trash2 size={9} />
                        </button>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <button onClick={() => addBullet(exp.id)}
                        className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg transition-colors"
                        style={{ color: "hsl(38 92% 55%)", background: "hsl(38 92% 55% / 0.08)" }}>
                        <Plus size={9} /> Add bullet
                      </button>
                      {geminiKey && (
                        <button
                          onClick={() => enhanceSection(`exp-bullets-${exp.id}`, exp.bullets.filter(Boolean).join("\n"), `Role: ${exp.role} at ${exp.company}`)}
                          disabled={!!enhancing || !exp.bullets.some(Boolean)}
                          className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg transition-colors disabled:opacity-40"
                          style={{ color: "hsl(263 70% 72%)", background: "hsl(263 70% 60% / 0.08)" }}>
                          {enhancing === `exp-bullets-${exp.id}` ? <Loader2 size={9} className="animate-spin" /> : <Sparkles size={9} />}
                          AI Rewrite
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <button onClick={addExp}
                className="w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all hover:opacity-90"
                style={{ background: "hsl(38 92% 55% / 0.08)", color: "hsl(38 92% 60%)", border: "1px dashed hsl(38 92% 55% / 0.35)" }}>
                <Plus size={13} /> Add Position
              </button>
            </Section>

            {/* Education */}
            <Section title="Education" icon={GraduationCap} color="hsl(160 84% 50%)">
              {data.education.map(e => (
                <div key={e.id} className="space-y-2 rounded-xl p-3"
                  style={{ background: "hsl(222 40% 6%)", border: "1px solid hsl(222 30% 14%)" }}>
                  <div className="flex justify-between"><span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "hsl(160 84% 50%)" }}>Institution</span><button onClick={() => removeEdu(e.id)}><Trash2 size={11} className="text-muted-foreground" /></button></div>
                  <input value={e.school} onChange={v => updateEdu(e.id, "school", v.target.value)} placeholder="School Name" className={inp} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input value={e.degree} onChange={v => updateEdu(e.id, "degree", v.target.value)} placeholder="Degree" className={inp} />
                    <input value={e.date} onChange={v => updateEdu(e.id, "date", v.target.value)} placeholder="2018 – 2022" className={inp} />
                  </div>
                  <input value={e.gpa} onChange={v => updateEdu(e.id, "gpa", v.target.value)} placeholder="GPA (e.g. 3.9/4.0)" className={inp} />
                </div>
              ))}
              <button onClick={addEdu} className="w-full py-2 rounded-xl text-xs font-bold text-emerald-400 border border-dashed border-emerald-500/30" style={{ background: "hsl(160 84% 50% / 0.05)" }}>
                <Plus size={13} className="inline mr-1" /> Add Education
              </button>
            </Section>

            {/* Skills */}
            <Section title="Skills & Tech" icon={Code} color="hsl(199 89% 55%)">
              <textarea value={data.skills} onChange={e => updateData({ skills: e.target.value })}
                rows={3} placeholder="Comma-separated skills (e.g. React, Python, AWS)" className={ta} />
            </Section>

            {/* Projects */}
            <Section title="Projects" icon={Zap} color="hsl(263 70% 60%)">
              {data.projects.map(p => (
                <div key={p.id} className="space-y-2 rounded-xl p-3"
                  style={{ background: "hsl(222 40% 6%)", border: "1px solid hsl(222 30% 14%)" }}>
                  <div className="flex justify-between"><span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "hsl(263 70% 60%)" }}>Project</span><button onClick={() => removeProj(p.id)}><Trash2 size={11} className="text-muted-foreground" /></button></div>
                  <input value={p.name} onChange={v => updateProj(p.id, "name", v.target.value)} placeholder="Project Name" className={inp} />
                  <input value={p.tech} onChange={v => updateProj(p.id, "tech", v.target.value)} placeholder="Tech Stack" className={inp} />
                  <textarea value={p.description} onChange={v => updateProj(p.id, "description", v.target.value)} rows={2} placeholder="Brief description" className={ta} />
                </div>
              ))}
              <button onClick={addProj} className="w-full py-2 rounded-xl text-xs font-bold text-violet-400 border border-dashed border-violet-500/30" style={{ background: "hsl(263 70% 60% / 0.05)" }}>
                <Plus size={13} className="inline mr-1" /> Add Project
              </button>
            </Section>

          </div>
        </div>

        {/* ─── RIGHT COLUMN: Preview ── */}
        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "hsl(222 40% 8%)", border: "1px solid hsl(222 30% 16%)" }}>
              {TEMPLATES.map(t => (
                <button key={t.id} onClick={() => setTemplate(t.id)}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all"
                  style={{
                    background: template === t.id ? "hsl(222 40% 14%)" : "transparent",
                    color: template === t.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                    border: template === t.id ? "1px solid hsl(var(--primary) / 0.3)" : "1px solid transparent",
                  }}>
                  {t.label}
                </button>
              ))}
            </div>

            <button onClick={() => window.print()}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-2 transition-all hover:scale-[1.02]"
              style={{ background: "linear-gradient(135deg, hsl(239 84% 60%), hsl(263 70% 60%))", boxShadow: "0 4px 16px hsl(239 84% 60% / 0.35)" }}>
              <Download size={14} /> Export PDF / Print
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">
            {/* Paper Preview */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-violet-600 rounded-lg blur opacity-10 group-hover:opacity-20 transition duration-1000" />
              <div id="printable-resume" className="relative w-full bg-white shadow-2xl rounded-sm p-[1.5cm] min-h-[29.7cm] overflow-hidden"
                style={{ boxShadow: "0 0 50px rgba(0,0,0,0.5)" }}>
                <ResumePreview data={data} template={template} />
              </div>
            </div>

            {/* ATS Panel */}
            <div className="sticky top-4">
              <AtsPanel result={atsResult} />
            </div>
          </div>
        </div>

      </div>
    </MainLayout>
  );
}
