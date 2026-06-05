import { type ResumeData, type TemplateId } from "@/react-app/lib/resume";

export function ResumePreview({ data, template }: { data: ResumeData; template: TemplateId }) {
  const exp = data.experience.filter(e => e.company || e.role);
  const edu = data.education.filter(e => e.school || e.degree);
  const proj = data.projects.filter(p => p.name);

  if (template === "classic") return (
    <div style={{ fontFamily: '"Times New Roman", Times, serif', color: "#111", lineHeight: 1.45, fontSize: 11 }}>
      <div className="text-center border-b-2 border-black pb-3 mb-4">
        <h1 style={{ fontSize: 22, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em" }}>{data.contact.name || "Your Name"}</h1>
        <p style={{ fontSize: 10, marginTop: 4 }}>{[data.contact.email, data.contact.phone, data.contact.location, data.contact.linkedin].filter(Boolean).join(" • ")}</p>
      </div>
      {data.summary && <p className="mb-4" style={{ fontSize: 10.5, lineHeight: 1.6 }}>{data.summary}</p>}
      {exp.length > 0 && (
        <div className="mb-4">
          <h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", borderBottom: "1px solid #555", marginBottom: 6, paddingBottom: 2 }}>Experience</h2>
          {exp.map((e, i) => (
            <div key={i} className="mb-3">
              <div className="flex justify-between"><strong>{e.company}</strong><span style={{ fontStyle: "italic", fontSize: 10 }}>{e.date}</span></div>
              <div style={{ fontStyle: "italic", fontSize: 10, marginBottom: 3 }}>{e.role}</div>
              <ul style={{ paddingLeft: 18, margin: 0 }}>
                {e.bullets.filter(Boolean).map((b, j) => <li key={j} style={{ marginBottom: 2 }}>{b}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
      {edu.length > 0 && (
        <div className="mb-4">
          <h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", borderBottom: "1px solid #555", marginBottom: 6, paddingBottom: 2 }}>Education</h2>
          {edu.map((e, i) => (
            <div key={i} className="mb-2">
              <div className="flex justify-between"><strong>{e.school}</strong><span style={{ fontSize: 10 }}>{e.date}</span></div>
              <div className="flex justify-between" style={{ fontSize: 10 }}><span>{e.degree}</span>{e.gpa && <span>GPA: {e.gpa}</span>}</div>
            </div>
          ))}
        </div>
      )}
      {data.skills && (
        <div className="mb-4">
          <h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", borderBottom: "1px solid #555", marginBottom: 6, paddingBottom: 2 }}>Skills</h2>
          <p style={{ fontSize: 10 }}>{data.skills}</p>
        </div>
      )}
      {proj.length > 0 && (
        <div>
          <h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", borderBottom: "1px solid #555", marginBottom: 6, paddingBottom: 2 }}>Projects</h2>
          {proj.map((p, i) => (
            <div key={i} className="mb-2">
              <strong>{p.name}</strong>{p.tech && <span style={{ fontSize: 10, color: "#555", marginLeft: 6 }}>({p.tech})</span>}
              <p style={{ fontSize: 10, marginTop: 2 }}>{p.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (template === "executive") return (
    <div style={{ fontFamily: '"Georgia", serif', color: "#1a1a2e", lineHeight: 1.5, fontSize: 11 }}>
      <div className="text-center mb-6" style={{ borderBottom: "2px solid #1a1a2e", paddingBottom: 16 }}>
        <h1 style={{ fontSize: 26, fontWeight: 400, letterSpacing: "0.18em", textTransform: "uppercase", color: "#1a1a2e" }}>{data.contact.name || "Your Name"}</h1>
        {data.contact.title && <p style={{ fontSize: 11, letterSpacing: "0.1em", color: "#555", marginTop: 4, textTransform: "uppercase" }}>{data.contact.title}</p>}
        <p style={{ fontSize: 10, marginTop: 8, color: "#444" }}>{[data.contact.email, data.contact.phone, data.contact.location].filter(Boolean).join("  |  ")}</p>
      </div>
      {data.summary && <p className="mb-6 text-center" style={{ fontSize: 11, fontStyle: "italic", lineHeight: 1.7, color: "#333", maxWidth: "85%", margin: "0 auto 24px" }}>{data.summary}</p>}
      {exp.length > 0 && (
        <div className="mb-5" style={{ display: "grid", gridTemplateColumns: "80px 1fr", gap: "0 16px" }}>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#888", paddingTop: 2 }}>Experience</div>
          <div style={{ borderLeft: "1px solid #ccc", paddingLeft: 16 }}>
            {exp.map((e, i) => (
              <div key={i} className="mb-4 relative">
                <div style={{ position: "absolute", left: -20, top: 4, width: 8, height: 8, borderRadius: "50%", background: "#888" }} />
                <strong style={{ fontSize: 12 }}>{e.role}</strong>
                {e.company && <span style={{ fontSize: 11, color: "#555", marginLeft: 8 }}>at {e.company}</span>}
                <p style={{ fontSize: 9.5, textTransform: "uppercase", letterSpacing: "0.08em", color: "#888", marginBottom: 4 }}>{e.date}</p>
                <ul style={{ paddingLeft: 14, margin: 0 }}>
                  {e.bullets.filter(Boolean).map((b, j) => <li key={j} style={{ marginBottom: 2, fontSize: 10.5 }}>{b}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
      {edu.length > 0 && (
        <div className="mb-4" style={{ display: "grid", gridTemplateColumns: "80px 1fr", gap: "0 16px" }}>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#888", paddingTop: 2 }}>Education</div>
          <div style={{ borderLeft: "1px solid #ccc", paddingLeft: 16 }}>
            {edu.map((e, i) => (
              <div key={i} className="mb-2 relative">
                <div style={{ position: "absolute", left: -20, top: 4, width: 8, height: 8, borderRadius: "50%", background: "#888" }} />
                <strong style={{ fontSize: 11 }}>{e.degree}</strong>
                <p style={{ fontSize: 10, color: "#555" }}>{e.school}{e.date && ` · ${e.date}`}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {data.skills && (
        <div style={{ display: "grid", gridTemplateColumns: "80px 1fr", gap: "0 16px" }}>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#888", paddingTop: 2 }}>Skills</div>
          <div style={{ borderLeft: "1px solid #ccc", paddingLeft: 16 }}>
            <p style={{ fontSize: 10.5 }}>{data.skills}</p>
          </div>
        </div>
      )}
    </div>
  );

  if (template === "minimal") return (
    <div style={{ fontFamily: '"Inter", system-ui, sans-serif', color: "#111", lineHeight: 1.6, fontSize: 11 }}>
      <div className="mb-5">
        <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em", color: "#0f0f0f" }}>{data.contact.name || "Your Name"}</h1>
        {data.contact.title && <p style={{ fontSize: 12, color: "#555", marginTop: 2 }}>{data.contact.title}</p>}
        <p style={{ fontSize: 10, color: "#777", marginTop: 6 }}>{[data.contact.email, data.contact.phone, data.contact.location, data.contact.linkedin].filter(Boolean).join(" · ")}</p>
      </div>
      {data.summary && <p className="mb-5" style={{ fontSize: 11, color: "#333", borderLeft: "2px solid #ddd", paddingLeft: 10 }}>{data.summary}</p>}
      {exp.length > 0 && (
        <div className="mb-5">
          <h2 style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#888", marginBottom: 10 }}>Experience</h2>
          {exp.map((e, i) => (
            <div key={i} className="mb-4">
              <div className="flex justify-between items-baseline"><strong style={{ fontSize: 12 }}>{e.role}</strong><span style={{ fontSize: 10, color: "#888" }}>{e.date}</span></div>
              <p style={{ fontSize: 10.5, color: "#555", marginBottom: 4 }}>{e.company}</p>
              <ul style={{ paddingLeft: 14, margin: 0 }}>
                {e.bullets.filter(Boolean).map((b, j) => <li key={j} style={{ marginBottom: 2, fontSize: 10.5, color: "#333" }}>{b}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
      {data.skills && (
        <div className="mb-5">
          <h2 style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#888", marginBottom: 6 }}>Skills</h2>
          <div className="flex flex-wrap gap-1.5">
            {data.skills.split(",").map(s => s.trim()).filter(Boolean).map((s, i) => (
              <span key={i} style={{ padding: "2px 8px", borderRadius: 4, background: "#f3f4f6", fontSize: 10, color: "#444" }}>{s}</span>
            ))}
          </div>
        </div>
      )}
      {edu.length > 0 && (
        <div className="mb-5">
          <h2 style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#888", marginBottom: 8 }}>Education</h2>
          {edu.map((e, i) => (
            <div key={i} className="mb-2">
              <div className="flex justify-between"><strong style={{ fontSize: 12 }}>{e.degree}</strong><span style={{ fontSize: 10, color: "#888" }}>{e.date}</span></div>
              <p style={{ fontSize: 10, color: "#666" }}>{e.school}{e.gpa && ` · ${e.gpa}`}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Modern (default)
  return (
    <div style={{ fontFamily: '"Inter", system-ui, sans-serif', color: "#0f172a", lineHeight: 1.5, fontSize: 11 }}>
      <div className="mb-5">
        <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.03em", color: "#0f172a" }}>{data.contact.name || "Your Name"}</h1>
        <h2 style={{ fontSize: 13, fontWeight: 500, color: "#2563eb", marginTop: 3 }}>{data.contact.title}</h2>
        <div className="flex flex-wrap gap-4 mt-2" style={{ fontSize: 10, color: "#475569" }}>
          {data.contact.email && <span>{data.contact.email}</span>}
          {data.contact.phone && <span>{data.contact.phone}</span>}
          {data.contact.location && <span>{data.contact.location}</span>}
          {data.contact.linkedin && <span>{data.contact.linkedin}</span>}
          {data.contact.website && <span>{data.contact.website}</span>}
        </div>
      </div>
      {data.summary && (
        <div className="mb-5">
          <p style={{ fontSize: 11.5, color: "#334155", lineHeight: 1.65 }}>{data.summary}</p>
        </div>
      )}
      {exp.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-3"><h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#0f172a" }}>Experience</h2><div style={{ flex: 1, height: 1, background: "#e2e8f0" }} /></div>
          {exp.map((e, i) => (
            <div key={i} className="mb-4">
              <div className="flex justify-between items-baseline mb-0.5">
                <h3 style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{e.role}</h3>
                <span style={{ fontSize: 10, fontWeight: 500, color: "#64748b", background: "#f1f5f9", padding: "1px 6px", borderRadius: 4 }}>{e.date}</span>
              </div>
              <p style={{ fontSize: 11, fontWeight: 600, color: "#2563eb", marginBottom: 5 }}>{e.company}</p>
              <ul style={{ paddingLeft: 14, margin: 0 }}>
                {e.bullets.filter(Boolean).map((b, j) => (
                  <li key={j} style={{ marginBottom: 3, fontSize: 11, color: "#334155" }}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {edu.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-3"><h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#0f172a" }}>Education</h2><div style={{ flex: 1, height: 1, background: "#e2e8f0" }} /></div>
          {edu.map((e, i) => (
            <div key={i} className="mb-2 flex justify-between items-start">
              <div><h3 style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{e.degree}</h3><p style={{ fontSize: 11, color: "#475569" }}>{e.school}</p></div>
              <div className="text-right"><p style={{ fontSize: 10, color: "#64748b" }}>{e.date}</p>{e.gpa && <p style={{ fontSize: 10, color: "#64748b" }}>{e.gpa}</p>}</div>
            </div>
          ))}
        </div>
      )}
      {data.skills && (
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-3"><h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#0f172a" }}>Skills</h2><div style={{ flex: 1, height: 1, background: "#e2e8f0" }} /></div>
          <div className="flex flex-wrap gap-1.5">
            {data.skills.split(",").map(s => s.trim()).filter(Boolean).map((s, i) => (
              <span key={i} style={{ padding: "2px 8px", borderRadius: 4, background: "#eff6ff", border: "1px solid #bfdbfe", fontSize: 10, color: "#1d4ed8" }}>{s}</span>
            ))}
          </div>
        </div>
      )}
      {proj.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-3"><h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#0f172a" }}>Projects</h2><div style={{ flex: 1, height: 1, background: "#e2e8f0" }} /></div>
          {proj.map((p, i) => (
            <div key={i} className="mb-2">
              <strong style={{ fontSize: 12, color: "#0f172a" }}>{p.name}</strong>
              {p.tech && <span style={{ fontSize: 10, color: "#64748b", marginLeft: 6 }}>· {p.tech}</span>}
              {p.description && <p style={{ fontSize: 10.5, color: "#475569", marginTop: 2 }}>{p.description}</p>}
            </div>
          ))}
        </div>
      )}
      {data.certifications && (
        <div>
          <div className="flex items-center gap-2 mb-3"><h2 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#0f172a" }}>Certifications</h2><div style={{ flex: 1, height: 1, background: "#e2e8f0" }} /></div>
          <p style={{ fontSize: 10.5, color: "#334155" }}>{data.certifications}</p>
        </div>
      )}
    </div>
  );
}
