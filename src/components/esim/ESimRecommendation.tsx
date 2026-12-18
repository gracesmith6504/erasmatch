import { useState } from "react";
import { ArrowRight, Check, Wifi, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOutboundLink, type OutboundPlacement } from "@/lib/analytics";
import { airaloLinkFor, airaloOffer, daysUntil, ESIM_SOON_DAYS } from "@/lib/airalo";

// Dismissing the early banner doesn't hide the one shown close to arrival,
// when people actually need an eSIM.
const DISMISS_KEY = "esim-dismissed-v2";

const EU_EEA = new Set([
  "austria", "belgium", "bulgaria", "croatia", "cyprus", "czech republic", "czechia", "denmark", "estonia",
  "finland", "france", "germany", "greece", "hungary", "ireland", "italy", "latvia", "lithuania", "luxembourg",
  "malta", "netherlands", "the netherlands", "poland", "portugal", "romania", "slovakia", "slovenia", "spain",
  "sweden", "norway", "iceland", "liechtenstein",
]);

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

  // EU roaming rules (roam like at home) cover the EU plus Norway, Iceland and Liechtenstein.
  const euRoaming = EU_EEA.has(country.trim().toLowerCase());
  const roamingLine = euRoaming
    ? "Worth it if you're from outside the EU, or staying long enough for roaming limits to kick in."
    : `EU roaming deals don't cover ${country}, so a local-rate eSIM saves you roaming charges.`;

  const title = soon
    ? days === 0
      ? `You land in ${country} today. Get online in minutes`
      : `You land in ${days} day${days === 1 ? "" : "s"}. Sort your data now`
    : `Land in ${country} already online`;
  const body = soon
    ? "An eSIM installs in a few minutes, so your phone has data the moment you land. No airport SIM queue."
    : `Data from the moment you land, no airport SIM queue. ${roamingLine}`;

  const cta = (
    <Button
      asChild
      size="lg"
      className="h-12 rounded-full bg-[#F6C945] px-6 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90"
    >
      <a {...linkProps}>
        See {country} eSIMs
        <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
      </a>
    </Button>
  );

  const offerChip = (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold text-white">
      <Check className="h-4 w-4 text-[#F6C945]" aria-hidden="true" />
      {offer.label}
    </span>
  );

  const disclosure = (
    <p className="mt-4 text-xs leading-snug text-white/70">
      Airalo is an ErasMatch partner. We may earn a small commission, at no extra cost to you. The discount is applied at checkout.
    </p>
  );

  const card = (heading: string, text: string, onDismiss?: () => void) => (
    <section
      aria-label="eSIM recommendation"
      className="relative overflow-hidden rounded-[24px] bg-[#19202C] p-5 text-white shadow-[0_24px_50px_-30px_rgba(25,32,44,0.7)] sm:p-7"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-[#2F5AE3]" />
      <div className="relative flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F6C945]">
          <Wifi className="h-6 w-6 text-[#19202C]" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 pr-6">
          <h3 className="font-display text-xl font-extrabold leading-tight tracking-[-0.02em] sm:text-2xl">{heading}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-white/85">{text}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {cta}
            {offerChip}
          </div>
          {disclosure}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Hide eSIM tip"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </section>
  );

  if (variant === "compact") {
    return card(title, body, () => {
      setDismissed(true);
      try {
        localStorage.setItem(DISMISS_KEY, mode);
      } catch {
        // storage blocked: dismissed for this visit only
      }
    });
  }

  return (
    <section className="container mx-auto px-4 py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        {card(
          `Stay connected in ${country}`,
          `Set up an eSIM before you fly and your phone has data the moment you land in ${city || country}. No airport SIM queue. ${roamingLine}`,
        )}
      </div>
    </section>
  );
};
