import { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type OnboardingLayoutProps = {
  children: ReactNode;
  currentStep: number;
  totalSteps: number;
  onBack?: () => void;
  showBackButton?: boolean;
  title?: string;
};

// One label per step (1-based): name, destination, home, dates, interests, photo.
const STEP_LABELS = ["", "Your name", "Where you're going", "Where you're from", "Your dates", "What you're into", "Your photo"];

export const OnboardingLayout = ({
  children,
  currentStep,
  totalSteps,
  onBack,
  showBackButton = true,
}: OnboardingLayoutProps) => {
  const label = STEP_LABELS[currentStep];

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-background">
      {/* Navy band: back, progress and where you are */}
      <div className="relative overflow-hidden bg-[#19202C] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[#2F5AE3]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 h-40 w-40 rounded-full bg-white/[0.06]" />
        <div className="relative mx-auto flex w-full max-w-md items-center gap-3 px-5 pb-6 pt-4">
          {showBackButton && onBack ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              aria-label="Back"
              className="h-10 w-10 shrink-0 rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </Button>
          ) : (
            <div className="h-10 w-10 shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white/90">
              {currentStep === totalSteps ? "Last step" : `Step ${currentStep} of ${totalSteps}`}
              {label && <span className="text-white/65"> · {label}</span>}
            </p>
            <ol className="mt-2 flex gap-1.5" aria-hidden="true">
              {Array.from({ length: totalSteps }, (_, i) => (
                <li
                  key={i}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors duration-500",
                    i + 1 < currentStep ? "bg-[#F6C945]" : i + 1 === currentStep ? "bg-white" : "bg-white/20",
                  )}
                />
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col items-center px-5 pb-10 pt-7 sm:justify-center sm:pt-10">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
};
