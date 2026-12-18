import { useEffect } from "react";
import { PageTitle } from "@/components/PageTitle";
import { useLocation, Link, useSearchParams } from "react-router-dom";
import { WelcomeBanner } from "@/components/WelcomeBanner";
import { useOnboardingBanner } from "@/hooks/useOnboardingBanner";
import { useAuth } from "@/contexts/AuthContext";
import { useProfileContext } from "@/components/profile/ProfileContext";
import { useProfiles } from "@/hooks/useProfiles";
import { GroupChatPanel } from "@/components/messages/GroupChatPanel";
import { CityPanel } from "@/components/messages/CityPanel";
import { Button } from "@/components/ui/button";
import { MapPin, GraduationCap, ArrowRight, MessagesSquare } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

const Groups = () => {
  const location = useLocation();
  const { currentUserId } = useAuth();
  const { showBanner, cityName } = useOnboardingBanner(currentUserId);
  
  const { data: profiles = [] } = useProfiles();
  const { profile: currentUserProfile } = useProfileContext();
  const isMobile = useIsMobile();
  
  // The open chat lives in the URL (?chat=city|uni) so the phone back button closes it
  // and Layout can hide the bottom nav and footer behind it.
  const [searchParams, setSearchParams] = useSearchParams();
  const chatParam = searchParams.get("chat");
  const selectedCityChat = chatParam === "city" ? currentUserProfile?.city || null : null;
  const selectedGroupChat = chatParam === "uni" ? currentUserProfile?.university || null : null;
  const openChat = (which: "city" | "uni" | null) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (which) next.set("chat", which);
        else next.delete("chat");
        return next;
      },
      { replace: false },
    );
  };
  
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("from") === "onboarding") {
      // Clean up onboarding flag — no reload needed
      sessionStorage.removeItem("justCompletedOnboarding");
    }
  }, [location]);
  
  const handleSelectGroupChat = (universityName: string) => openChat(universityName ? "uni" : null);
  const handleSelectCityChat = (cityName: string) => openChat(cityName ? "city" : null);
  const handleBack = () => openChat(null);

  if (selectedGroupChat || selectedCityChat) {
    return (
      // Fills the screen under the navbar; Layout hides the bottom nav and footer while ?chat= is set.
      <div className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col bg-background">
        <div className="flex-1 overflow-hidden">
          {selectedGroupChat ? (
            <GroupChatPanel 
              universityName={selectedGroupChat}
              currentUserId={currentUserId!}
              profiles={profiles}
              onBack={handleBack}
              isFullScreen={true}
            />
          ) : selectedCityChat ? (
            <CityPanel
              cityName={selectedCityChat}
              currentUserId={currentUserId!}
              profiles={profiles}
              onBack={handleBack}
              isFullScreen={true}
            />
          ) : null}
        </div>
      </div>
    );
  }

  const uniCount = currentUserProfile?.university ? profiles.filter(p => p.university === currentUserProfile.university).length : 0;
  const cityCount = currentUserProfile?.city ? profiles.filter(p => p.city === currentUserProfile.city).length : 0;
  const students = (n: number) => (n === 1 ? "1 student" : `${n} students`);

  return (
    <div className="w-full overflow-x-hidden">
      <PageTitle title={"Groups | ErasMatch"} />

      {/* Yellow header band */}
      <header className="relative overflow-hidden bg-[#F6C945] text-[#19202C]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[#FF6B57]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-white/30" />
        <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#19202C] px-3.5 py-1.5 text-sm font-bold text-white">
            <MessagesSquare className="h-4 w-4 text-[#F6C945]" aria-hidden="true" /> Group chats
          </span>
          <h1 className="mt-4 max-w-2xl font-display text-[2.2rem] font-extrabold leading-[1.03] tracking-[-0.035em] [text-wrap:balance] sm:text-6xl">
            Say hi to everyone at once.
          </h1>
          <p className="mt-3 max-w-xl text-base font-medium text-[#19202C]/85 sm:text-lg">
            Ask about housing, plan a first night out, or find someone on your flight.
          </p>
        </div>
      </header>

      <div className="relative mx-auto -mt-14 max-w-4xl px-4 pb-10 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {currentUserProfile?.city && (
            <button
              type="button"
              onClick={() => handleSelectCityChat(currentUserProfile.city!)}
              className="group relative flex min-h-[220px] flex-col overflow-hidden rounded-[28px] bg-[#2F5AE3] p-6 text-left text-white shadow-[0_30px_60px_-30px_rgba(25,32,44,0.6)] transition-transform duration-200 hover:-translate-y-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#19202C]/40"
            >
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-12 h-48 w-48 rounded-full bg-white/10" />
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15">
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="mt-4 text-sm font-bold uppercase tracking-wide text-white">Your city</span>
              <span className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">
                {currentUserProfile.city}
              </span>
              <span className="mt-auto flex items-center justify-between pt-6 text-sm font-semibold text-white/90">
                {students(cityCount)}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 font-bold text-[#19202C]">
                  Open chat <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </span>
            </button>
          )}

          {currentUserProfile?.university && (
            <button
              type="button"
              onClick={() => handleSelectGroupChat(currentUserProfile.university!)}
              className="group relative flex min-h-[220px] flex-col overflow-hidden rounded-[28px] bg-[#19202C] p-6 text-left text-white shadow-[0_30px_60px_-30px_rgba(25,32,44,0.6)] transition-transform duration-200 hover:-translate-y-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2F5AE3]/60"
            >
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-12 h-48 w-48 rounded-full bg-[#F6C945]/15" />
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F6C945] text-[#19202C]">
                <GraduationCap className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="mt-4 text-sm font-bold uppercase tracking-wide text-white/75">Your university</span>
              <span className="mt-1 font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">
                {currentUserProfile.university}
              </span>
              <span className="mt-auto flex items-center justify-between pt-6 text-sm font-semibold text-white/85">
                {students(uniCount)}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6C945] px-4 py-2 font-bold text-[#19202C]">
                  Open chat <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </span>
            </button>
          )}

          {!currentUserProfile?.university && !currentUserProfile?.city && (
            <div className="rounded-[28px] bg-card p-6 text-center shadow-[0_30px_60px_-30px_rgba(25,32,44,0.45)] ring-1 ring-border/70 sm:col-span-2 sm:p-8">
              <p className="font-display text-xl font-extrabold text-foreground">Add your city and university</p>
              <p className="mt-2 text-base text-muted-foreground">
                Set your university and city in your profile to join group chats.
              </p>
              <Button asChild className="mt-5 h-11 rounded-full bg-[#19202C] px-6 font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C]">
                <Link to="/profile">Update profile</Link>
              </Button>
            </div>
          )}
        </div>

        {showBanner && (
          <div className="mt-6">
            <WelcomeBanner cityName={cityName} variant="groups" />
          </div>
        )}
      </div>
    </div>
  );
};

export default Groups;
