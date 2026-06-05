import { useState } from "react";
import { User, Heart, Sparkles, GraduationCap, Target, Loader2, CheckCircle2, FileText } from "lucide-react";
import { Input } from "@/react-app/components/ui/input";
import { Textarea } from "@/react-app/components/ui/textarea";
import { Button } from "@/react-app/components/ui/button";
import { Label } from "@/react-app/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/react-app/components/ui/select";
import InterestSelector from "./InterestSelector";
import SkillsInput from "./SkillsInput";
import { ProfileData } from "@/react-app/lib/auth";

const EDUCATION_LEVELS = [
  { value: "high-school", label: "High School" },
  { value: "bachelors", label: "Bachelor's Degree" },
  { value: "masters", label: "Master's Degree" },
  { value: "phd", label: "PhD / Doctorate" },
  { value: "diploma", label: "Diploma / Certificate" },
  { value: "self-taught", label: "Self-taught" },
];

interface ProfileFormProps {
  initialData?: Partial<ProfileData>;
  onSave: (data: ProfileData) => Promise<void>;
  saving?: boolean;
  saved?: boolean;
}

export default function ProfileForm({ initialData, onSave, saving: externalSaving, saved: externalSaved }: ProfileFormProps) {
  const [formData, setFormData] = useState<ProfileData>({
    name: initialData?.name || "",
    email: initialData?.email || "",
    bio: initialData?.bio || "",
    interests: initialData?.interests || [],
    skills: initialData?.skills || [],
    educationLevel: initialData?.educationLevel || "",
    educationField: initialData?.educationField || "",
    educationInstitution: initialData?.educationInstitution || "",
    yearsExperience: initialData?.yearsExperience || "",
    goalShortTerm: initialData?.goalShortTerm || "",
    goalLongTerm: initialData?.goalLongTerm || "",
    avatarColor: initialData?.avatarColor || "#10b981",
  });

  const [localSaving, setLocalSaving] = useState(false);
  const [localSaved, setLocalSaved] = useState(false);

  const saving = externalSaving ?? localSaving;
  const saved = externalSaved ?? localSaved;

  const updateField = <K extends keyof ProfileData>(field: K, value: ProfileData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (localSaved) setLocalSaved(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (externalSaving !== undefined) {
      await onSave(formData);
    } else {
      setLocalSaving(true);
      try {
        await onSave(formData);
        setLocalSaved(true);
        setTimeout(() => setLocalSaved(false), 3000);
      } catch (error) {
        console.error("Failed to save profile:", error);
      } finally {
        setLocalSaving(false);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Info Section */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <User className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold">Basic Information</h2>
            <p className="text-sm text-muted-foreground">Let's start with the basics</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Your Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="John Doe"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email (optional)</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="john@example.com"
            />
          </div>
        </div>
      </section>

      {/* Bio Section */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center">
            <FileText className="w-5 h-5 text-sky-500" />
          </div>
          <div>
            <h2 className="font-semibold">About You</h2>
            <p className="text-sm text-muted-foreground">A quick intro about yourself</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="bio">Short Bio</Label>
          <Textarea
            id="bio"
            value={formData.bio}
            onChange={(e) => updateField("bio", e.target.value)}
            placeholder="e.g., Aspiring software engineer with a passion for AI and product design..."
            rows={3}
          />
        </div>
      </section>

      {/* Interests Section */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
            <Heart className="w-5 h-5 text-rose-500" />
          </div>
          <div>
            <h2 className="font-semibold">Career Interests</h2>
            <p className="text-sm text-muted-foreground">Select fields that excite you (choose multiple)</p>
          </div>
        </div>

        <InterestSelector
          selected={formData.interests}
          onChange={(interests) => updateField("interests", interests)}
        />
      </section>

      {/* Skills Section */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h2 className="font-semibold">Your Skills</h2>
            <p className="text-sm text-muted-foreground">What can you already do well?</p>
          </div>
        </div>

        <SkillsInput
          skills={formData.skills}
          onChange={(skills) => updateField("skills", skills)}
        />
      </section>

      {/* Education Section */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-violet-500" />
          </div>
          <div>
            <h2 className="font-semibold">Education Background</h2>
            <p className="text-sm text-muted-foreground">Tell us about your educational journey</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Highest Education Level</Label>
            <Select
              value={formData.educationLevel}
              onValueChange={(value) => updateField("educationLevel", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select level" />
              </SelectTrigger>
              <SelectContent>
                {EDUCATION_LEVELS.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="experience">Years of Experience</Label>
            <Select
              value={formData.yearsExperience}
              onValueChange={(value) => updateField("yearsExperience", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select experience" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Fresh / No experience</SelectItem>
                <SelectItem value="1">Less than 1 year</SelectItem>
                <SelectItem value="2">1-2 years</SelectItem>
                <SelectItem value="4">3-5 years</SelectItem>
                <SelectItem value="7">5-10 years</SelectItem>
                <SelectItem value="10">10+ years</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="field">Field of Study</Label>
            <Input
              id="field"
              value={formData.educationField}
              onChange={(e) => updateField("educationField", e.target.value)}
              placeholder="e.g., Computer Science, Business..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="institution">Institution (optional)</Label>
            <Input
              id="institution"
              value={formData.educationInstitution}
              onChange={(e) => updateField("educationInstitution", e.target.value)}
              placeholder="e.g., MIT, Stanford..."
            />
          </div>
        </div>
      </section>

      {/* Goals Section */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
            <Target className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h2 className="font-semibold">Career Goals</h2>
            <p className="text-sm text-muted-foreground">What do you want to achieve?</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shortTerm">Short-term Goal (6-12 months)</Label>
            <Textarea
              id="shortTerm"
              value={formData.goalShortTerm}
              onChange={(e) => updateField("goalShortTerm", e.target.value)}
              placeholder="e.g., Get my first internship in data science, Learn Python and SQL..."
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="longTerm">Long-term Goal (3-5 years)</Label>
            <Textarea
              id="longTerm"
              value={formData.goalLongTerm}
              onChange={(e) => updateField("goalLongTerm", e.target.value)}
              placeholder="e.g., Become a senior data scientist at a top tech company..."
              rows={3}
            />
          </div>
        </div>
      </section>

      {/* Submit */}
      <div className="flex items-center justify-between pb-4">
        <div>
          {saved && (
            <span className="inline-flex items-center gap-2 text-sm text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
              Profile saved successfully!
            </span>
          )}
        </div>
        <Button type="submit" size="lg" disabled={saving} className="min-w-[160px]">
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Profile"
          )}
        </Button>
      </div>
    </form>
  );
}
