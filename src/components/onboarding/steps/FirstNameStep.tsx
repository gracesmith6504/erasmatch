import { useState } from "react";
import { OnboardingLayout } from "../OnboardingLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ProfileUpdate } from "../types";

type FirstNameStepProps = {
  initialValue: string;
  onNext: () => void;
  onUpdateProfile: (data: ProfileUpdate) => Promise<boolean>;
};

export const FirstNameStep = ({
  initialValue,
  onNext,
  onUpdateProfile,
}: FirstNameStepProps) => {
  const isMobile = useIsMobile();
  const [name, setName] = useState(initialValue);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const success = await onUpdateProfile({ name });
      if (success) onNext();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <OnboardingLayout
      currentStep={1}
      totalSteps={6}
      showBackButton={false}
    >
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="flex justify-center mb-5">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F6C945] text-[2rem]" role="img" aria-label="wave">👋</span>
          </div>
          <h1 className="font-display text-[1.85rem] font-extrabold leading-[1.1] tracking-[-0.03em] mb-2 text-foreground [text-wrap:balance] sm:text-[2.1rem]">
            Let's get to know you
          </h1>
          <p className="text-muted-foreground mb-1">
            What should we call you?
          </p>
          <p className="text-sm text-muted-foreground">
            This is how you'll appear to other students.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your first name"
            className="text-center text-xl h-14 shadow-sm border-border rounded-xl bg-card"
            autoFocus={!isMobile}
          />

          <Button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="w-full h-14 rounded-full bg-[#19202C] text-base font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C] dark:hover:bg-[#F6C945]/90"
          >
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </form>
      </div>
    </OnboardingLayout>
  );
};
