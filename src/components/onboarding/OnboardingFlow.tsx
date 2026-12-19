import { useState, useEffect, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { FirstNameStep } from "./steps/FirstNameStep";
import { DestinationUniversityStep } from "./steps/DestinationUniversityStep";
import { HomeUniversityStep } from "./steps/HomeUniversityStep";
import { ExchangeDetailsStep } from "./steps/ExchangeDetailsStep";
import { InterestsStep } from "./steps/InterestsStep";
import { PhotoStep } from "./steps/PhotoStep";
import { CompletionCelebration } from "./CompletionCelebration";
import { MatchReveal } from "./MatchReveal";
import { toast } from "sonner";
import { generateUniqueRefCode } from "@/utils/refCodeGenerator";
import { supabase } from "@/integrations/supabase/client";
import { Profile } from "@/types";
import { fetchAll } from "@/lib/fetchAll";
import { clearPendingCity, getPendingCity } from "@/lib/pendingSignup";


const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
  }),
};

export const OnboardingFlow = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentUserProfile, handleProfileUpdate } = useAuth();
  const [currentStep, setCurrentStep] = useState(currentUserProfile?.onboarding_step ?? 0);
  const [direction, setDirection] = useState(1);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showMatchReveal, setShowMatchReveal] = useState(false);
  const [showWelcomeBack, setShowWelcomeBack] = useState(() => (currentUserProfile?.onboarding_step ?? 0) > 0);
  const completingRef = useRef(false);
  const totalSteps = 6;
  const stepNames = ["first_name", "destination_university", "home_university", "exchange_details", "interests", "photo"];
  const stepEnteredAtRef = useRef<number>(Date.now());

  // Sync currentStep from the profile when it first becomes available.
  // Guards against the race where the component mounts before
  // AuthProvider has finished fetching the profile — without this,
  // useState would lock currentStep to 0 regardless of saved progress.
  const stepSyncedRef = useRef(false);
  useEffect(() => {
    if (!stepSyncedRef.current && currentUserProfile) {
      stepSyncedRef.current = true;
      const savedStep = currentUserProfile.onboarding_step ?? 0;
      if (savedStep !== currentStep) {
        setCurrentStep(savedStep);
      }
      if (savedStep > 0) {
        setShowWelcomeBack(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserProfile]);

  // Track step view + dwell time on previous step when step changes
  useEffect(() => {
    stepEnteredAtRef.current = Date.now();
    window.posthog?.capture("onboarding_step_viewed", {
      step: currentStep,
      step_name: stepNames[currentStep] ?? `step_${currentStep}`,
    });

    // Track abandonment if user leaves the page mid-step
    const handleUnload = () => {
      const dwellMs = Date.now() - stepEnteredAtRef.current;
      window.posthog?.capture("onboarding_step_abandoned", {
        step: currentStep,
        step_name: stepNames[currentStep] ?? `step_${currentStep}`,
        dwell_ms: dwellMs,
      });
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep]);

  useEffect(() => {
    if (showWelcomeBack) {
      const timer = setTimeout(() => setShowWelcomeBack(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showWelcomeBack]);

  useEffect(() => {
    // Only redirect if onboarding was already complete on mount (returning user).
    // Don't redirect during the completion sequence (celebration → match reveal).
    if (currentUserProfile?.onboarding_complete && !completingRef.current && !showCelebration && !showMatchReveal) {
      navigate("/students");
    }
  }, [currentUserProfile, navigate, showCelebration, showMatchReveal]);

  const handleUpdateProfile = async (data: any) => {
    try {
      await handleProfileUpdate({ ...data });
      return true;
    } catch (error: any) {
      toast.error("Failed to update profile: " + error.message);
      return false;
    }
  };

  const handleCompleteOnboarding = async () => {
    try {
      // Guard: don't mark complete if essential fields are missing.
      const missing: { field: string; step: number; label: string }[] = [];
      if (!currentUserProfile?.name?.trim()) missing.push({ field: "name", step: 0, label: "your name" });
      if (!currentUserProfile?.home_university?.trim()) missing.push({ field: "home_university", step: 2, label: "your home university" });
      if (!currentUserProfile?.semester?.trim()) missing.push({ field: "semester", step: 3, label: "your semester" });
      if (missing.length > 0) {
        const first = missing[0];
        toast.error(`Please add ${first.label} before continuing.`);
        setDirection(-1);
        setCurrentStep(first.step);
        return;
      }

      // Soft reminder: let users know they can add a destination later.
      // Not a hard block — "I don't know yet" is intentional — but city/university
      // are key for matching, so surface the reminder.
      if (!currentUserProfile?.city?.trim()) {
        toast("You can add your destination city later from your profile. It helps others find you!");
      }

      window.posthog?.capture("onboarding_step_submitted", {
        step: 5,
        step_name: "photo",
        filled: !!currentUserProfile?.avatar_url,
        skipped: !currentUserProfile?.avatar_url,
      });
      window.posthog?.capture("onboarding_completed", {
        city: currentUserProfile?.city,
        university: currentUserProfile?.university,
        has_avatar: !!currentUserProfile?.avatar_url,
        tags_count: currentUserProfile?.personality_tags?.length || 0,
        skipped_destination: !currentUserProfile?.city,
      });

      completingRef.current = true;
      // ref_code is normally assigned at signup (handle_new_user trigger or
      // GoogleAuthHandler) and the DB rejects changing an existing one, so
      // only generate one if the profile still lacks it.
      const completionUpdate: { onboarding_complete: boolean; ref_code?: string } = {
        onboarding_complete: true,
      };
      if (!currentUserProfile?.ref_code) {
        completionUpdate.ref_code = await generateUniqueRefCode(currentUserProfile?.name || "");
      }

      await handleProfileUpdate(completionUpdate);

      sessionStorage.setItem("justCompletedOnboarding", "true");
      clearPendingCity();
      localStorage.removeItem("welcomeBannerDismissed");

      if (currentUserProfile?.city) {
        sessionStorage.setItem("userCity", currentUserProfile.city);
      }

      sessionStorage.removeItem("hasVisitedGroups");

      // Pre-fetch profiles so /students loads instantly
      queryClient.prefetchQuery({
        queryKey: ["profiles"],
        queryFn: async () => {
          // Same query as useProfiles (shares its cache key), paged past the 1000-row cap.
          const data = await fetchAll((from, to) =>
            supabase
              .from("profiles")
              .select(
                "id, name, avatar_url, university, city, personality_tags, bio, home_university, semester, course, looking_for, ref_code, arrival_date, departure_date, last_active_at, featured, created_at"
              )
              .is("deleted_at", null)
              .order("id")
              .range(from, to)
          );
          return data.map((profile) => ({
            ...profile,
            personality_tags: profile.personality_tags || [],
          })) as Profile[];
        },
      });

      setShowCelebration(true);
    } catch (error: any) {
      toast.error("Failed to complete onboarding: " + error.message);
    }
  };

  const handleCelebrationComplete = useCallback(() => {
    setShowMatchReveal(true);
  }, []);

  const handleMatchRevealComplete = useCallback(() => {
    navigate("/students?from=onboarding");
  }, [navigate]);

  const handleBrowseAll = useCallback(() => {
    const city = currentUserProfile?.city;
    navigate(city ? `/students?city=${encodeURIComponent(city)}&from=onboarding` : "/students?from=onboarding");
  }, [navigate, currentUserProfile?.city]);

  const goToNextStep = async () => {
    if (currentStep < stepNames.length) {
      const dwellMs = Date.now() - stepEnteredAtRef.current;
      const extras: Record<string, unknown> = { step: currentStep, step_name: stepNames[currentStep], dwell_ms: dwellMs };
      switch (currentStep) {
        case 0: extras.filled = !!currentUserProfile?.name?.trim(); break;
        case 1: extras.filled = !!(currentUserProfile?.university && currentUserProfile?.city); extras.skipped = !currentUserProfile?.city; break;
        case 2: extras.filled = !!currentUserProfile?.home_university; break;
        case 3: extras.filled = !!currentUserProfile?.semester; extras.had_arrival_date = !!currentUserProfile?.arrival_date; break;
        case 4: extras.tags_selected = currentUserProfile?.personality_tags?.length || 0; extras.skipped = !currentUserProfile?.personality_tags?.length; break;
      }
      window.posthog?.capture("onboarding_step_submitted", extras);
    }

    setDirection(1);
    if (currentStep < totalSteps - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      try {
        await handleUpdateProfile({ onboarding_step: nextStep });
      } catch {
        // Bookmark failed — user can still continue, they'll just
        // restart from an earlier step if they leave and come back.
      }
    } else {
      handleCompleteOnboarding();
    }
  };

  const goToPreviousStep = () => {
    setDirection(-1);
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (!currentUserProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (showMatchReveal) {
    return (
      <MatchReveal
        currentProfile={currentUserProfile}
        onComplete={handleMatchRevealComplete}
        onBrowseAll={handleBrowseAll}
      />
    );
  }

  if (showCelebration) {
    return <CompletionCelebration onComplete={handleCelebrationComplete} />;
  }

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <FirstNameStep
            initialValue={currentUserProfile?.name || ""}
            onNext={goToNextStep}
            onUpdateProfile={handleUpdateProfile}
          />
        );
      case 1:
        return (
          <DestinationUniversityStep
            initialValue={currentUserProfile?.university || ""}
            initialCity={currentUserProfile?.city || getPendingCity() || ""}
            onNext={goToNextStep}
            onUpdateProfile={handleUpdateProfile}
            onBack={goToPreviousStep}
          />
        );
      case 2:
        return (
          <HomeUniversityStep
            initialValue={currentUserProfile?.home_university || ""}
            onNext={goToNextStep}
            onUpdateProfile={handleUpdateProfile}
            onBack={goToPreviousStep}
          />
        );
      case 3:
        return (
          <ExchangeDetailsStep
            initialSemester={currentUserProfile?.semester || ""}
            initialArrivalDate={currentUserProfile?.arrival_date || null}
            initialDepartureDate={currentUserProfile?.departure_date || null}
            onNext={goToNextStep}
            onUpdateProfile={handleUpdateProfile}
            onBack={goToPreviousStep}
          />
        );
      case 4:
        return (
          <InterestsStep
            initialValue={currentUserProfile?.personality_tags || []}
            initialLookingFor={currentUserProfile?.looking_for || []}
            onComplete={goToNextStep}
            onUpdateProfile={handleUpdateProfile}
            onBack={goToPreviousStep}
          />
        );
      case 5:
        return (
          <PhotoStep
            onNext={handleCompleteOnboarding}
            onUpdateProfile={handleUpdateProfile}
            onBack={goToPreviousStep}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="relative">
      <AnimatePresence>
        {showWelcomeBack && (
          <motion.div
            key="welcome-back"
            initial={{ x: "-50%", y: -20, opacity: 0 }}
            animate={{ x: "-50%", y: 0, opacity: 1 }}
            exit={{ x: "-50%", y: -20, opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            role="status"
            className="fixed top-24 left-1/2 z-50 w-max max-w-[92vw] whitespace-nowrap rounded-full bg-[#F6C945] px-4 py-2 text-center text-sm font-bold text-[#19202C] shadow-lg"
          >
            Welcome back! Pick up where you left off 👋
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={currentStep}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.25, ease: "easeInOut" }}
        >
          {renderStep()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
