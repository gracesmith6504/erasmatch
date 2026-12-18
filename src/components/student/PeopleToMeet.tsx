import React, { useState, useMemo } from "react";
import { Profile } from "@/types";
import { useDirectMessages } from "@/hooks/useDirectMessages";
import { X, ArrowRight } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { Button } from "@/components/ui/button";
import ConnectModal from "@/components/student/ConnectModal";
import StudentCard from "@/components/student/StudentCard";
import { useNavigate, useSearchParams } from "react-router-dom";
import { recordProfileView } from "@/hooks/useProfileViewers";
import { compareRecommendation, scoreRecommendation } from "@/lib/studentOrdering";
import { fallbackColour } from "@/lib/avatarColour";

const getInitials = (name?: string | null) =>
  (name || "?").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";

interface PeopleToMeetProps {
  profiles: Profile[];
  currentUserId: string;
  currentProfile: Profile;
  fullPage?: boolean;
  onShowAll?: () => void;
  /** Pre-built map from useStudentsData — avoids a second 12k-row university fetch. */
  universityCountryMap?: Record<string, string>;
  /** "See everyone going to X": the page filters its list to the city and scrolls to it. */
  onSeeEveryone?: (city: string | null) => void;
}

const STORAGE_KEY = "peopleToMeetDismissed";

const RecommendationAvatar = ({ profile, index }: { profile: Profile; index: number }) => {
  const priority = index < 4;
  return (
    <Avatar className="h-20 w-20 ring-1 ring-transparent group-hover:ring-border transition-all">
      <AvatarImage
        src={transformAvatarUrl(profile.avatar_url)}
        alt={profile.name || "Student profile photo"}
        className="object-cover"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
      />
      <AvatarFallback className="bg-transparent p-0">
        <span className={`flex h-full w-full items-center justify-center text-2xl font-bold ${fallbackColour(profile.name)}`}>{getInitials(profile.name)}</span>
      </AvatarFallback>
    </Avatar>
  );
};

