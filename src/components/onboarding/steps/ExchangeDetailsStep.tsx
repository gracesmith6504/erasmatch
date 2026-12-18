import { useState } from "react";
import { OnboardingLayout } from "../OnboardingLayout";
import { Button } from "@/components/ui/button";
import { ArrowRight, Calendar, Plane } from "lucide-react";
import { DateField } from "@/components/ui/DateField";
import { formatSemester } from "@/lib/semesterParsing";
import type { ProfileUpdate } from "../types";

type ExchangeDetailsStepProps = {
  initialSemester: string | null;
  initialArrivalDate: string | null;
  initialDepartureDate: string | null;
  onNext: () => void;
  onBack: () => void;
  onUpdateProfile: (data: ProfileUpdate) => Promise<boolean>;
};

export const ExchangeDetailsStep = ({
  initialArrivalDate,
  initialDepartureDate,
  onNext,
  onBack,
  onUpdateProfile,
}: ExchangeDetailsStepProps) => {
  const [arrivalDate, setArrivalDate] = useState(initialArrivalDate || "");
  const [departureDate, setDepartureDate] = useState(initialDepartureDate || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const datesValid =
    arrivalDate.length > 0 &&
    departureDate.length > 0 &&
    new Date(departureDate) > new Date(arrivalDate);

  const previewText = datesValid ? formatSemester(arrivalDate, departureDate) : "";

  const handleArrivalChange = (iso: string | null) => {
    const next = iso || "";
    setArrivalDate(next);
    // Clear departure if it's now invalid
    if (departureDate && next && new Date(departureDate) <= new Date(next)) {
      setDepartureDate("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datesValid) return;
    setIsSubmitting(true);
    try {
      const success = await onUpdateProfile({
        arrival_date: arrivalDate,
        departure_date: departureDate,
        semester: formatSemester(arrivalDate, departureDate),
      });
      if (success) onNext();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <OnboardingLayout currentStep={4} totalSteps={6} onBack={onBack}>
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="rounded-full w-16 h-16 flex items-center justify-center bg-[#F6C945]">
              <Calendar className="h-8 w-8 text-[#19202C]" aria-hidden="true" />
            </div>
          </div>
          <h1 className="font-display text-[1.85rem] font-extrabold leading-[1.1] tracking-[-0.03em] mb-2 text-foreground [text-wrap:balance] sm:text-[2.1rem]">
            About your exchange
          </h1>
          <p className="text-base text-muted-foreground">
            This helps us match you with students on the same timeline.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <DateField
            value={arrivalDate || null}
            onChange={handleArrivalChange}
            label="When do you arrive?"
            icon={Plane}
            placeholder="Pick your arrival date"
            minDate={new Date(new Date().getFullYear() - 1, 0, 1)}
            maxDate={new Date(new Date().getFullYear() + 4, 11, 31)}
          />

          <DateField
            value={departureDate || null}
            onChange={(iso) => setDepartureDate(iso || "")}
            label="When do you leave?"
            icon={Calendar}
            placeholder={arrivalDate ? "Pick your departure date" : "Pick your arrival date first"}
            minDate={arrivalDate ? new Date(`${arrivalDate}T00:00:00`) : undefined}
            maxDate={new Date(new Date().getFullYear() + 4, 11, 31)}
            disabled={!arrivalDate}
          />

          {previewText && (
            <div className="bg-secondary/50 rounded-xl px-4 py-3 text-sm text-foreground text-center animate-fade-in">
              Got it, you'll be there{" "}
              <span className="font-semibold">{previewText}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={isSubmitting || !datesValid}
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
