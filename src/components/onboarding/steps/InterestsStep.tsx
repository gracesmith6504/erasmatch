import { useEffect, useRef, useState } from "react";
import { OnboardingLayout } from "../OnboardingLayout";
import { Button } from "@/components/ui/button";
import { PERSONALITY_TAG_GROUPS } from "@/components/profile/constants";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Check } from "lucide-react";
import type { ProfileUpdate } from "../types";
import { LOOKING_FOR_OPTIONS } from "@/components/profile/components/LookingForSection";

type InterestsStepProps = {
  initialValue: string[];
  initialLookingFor?: string[];
  onComplete: () => void;
  onBack: () => void;
  onUpdateProfile: (data: ProfileUpdate) => Promise<boolean>;
};

export const InterestsStep = ({
  initialValue,
  initialLookingFor = [],
  onComplete,
  onBack,
  onUpdateProfile,
}: InterestsStepProps) => {
  const [selectedTags, setSelectedTags] = useState<string[]>(initialValue || []);
  const [lookingFor, setLookingFor] = useState<string[]>(initialLookingFor);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // The profile can arrive after this step mounts: pick up its saved choices
  // unless the student has already tapped something here.
  const lookingForTouched = useRef(false);
  const initialKey = initialLookingFor.join(",");
  useEffect(() => {
    if (!lookingForTouched.current) setLookingFor(initialKey ? initialKey.split(",") : []);
  }, [initialKey]);

  const toggleLookingFor = (value: string) => {
    lookingForTouched.current = true;
    setLookingFor(prev => (prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]));
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const success = await onUpdateProfile({
        personality_tags: selectedTags,
        looking_for: lookingFor,
      });
      if (success) onComplete();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <OnboardingLayout
      currentStep={5}
      totalSteps={6}
      onBack={onBack}
    >
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <span className="text-5xl" role="img" aria-label="sparkles">✨</span>
          </div>
          <h1 className="text-2xl font-display font-bold mb-2 text-foreground">
            What are you into?
          </h1>
          <p className="text-sm text-muted-foreground">
            Pick at least 3 to get better matches with like-minded students.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-foreground mb-2">I'm also looking for</p>
            <div className="grid grid-cols-2 gap-2">
              {LOOKING_FOR_OPTIONS.map((option) => {
                const isSelected = lookingFor.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    onClick={() => toggleLookingFor(option.value)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected
                        ? "border-accent bg-accent/10 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-accent/50 hover:text-foreground"
                    }`}
                  >
                    <span aria-hidden="true">{option.icon}</span>
                    <span className="flex-1">{option.label}</span>
                    {isSelected && <Check className="h-4 w-4 text-accent" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-card rounded-xl shadow-sm border border-border p-4 space-y-4 max-h-[38vh] overflow-y-auto">
            {PERSONALITY_TAG_GROUPS.map((group) => (
              <div key={group.name}>
                <p className="text-xs font-medium text-muted-foreground/70 uppercase tracking-wider mb-2">
                  {group.name}
                </p>
                <div className="flex flex-wrap gap-2">
                  {group.tags.map((tag) => {
                    const isSelected = selectedTags.includes(tag.value);
                    return (
                      <Badge
                        key={tag.value}
                        variant={isSelected ? "default" : "outline"}
                        className={`cursor-pointer transition-all px-3 py-1.5 text-sm ${
                          isSelected
                            ? "bg-accent text-accent-foreground border-accent shadow-sm"
                            : "bg-card text-muted-foreground border-border hover:border-accent/50 hover:text-foreground"
                        }`}
                        onClick={() => toggleTag(tag.value)}
                      >
                        {isSelected && <Check className="h-3 w-3 mr-1" />}
                        {tag.icon} {tag.label}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {selectedTags.length > 0 && (
            <p className="text-xs text-center text-muted-foreground/70">
              {selectedTags.length} selected{selectedTags.length < 3 ? ` — pick ${3 - selectedTags.length} more for best results` : ""}
            </p>
          )}

          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              className="w-full py-6 bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={isSubmitting}
            >
              Next
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </OnboardingLayout>
  );
};
