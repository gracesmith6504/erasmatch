import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BedDouble, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOutboundLink } from "@/lib/analytics";
import { housingLinkFor } from "@/lib/housing";
import { useFlatmateCityCount, useFlatmateMatches, useMyFlatmateListing } from "@/hooks/useFlatmates";

export const FLATMATE_CARD_DISMISS_KEY = "flatmate-card-dismissed-v1";

export const flatmateCardDismissed = (): boolean => {
  try {
    return localStorage.getItem(FLATMATE_CARD_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
};

const track = (event: string, props?: Record<string, unknown>) => {
  try {
    window.posthog?.capture(event, props);
  } catch {
    // best-effort
  }
};

/**
 * Housing card on the students page: start (or jump back into) a flatmate
 * search, plus a room link where we have one.
 */
export const FlatmateHousingCard = ({ city, onDismiss }: { city: string; onDismiss?: () => void }) => {
  const [dismissed, setDismissed] = useState(flatmateCardDismissed);
  const mine = useMyFlatmateListing();
  const listing = mine.data;
  const active = !!listing && listing.status !== "found";
  const matches = useFlatmateMatches(active);
  const count = useFlatmateCityCount(listing ? null : city);
  const roomsUrl = housingLinkFor(city);
  const linkProps = useOutboundLink({
    partner: "housinganywhere",
    url: roomsUrl ?? "https://housinganywhere.com",
    placement: "students_page",
    city,
    category: "housing",
  });

  if (dismissed || mine.isLoading || listing?.status === "found") return null;

  const closeCount = (matches.data ?? []).filter((m) => !m.is_near).length;
  const allCount = matches.data?.length ?? 0;

  let title: string;
  let body: string;
  if (active) {
    title = `Your flatmate search in ${listing.city_label}`;
    body =
      closeCount > 0
        ? `${closeCount} ${closeCount === 1 ? "student is" : "students are"} moving in around the same time as you.`
        : allCount > 0
          ? `${allCount} ${allCount === 1 ? "student is" : "students are"} looking in ${listing.city_label}, with different dates.`
          : "No matches yet. We'll tell you when someone starts looking.";
  } else {
    title = `Looking for a flatmate in ${city}?`;
    body =
      count.data && count.data > 0
        ? `${count.data} ${count.data === 1 ? "student heading there is" : "students heading there are"} already looking. Add your dates and budget to see who fits.`
        : "Add your dates and budget, and see other students heading there who want to share a flat.";
  }

  return (
    <section
      aria-label="Flatmate search"
      className="relative mb-6 overflow-hidden rounded-[24px] bg-[#FFE7E0] p-4 pr-10 text-[#19202C] dark:bg-[#FF6B57]/15 dark:text-foreground sm:p-5 sm:pr-12"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-[#FF6B57]">
          <BedDouble className="h-5 w-5 text-[#19202C]" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-bold leading-snug">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed opacity-80">{body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button asChild size="sm" className="h-10 rounded-full bg-[#19202C] px-5 font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#FF6B57] dark:text-[#19202C] dark:hover:bg-[#FF6B57]/90">
              <Link to="/flatmates" onClick={() => track("flatmate_card_clicked", { active })}>
                {active ? "See matches" : "Find a flatmate"}
                <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            {roomsUrl && (
              <Button asChild size="sm" variant="ghost" className="h-10 rounded-full font-semibold hover:bg-white/50 dark:hover:bg-white/10">
                <a {...linkProps}>Browse rooms</a>
              </Button>
            )}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try {
            localStorage.setItem(FLATMATE_CARD_DISMISS_KEY, "1");
          } catch {
            // storage blocked: hidden for this visit only
          }
          onDismiss?.();
        }}
        className="absolute right-3 top-3 rounded-full p-1.5 opacity-70 transition hover:bg-white/50 dark:hover:bg-white/10 hover:opacity-100"
        aria-label="Hide flatmate card"
      >
        <X className="h-4 w-4" />
      </button>
    </section>
  );
};
