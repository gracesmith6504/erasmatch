import { useState } from "react";
import { Link } from "react-router-dom";
import { X, Camera } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface WelcomeBannerProps {
  cityName: string | null;
  variant?: "default" | "groups";
  hasAvatar?: boolean;
}

export const WelcomeBanner = ({ cityName, variant = "default", hasAvatar = false }: WelcomeBannerProps) => {
  const [dismissed, setDismissed] = useState(false);

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem("welcomeBannerDismissed", "true");
    sessionStorage.removeItem("justCompletedOnboarding");
  };

  if (dismissed || (hasAvatar && variant !== "groups")) return null;

  return (
    <Alert className="relative mb-6 rounded-[24px] border-0 bg-[#FFF4CF] p-5 pr-12 text-[#19202C] dark:bg-[#F6C945]/15 dark:text-foreground">
      <AlertTitle className="flex items-center font-display text-xl font-extrabold tracking-[-0.02em]">
        <span className="truncate pr-1">Welcome to {cityName || "ErasMatch"}!</span>
      </AlertTitle>
      <AlertDescription className="flex flex-col gap-2 text-[15px] opacity-85">
        {!hasAvatar && (
          <>
            <p>Profiles with a photo get more replies. Want to add yours?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button asChild size="sm" className="h-10 rounded-full bg-[#19202C] px-4 font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C]">
                <Link to="/profile">
                  <Camera className="h-4 w-4 mr-2" />
                  Add a photo
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="h-10 rounded-full border-2 border-[#19202C]/20 bg-transparent px-4 font-bold">
                <Link to="/groups">
                  Group chats
                </Link>
              </Button>
            </div>
          </>
        )}
        {hasAvatar && (
          <>
            <p>Your profile is done. Say hi to someone going to your city, or post in your group chat.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline" className="h-10 rounded-full border-2 border-[#19202C]/20 bg-transparent px-4 font-bold">
                <Link to="/groups">
                  Group chats
                </Link>
              </Button>
            </div>
          </>
        )}
      </AlertDescription>
      <button
        type="button"
        onClick={handleDismiss}
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10"
      >
        <X className="h-4 w-4" />
        <span className="sr-only">Dismiss</span>
      </button>
    </Alert>
  );
};