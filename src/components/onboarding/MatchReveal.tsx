import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { Button } from "@/components/ui/button";
import { ArrowRight, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Profile } from "@/types";
import { PERSONALITY_TAGS } from "@/components/profile/constants";
import { ACTIVE_RECENT_DAYS, availabilityTier, compareRecommendation, daysBetween, exchangeOver } from "@/lib/studentOrdering";
import ConnectModal from "@/components/student/ConnectModal";

interface MatchRevealProps {
  currentProfile: Profile;
  onComplete: () => void;
  onBrowseAll: () => void;
}

type Tier = "city" | "country" | "none";

const PROFILE_SELECT =
  "id, name, avatar_url, university, city, semester, personality_tags, arrival_date, departure_date, last_active_at";

/** How many people "Show me someone else" cycles through before sending the
 * user to the full list. */
const MAX_CANDIDATES = 3;

const tagLabel = (value: string) => {
  const tag = PERSONALITY_TAGS.find((t) => t.value === value);
  return tag ? `${tag.icon} ${tag.label}` : value;
};

const joinReasons = (reasons: string[]): string => {
  if (reasons.length === 0) return "";
  if (reasons.length === 1) return reasons[0];
  if (reasons.length === 2) return `${reasons[0]} and ${reasons[1]}`;
  return `${reasons.slice(0, -1).join(", ")}, and ${reasons[reasons.length - 1]}`;
};

const buildReasons = (me: Profile, match: Profile, matchedOnCity: boolean): string[] => {
  const reasons: string[] = [];
  if (matchedOnCity && me.city) reasons.push(`also heading to ${me.city}`);
  else if (match.university && match.university === me.university) reasons.push(`both heading to ${me.university}`);

  const gapDays = daysBetween(me.arrival_date, match.arrival_date);
  if (gapDays !== null) {
    if (gapDays <= 2) reasons.push("arriving around the same day");
    else if (gapDays <= 14) reasons.push(`arriving within ${Math.ceil(gapDays)} days of you`);
  }

  const sharedTags = (me.personality_tags ?? []).filter((t) => (match.personality_tags ?? []).includes(t));
  if (sharedTags.length > 0) {
    reasons.push(`both into ${sharedTags.slice(0, 2).map(tagLabel).join(" & ")}`);
  }

  return reasons;
};

