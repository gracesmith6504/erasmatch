import { useState } from "react";
import { ArrowRight, Home, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOutboundLink } from "@/lib/analytics";
import { housingLinkFor } from "@/lib/housing";

const DISMISS_KEY = "housing-tip-dismissed-v1";

const readDismissed = (): boolean => {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
};

/** "Still looking for a room?" card on the students page, shown well before arrival. */
export const HousingTip = ({ city }: { city: string }) => {
  const [dismissed, setDismissed] = useState(readDismissed);
  const url = housingLinkFor(city);
  const linkProps = useOutboundLink({
    partner: "housinganywhere",
    url: url ?? "https://housinganywhere.com",
    placement: "students_page",
    city,
    category: "housing",
  });

  if (dismissed || !url) return null;

  return (
    <section
      aria-label="Room search tip"
      className="relative mb-6 rounded-xl border border-border bg-card p-4 pr-10 shadow-sm sm:p-5 sm:pr-12"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-accent/10 sm:h-10 sm:w-10">
          <Home className="h-4 w-4 text-accent sm:h-5 sm:w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-snug text-foreground">Still looking for a room in {city}?</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Rooms go fast before each semester. Browse verified rooms you can book online, or ask the people going to {city} here if they want to share a flat.
          </p>
          <div className="mt-3">
            <Button asChild size="sm" className="rounded-full">
              <a {...linkProps}>
                See rooms in {city}
                <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try {
            localStorage.setItem(DISMISS_KEY, "1");
          } catch {
            // storage blocked: hidden for this visit only
          }
        }}
        className="absolute right-3 top-3 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Hide room tip"
      >
        <X className="h-4 w-4" />
      </button>
    </section>
  );
};
