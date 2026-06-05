import { Check } from "lucide-react";

const INTEREST_OPTIONS = [
  { id: "software", label: "Software Development", icon: "💻" },
  { id: "data-science", label: "Data Science & AI", icon: "📊" },
  { id: "product", label: "Product Management", icon: "🎯" },
  { id: "design", label: "UI/UX Design", icon: "🎨" },
  { id: "marketing", label: "Digital Marketing", icon: "📱" },
  { id: "finance", label: "Finance & Banking", icon: "💰" },
  { id: "consulting", label: "Consulting", icon: "📋" },
  { id: "govt", label: "Government Jobs", icon: "🏛️" },
  { id: "mba", label: "MBA / Business", icon: "📈" },
  { id: "healthcare", label: "Healthcare", icon: "🏥" },
  { id: "research", label: "Research & Academia", icon: "🔬" },
  { id: "entrepreneurship", label: "Entrepreneurship", icon: "🚀" },
];

interface InterestSelectorProps {
  selected: string[];
  onChange: (interests: string[]) => void;
}

export default function InterestSelector({ selected, onChange }: InterestSelectorProps) {
  const toggleInterest = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((i) => i !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {INTEREST_OPTIONS.map((interest) => {
        const isSelected = selected.includes(interest.id);
        return (
          <button
            key={interest.id}
            type="button"
            onClick={() => toggleInterest(interest.id)}
            className={`relative flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 text-left ${
              isSelected
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/30 bg-card"
            }`}
          >
            <span className="text-2xl">{interest.icon}</span>
            <span className="text-sm font-medium leading-tight">{interest.label}</span>
            {isSelected && (
              <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                <Check className="w-3 h-3 text-white" />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