export const MatchReveal = ({ currentProfile, onComplete, onBrowseAll }: MatchRevealProps) => {
  const [tier, setTier] = useState<Tier | null>(null);
  const [candidates, setCandidates] = useState<Profile[]>([]);
  const [index, setIndex] = useState(0);
  const [matchedOnCity, setMatchedOnCity] = useState(false);
  // People are signed up for this city, but nobody suitable to suggest
  // (e.g. everyone's exchange has ended). Changes the empty-state copy.
  const [othersInCity, setOthersInCity] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);

  const match = candidates[Math.min(index, candidates.length - 1)] ?? null;
  const reasons = match ? buildReasons(currentProfile, match, matchedOnCity) : [];
  const activeRecently = !!match && availabilityTier(match) === 0;

  useEffect(() => {
    let cancelled = false;

    // Skip people whose exchange has already ended (7% of messages to them got
    // a reply), then rank: recently active first, then photo, then similarity.
    const now = Date.now();
    const pickTop = (rows: Profile[]) =>
      rows
        .filter((p) => !exchangeOver(p, now))
        .sort((a, b) => compareRecommendation(a, b, currentProfile, now))
        .slice(0, MAX_CANDIDATES);
    // Filter finished exchanges in the query too, so they don't use up the 50
    // rows. exchangeOver() above stays as a backstop.
    const today = new Date(now).toISOString().slice(0, 10);
    const stillOnExchange = `departure_date.is.null,departure_date.gte.${today}`;

    const show = (t: Tier, list: Profile[], onCity: boolean) => {
      setTier(t);
      setMatchedOnCity(onCity);
      setCandidates(list);
      setIndex(0);
    };

    const resolve = async () => {
      if (currentProfile.city) {
        const { data } = await supabase
          .from("profiles")
          .select(PROFILE_SELECT)
          .is("deleted_at", null)
          .neq("id", currentProfile.id)
          .eq("city", currentProfile.city)
          .or(stillOnExchange)
          .order("last_active_at", { ascending: false, nullsFirst: false })
          .limit(50);

        const top = data ? pickTop(data as Profile[]) : [];
        if (!cancelled && top.length > 0) {
          show("city", top, true);
          return;
        }
        if (!cancelled && !data?.length) {
          // Anyone at all in this city, including people who've gone home?
          const { count } = await supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .is("deleted_at", null)
            .neq("id", currentProfile.id)
            .eq("city", currentProfile.city);
          if (!cancelled) setOthersInCity((count ?? 0) > 0);
        } else if (!cancelled) {
          setOthersInCity(true);
        }
      }

      if (currentProfile.university) {
        const { data: uniRow } = await supabase
          .from("universities")
          .select("country")
          .eq("name", currentProfile.university)
          .maybeSingle();

        const country = uniRow?.country;
        if (country) {
          const { data: sameCountryUnis } = await supabase
            .from("universities")
            .select("name")
            .eq("country", country);

          const names = (sameCountryUnis ?? []).map((u) => u.name).filter(Boolean) as string[];
          if (names.length > 0) {
            const { data } = await supabase
              .from("profiles")
              .select(PROFILE_SELECT)
              .is("deleted_at", null)
              .neq("id", currentProfile.id)
              .in("university", names)
              .or(stillOnExchange)
              .order("last_active_at", { ascending: false, nullsFirst: false })
              .limit(50);

            const top = data ? pickTop(data as Profile[]) : [];
            if (!cancelled && top.length > 0) {
              show("country", top, false);
              return;
            }
          }
        }
      }

      if (!cancelled) show("none", [], false);
    };

    resolve();
    return () => {
      cancelled = true;
    };
    // Only re-pick when the destination changes, not on every profile refresh
    // (token refreshes replace the profile object and would reshuffle the card).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProfile.id, currentProfile.city, currentProfile.university]);

  useEffect(() => {
    if (!tier) return;
    window.posthog?.capture("match_reveal_shown", {
      tier,
      has_match: !!match,
      others_in_city: othersInCity,
      reason_count: reasons.length,
      candidates: candidates.length,
      match_active_recently: activeRecently,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier]);

  if (!tier) return null;

  const firstName = match?.name?.split(" ")[0] || "them";
  const initials = firstName[0]?.toUpperCase() ?? "?";

  const handleBrowseAll = () => {
    window.posthog?.capture("match_reveal_dismissed", { tier, shown: index + 1 });
    onBrowseAll();
  };

  const hasNext = index + 1 < candidates.length;
  const handleNext = () => {
    window.posthog?.capture("match_reveal_next", { tier, from_position: index + 1 });
    setIndex((i) => i + 1);
  };

  const initialNote =
    reasons.length > 0
      ? `Hey! Saw we're ${joinReasons(reasons)}! How's your prep going?`
      : "Hey! Saw we're both doing Erasmus. How's your prep going?";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#19202C] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2F5AE3]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/[0.06]" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative flex max-w-md flex-col items-center gap-6 px-6 text-center"
      >
        {match ? (
          <>
            <div aria-live="polite" className="flex flex-col items-center gap-6">
            <h1 className="font-display text-[2.1rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance] sm:text-5xl">
              Say hi to {firstName} 👋
            </h1>

            <Avatar className="h-28 w-28 ring-4 ring-[#F6C945] ring-offset-4 ring-offset-[#19202C]">
              {match.avatar_url ? <AvatarImage src={transformAvatarUrl(match.avatar_url)} /> : null}
              <AvatarFallback className="bg-[#2F5AE3] text-3xl font-bold text-white">{initials}</AvatarFallback>
            </Avatar>

            {reasons.length > 0 && (
              <p className="max-w-sm text-base text-white/85 sm:text-lg">
                You're {joinReasons(reasons)}.
              </p>
            )}

            {activeRecently && (
              <p className="text-sm font-medium text-emerald-300">
                <span aria-hidden="true">● </span>Active in the last {ACTIVE_RECENT_DAYS} days
              </p>
            )}
            </div>

            <Button size="lg" onClick={() => setConnectOpen(true)} className="mt-2 h-14 w-full rounded-full bg-[#F6C945] px-8 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90 sm:w-auto">
              <MessageCircle className="mr-1.5 h-4 w-4" /> Say hi to {firstName}
            </Button>
            {hasNext ? (
              <Button variant="ghost" size="sm" onClick={handleNext} className="h-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
                Show me someone else
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={handleBrowseAll} className="h-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
                See everyone going to {currentProfile.city || "your destination"}
              </Button>
            )}
          </>
        ) : othersInCity ? (
          <>
            <h1 className="font-display text-[2.1rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance] sm:text-5xl">
              It's quiet in {currentProfile.city} right now
            </h1>
            <p className="text-base text-white/80 sm:text-lg">
              Everyone who's signed up for {currentProfile.city} so far has finished their exchange.
              New people join all the time, and you'll be one of the first they see.
            </p>
            <Button size="lg" onClick={onComplete} className="mt-2 h-14 w-full rounded-full bg-[#F6C945] px-8 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90 sm:w-auto">
              Continue <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleBrowseAll} className="h-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
              See everyone going to {currentProfile.city}
            </Button>
          </>
        ) : (
          <>
            <h1 className="font-display text-[2.1rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance] sm:text-5xl">
              You're one of the first here 🚀
            </h1>
            <p className="text-base text-white/80 sm:text-lg">
              Nobody's signed up for {currentProfile.city || currentProfile.university || "your destination"} yet, so
              you'll be the first person they meet.
            </p>
            <Button size="lg" onClick={onComplete} className="mt-2 h-14 w-full rounded-full bg-[#F6C945] px-8 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90 sm:w-auto">
              Continue <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </>
        )}
      </motion.div>

      {match && (
        <ConnectModal
          open={connectOpen}
          onOpenChange={(open) => {
            setConnectOpen(open);
            if (!open) onComplete();
          }}
          studentId={match.id}
          studentName={match.name || "them"}
          studentAvatarUrl={match.avatar_url}
          studentCity={match.city}
          studentSemester={match.semester}
          studentLastActiveAt={match.last_active_at}
          sharedCity={tier === "city" ? currentProfile.city : null}
          sharedUniversity={tier === "country" && match.university === currentProfile.university ? currentProfile.university : null}
          initialNote={initialNote}
          onSent={() => window.posthog?.capture("match_reveal_message_sent", { tier, position: index + 1, match_active_recently: activeRecently })}
        />
      )}
    </div>
  );
};
