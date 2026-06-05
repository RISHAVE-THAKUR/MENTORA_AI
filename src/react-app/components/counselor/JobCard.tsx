import { MapPin, DollarSign, Zap, ExternalLink, Building2 } from "lucide-react";
import { formatSalary, daysAgo, type Job } from "@/react-app/lib/jobsearch";

export function JobCard({ job }: { job: Job }) {
  return (
    <div className="rounded-xl p-3 transition-all hover:scale-[1.01]"
      style={{ background: "hsl(222 40% 9%)", border: "1px solid hsl(222 30% 16%)" }}>
      <div className="flex items-start gap-2.5 mb-2">
        {job.employer_logo
          ? <img src={job.employer_logo} alt="" className="w-8 h-8 rounded-lg object-contain flex-shrink-0" style={{ background: "white", padding: 3 }} />
          : <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "hsl(263 70% 60% / 0.15)" }}><Building2 size={13} style={{ color: "#c084fc" }} /></div>
        }
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-foreground truncate">{job.job_title}</p>
          <p className="text-[10px] text-muted-foreground truncate">{job.employer_name}</p>
        </div>
        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0"
          style={{ background: "hsl(263 70% 60% / 0.1)", color: "#c084fc" }}>
          {daysAgo(job.job_posted_at_datetime_utc)}
        </span>
      </div>
      <div className="flex flex-wrap gap-2 text-[9px] text-muted-foreground mb-2">
        {[job.job_city, job.job_state].filter(Boolean).join(", ") && (
          <span className="flex items-center gap-0.5"><MapPin size={8} />{[job.job_city, job.job_state].filter(Boolean).join(", ")}</span>
        )}
        {formatSalary(job) && (
          <span className="flex items-center gap-0.5 font-semibold" style={{ color: "#34d399" }}><DollarSign size={8} />{formatSalary(job)}</span>
        )}
        {job.job_is_remote && <span className="flex items-center gap-0.5 font-semibold" style={{ color: "#6a88ff" }}><Zap size={8} />Remote</span>}
      </div>
      <a href={job.job_apply_link} target="_blank" rel="noopener noreferrer"
        className="flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-bold text-white transition-all hover:opacity-90"
        style={{ background: "linear-gradient(135deg, hsl(263 70% 55%), hsl(239 84% 60%))" }}>
        Apply <ExternalLink size={9} />
      </a>
    </div>
  );
}
