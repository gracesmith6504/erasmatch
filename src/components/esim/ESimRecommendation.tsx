import { useState } from "react";
import { ArrowRight, Check, Wifi, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOutboundLink, type OutboundPlacement } from "@/lib/analytics";
import { airaloLinkFor, airaloOffer, daysUntil, ESIM_SOON_DAYS } from "@/lib/airalo";

// Dismissing the early banner doesn't hide the one shown close to arrival,
// when people actually need an eSIM.
const DISMISS_KEY = "esim-dismissed-v2";

const readDismissed = (): string | null => {
  try {
    return localStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
};

interface ESimRecommendationProps {
  /** The destination country, e.g. "Spain". */
  country: string;
  /** The city name, used for analytics attribution. */
  city: string;
  /** Where the component is rendered. Defaults to "city_landing". */
  placement?: OutboundPlacement;
  /** "full" for city landing pages, "compact" for the students page. */
  variant?: "full" | "compact";
  /** The viewer's arrival date (YYYY-MM-DD), to tailor the message. */
  arrivalDate?: string | null;
}

export const ESimRecommendation = ({
  country,
  city,
  placement = "city_landing",
  variant = "full",
  arrivalDate,
}: ESimRecommendationProps) => {
  const days = daysUntil(arrivalDate);
  const soon = days !== null && days >= 0 && days <= ESIM_SOON_DAYS;
  const mode = soon ? "soon" : "early";
  const [dismissed, setDismissed] = useState(
    () => variant === "compact" && readDismissed() === mode,
  );

  const offer = airaloOffer();
  const linkProps = useOutboundLink({
    partner: "airalo",
    url: airaloLinkFor(country),
    placement,
    city,
    category: "esim",
    campaign: offer.yearEnd ? "year_end_50" : soon ? "arrival_soon" : undefined,
  });

  if (dismissed || !country) return null;

  const title = soon
    ? days === 0
      ? `You land in ${country} today. Get online in minutes`
      : `You land in ${days} day${days === 1 ? "" : "s"}. Sort your data now`
    : `Land in ${country} already online`;
  const body = soon
    ? "An eSIM installs in a few minutes, so your phone works the moment you arrive. No roaming charges, no airport SIM queue."
    : "No roaming charges, no airport SIM queue.";

  const cta = (
    <Button asChild size={variant === "compact" ? "sm" : "default"} className="rounded-full">
      <a {...linkProps}>
        See {country} eSIMs
        <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
      </a>
    </Button>
  );

  const offerLine = (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
      <Check className="h-3.5 w-3.5" aria-hidden="true" />
      {offer.label}, applied at checkout
    </span>
  );

  const disclosure = (
    <p className="mt-3 text-[11px] leading-snug text-muted-foreground">
      Airalo is an ErasMatch partner. We may earn a small commission, at no extra cost to you.
    </p>
  );

  if (variant === "compact") {
    return (
      <section
        aria-label="eSIM recommendation"
        className="relative mb-6 rounded-xl border border-border bg-card p-4 pr-10 shadow-sm sm:p-5 sm:pr-12"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-accent/10 sm:h-10 sm:w-10">
            <Wifi className="h-4 w-4 text-accent sm:h-5 sm:w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold leading-snug text-foreground">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              {cta}
              {offerLine}
            </div>
            {disclosure}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem(DISMISS_KEY, mode);
            } catch {
              // storage blocked: dismissed for this visit only
            }
          }}
          className="absolute right-3 top-3 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Hide eSIM tip"
        >
          <X className="h-4 w-4" />
        </button>
      </section>
    );
  }

  return (
    <section className="container mx-auto px-4 py-12 md:py-16">
      <div className="mx-auto max-w-3xl rounded-xl border border-border bg-card p-5 shadow-sm sm:p-8">
        <div className="flex items-start gap-4 sm:gap-5">
          <div className="mt-0.5 hidden h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-accent/10 sm:flex">
            <Wifi className="h-5 w-5 text-accent" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold text-foreground">
              <Wifi className="h-5 w-5 text-accent sm:hidden" aria-hidden="true" />
              Stay connected in {country}
            </h3>
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
              Set up an eSIM before you fly and your phone works the moment you land in {city || country}. No roaming
              charges, no airport SIM queue.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {cta}
              {offerLine}
            </div>
            {disclosure}
          </div>
        </div>
      </div>
    </section>
  );
};
