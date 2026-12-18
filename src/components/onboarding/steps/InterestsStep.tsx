import { useEffect, useRef, useState } from "react";
import { OnboardingLayout } from "../OnboardingLayout";
import { Button } from "@/components/ui/button";
import { PERSONALITY_TAG_GROUPS } from "@/components/profile/constants";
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
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F6C945] text-[2rem]" role="img" aria-label="sparkles">✨</span>
          </div>
          <h1 className="font-display text-[1.85rem] font-extrabold leading-[1.1] tracking-[-0.03em] mb-2 text-foreground [text-wrap:balance] sm:text-[2.1rem]">
            What are you into?
          </h1>
          <p className="text-base text-muted-foreground">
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
                    className={`flex min-h-[48px] items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected
                        ? "border-[#19202C] bg-[#FFF4CF] font-semibold text-[#19202C] dark:border-[#F6C945] dark:bg-[#F6C945]/15 dark:text-foreground"
                        : "border-border bg-card text-foreground/80 hover:border-foreground/40 hover:text-foreground"
                    }`}
                  >
                    <span aria-hidden="true">{option.icon}</span>
                    <span className="flex-1">{option.label}</span>
                    {isSelected && <Check className="h-4 w-4 text-[#19202C] dark:text-[#F6C945]" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-[24px] bg-card p-4 ring-1 ring-border/60 shadow-[0_20px_50px_-30px_rgba(25,32,44,0.35)] space-y-4 max-h-[38vh] overflow-y-auto">
            {PERSONALITY_TAG_GROUPS.map((group) => (
              <div key={group.name}>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {group.name}
                </p>
                <div className="flex flex-wrap gap-2">
                  {group.tags.map((tag) => {
                    const isSelected = selectedTags.includes(tag.value);
                    return (
                      <button
                        type="button"
                        key={tag.value}
                        aria-pressed={isSelected}
                        className={`inline-flex min-h-[38px] items-center rounded-full border px-3.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                          isSelected
                            ? "border-[#19202C] bg-[#F6C945] font-semibold text-[#19202C] dark:border-[#F6C945]"
                            : "border-border bg-card text-foreground/80 hover:border-foreground/40 hover:text-foreground"
                        }`}
                        onClick={() => toggleTag(tag.value)}
                      >
                        {isSelected && <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />}
                        <span aria-hidden="true">{tag.icon}</span>&nbsp;{tag.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {selectedTags.length > 0 && (
            <p className="text-sm text-center text-muted-foreground">
              {selectedTags.length} selected{selectedTags.length < 3 ? `. Pick ${3 - selectedTags.length} more for better matches` : ""}
            </p>
          )}

          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              className="w-full h-14 rounded-full bg-[#19202C] text-base font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C] dark:hover:bg-[#F6C945]/90"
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