const PeopleToMeet: React.FC<PeopleToMeetProps> = ({
  profiles,
  currentUserId,
  currentProfile,
  fullPage = false,
  onShowAll,
  universityCountryMap,
  onSeeEveryone,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(STORAGE_KEY) === "true");
  const [connectTarget, setConnectTarget] = useState<{
    id: string;
    name: string;
    initialNote: string;
  } | null>(null);

  // Re-use useDirectMessages so we share the cache and error handling
  const { data: rawMessages = [], isLoading: messagesLoading } = useDirectMessages(currentUserId);

  const messagedIds = useMemo(() => {
    const ids = new Set<string>();
    rawMessages.forEach((m: { sender_id: string; receiver_id: string }) => {
      if (m.sender_id !== currentUserId) ids.add(m.sender_id);
      if (m.receiver_id !== currentUserId) ids.add(m.receiver_id);
    });
    return Array.from(ids);
  }, [rawMessages, currentUserId]);

  // Use the pre-built map from the parent (useStudentsData) instead of
  // independently fetching all 12k+ universities.
  const uniCountryMap = universityCountryMap ?? {};

  const { scored, destinationName, destinationKind } = useMemo(() => {
    const myCity = currentProfile.city;
    const excludeSet = new Set([currentUserId, ...messagedIds]);
    const eligible = profiles.filter((p) => !excludeSet.has(p.id) && !p.deleted_at);
    const limit = fullPage ? 12 : 10;
    const now = Date.now();
    const rank = (list: Profile[]) =>
      [...list]
        .sort((a, b) => compareRecommendation(a, b, currentProfile, now))
        .map((p) => ({ profile: p, score: scoreRecommendation(p, currentProfile) }));

    if (myCity) {
      const cityMatches = rank(eligible.filter((p) => p.city === myCity));

      if (cityMatches.length >= 3) {
        return { scored: cityMatches.slice(0, limit), destinationName: myCity, destinationKind: "city" as const };
      }

      const myCountry = currentProfile.university ? uniCountryMap[currentProfile.university] : undefined;
      if (myCountry) {
        const cityMatchIds = new Set(cityMatches.map((m) => m.profile.id));
        const countryMatches = rank(
          eligible.filter((p) => !cityMatchIds.has(p.id) && p.university && uniCountryMap[p.university] === myCountry)
        );

        const combinedProfiles = [...cityMatches, ...countryMatches].map((match) => match.profile);
        const combined = rank(combinedProfiles).slice(0, limit);
        if (combined.length > 0) {
          const isCity = cityMatches.length > 0;
          return {
            scored: combined,
            destinationName: isCity ? myCity : myCountry,
            destinationKind: (isCity ? "city" : "country") as "city" | "country",
          };
        }
      }

      if (cityMatches.length > 0) {
        return { scored: cityMatches.slice(0, limit), destinationName: myCity, destinationKind: "city" as const };
      }
    }

    const myCountry = currentProfile.university ? uniCountryMap[currentProfile.university] : undefined;
    if (myCountry) {
      const countryMatches = rank(
        eligible.filter((p) => p.university && uniCountryMap[p.university] === myCountry)
      ).slice(0, limit);

      if (countryMatches.length > 0) {
        return { scored: countryMatches, destinationName: myCountry, destinationKind: "country" as const };
      }
    }

    return { scored: [], destinationName: "", destinationKind: "city" as const };
  }, [profiles, currentUserId, currentProfile, messagedIds, uniCountryMap, fullPage]);

  const effectiveFullPage = fullPage && scored.length >= 4;

  if (dismissed || messagesLoading || scored.length === 0) return null;

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(STORAGE_KEY, "true");
  };

  const viewAllLabel = `See everyone going to ${destinationName}`;

  return (
    <>
      <section className={`relative mb-8 ${effectiveFullPage ? "" : "rounded-[24px] bg-card p-5 shadow-[0_18px_40px_-30px_rgba(25,32,44,0.45)] ring-1 ring-border/70"}`}>
        {!effectiveFullPage && (
          <button
            onClick={handleDismiss}
            aria-label="Dismiss"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <div className={effectiveFullPage ? "text-center mb-6" : "mb-4 pr-8"}>
          <span className="mb-2 inline-flex rounded-full bg-[#F6C945] px-2.5 py-0.5 text-xs font-bold text-[#19202C]">
            For you
          </span>
          <h2
            className={`font-display font-extrabold tracking-[-0.02em] text-foreground ${
              effectiveFullPage ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
            }`}
          >
            People going to {destinationName}
          </h2>
          {effectiveFullPage && (
            <p className="text-muted-foreground mt-1.5 text-sm">
              Based on your city, university, and interests
            </p>
          )}
        </div>

        {effectiveFullPage ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {scored.map(({ profile: p }, i) => (
              <StudentCard key={p.id} profile={p} universityCity={p.city} priority={i < 3} />
            ))}
          </div>
        ) : (
          <div className="flex gap-5 sm:gap-6 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide -mx-1 px-1">
            {scored.map(({ profile: p }, i) => (
              <button
                key={p.id}
                onClick={async () => {
                  await recordProfileView(p.id);
                  navigate(`/profile/${p.id}`, { state: { fromProfile: true } });
                }}
                className="flex flex-col items-center text-center gap-1.5 flex-shrink-0 w-[96px] snap-start group"
              >
                <RecommendationAvatar profile={p} index={i} />
                <span className="max-w-full truncate text-sm font-bold leading-tight text-foreground">
                  {p.name?.split(" ")[0] ?? "Student"}
                </span>
                {p.city && (
                  <span className="max-w-full truncate text-xs leading-tight text-muted-foreground">
                    {p.city}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {effectiveFullPage && onShowAll && (
          <div className="text-center mt-6">
            <Button variant="outline" onClick={onShowAll} className="h-11 rounded-full border-2 px-6 font-bold">
              {viewAllLabel}
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        )}

        {!effectiveFullPage && (
          <div className="mt-4 flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              className="h-10 rounded-full px-4 text-sm font-bold text-[#2F5AE3] hover:bg-[#E8EEFD] hover:text-[#2F5AE3] dark:text-[#8AA6FF] dark:hover:bg-[#2F5AE3]/15"
              onClick={() => {
                if (onSeeEveryone) {
                  onSeeEveryone(destinationKind === "city" ? destinationName : null);
                  return;
                }
                if (destinationKind === "city") {
                  setSearchParams((prev) => {
                    prev.set("city", destinationName);
                    return prev;
                  });
                }
                document.getElementById("student-grid")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {viewAllLabel}
              <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        )}
      </section>

      {connectTarget && (
        <ConnectModal
          open={!!connectTarget}
          onOpenChange={(open) => !open && setConnectTarget(null)}
          studentId={connectTarget.id}
          studentName={connectTarget.name}
          initialNote={connectTarget.initialNote}
          sharedCity={currentProfile.city}
          sharedUniversity={currentProfile.university}
        />
      )}
    </>
  );
};

export default PeopleToMeet;
