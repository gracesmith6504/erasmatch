import { X } from "lucide-react";
/**
 * GDPR-compliant cookie consent banner.
 *
 * Shows once on first visit. Stores the user's choice in localStorage under
 * `cookie-consent`. PostHog is only initialised when the user accepts
 * analytics cookies; the rest of the app already guards calls behind
 * `window.posthog?.capture(...)` so nothing breaks when PostHog is absent.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { initPostHog } from "@/lib/posthog";

const STORAGE_KEY = "cookie-consent";

interface ConsentValue {
  analytics: boolean;
  timestamp: string;
}

/** Read the persisted consent decision, if one exists. */
const getStoredConsent = (): ConsentValue | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ConsentValue;
  } catch {
    return null;
  }
};

/** Persist the consent decision. */
const setStoredConsent = (analytics: boolean): void => {
  const value: ConsentValue = {
    analytics,
    timestamp: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
};

/** Event any page can fire to reopen the banner ("Cookie settings" in the footer). */
export const OPEN_COOKIE_SETTINGS = "erasmatch:open-cookie-settings";
export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));

const CookieConsent = () => {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<boolean | null>(null);

  useEffect(() => {
    const open = () => {
      setCurrent(getStoredConsent()?.analytics ?? null);
      setVisible(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS, open);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, open);
  }, []);

  useEffect(() => {
    const consent = getStoredConsent();

    if (consent === null) {
      // First visit — show the banner after a brief delay so it doesn't
      // flash during the initial page paint.
      const id = setTimeout(() => setVisible(true), 500);
      return () => clearTimeout(id);
    }

    // Returning user who already consented — load PostHog immediately.
    if (consent.analytics) {
      initPostHog();
    }
  }, []);

  const accept = () => {
    setStoredConsent(true);
    initPostHog();
    window.posthog?.opt_in_capturing?.();
    setVisible(false);
  };

  const decline = () => {
    setStoredConsent(false);
    // Withdrawing consent: stop analytics now and remove what PostHog stored in this browser.
    try {
      window.posthog?.stopSessionRecording?.();
      window.posthog?.opt_out_capturing?.();
      // Stop PostHog writing its storage again after we clear it below.
      window.posthog?.set_config?.({ disable_persistence: true });
      window.posthog?.reset?.();
      for (const store of [localStorage, sessionStorage]) {
        Object.keys(store)
          .filter((k) => k.startsWith("ph_"))
          .forEach((k) => store.removeItem(k));
      }
      const domains = ["", `; domain=${location.hostname}`, `; domain=${location.hostname.replace(/^www\./, ".")}`];
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0].trim();
        if (name.startsWith("ph_")) domains.forEach((d) => (document.cookie = `${name}=; Max-Age=0; path=/${d}`));
      });
    } catch {
      // analytics never loaded or storage blocked: nothing to remove
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie choices"
      className={
        "fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 p-4 sm:p-6 md:bottom-0 " +
        "animate-in slide-in-from-bottom duration-500 fill-mode-both"
      }
    >
      <div className="relative mx-auto max-w-lg rounded-[22px] bg-card p-4 shadow-lg ring-1 ring-border sm:p-5">
        {current !== null && (
          <button
            type="button"
            aria-label="Close without changing"
            onClick={() => setVisible(false)}
            className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full text-foreground/70 hover:bg-muted"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <p className={"text-sm leading-relaxed text-foreground/85" + (current !== null ? " pr-8" : "")}>
          Can we use analytics cookies (PostHog) to see how the site is used and fix problems? It's optional and you can
          change your mind any time with Cookie settings, at the bottom of the page or in your profile.{" "}
          <Link to="/privacy-policy" className="font-semibold text-foreground underline underline-offset-2">
            Privacy Policy
          </Link>
        </p>

        {current !== null && (
          <p className="mt-2 text-sm font-semibold text-foreground">
            Your current choice: {current ? "accepted" : "rejected"}
          </p>
        )}

        {/* Both choices look the same: saying no is as easy as saying yes. */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button size="sm" variant="outline" className="h-11 rounded-full border-2 font-bold" onClick={decline}>
            Reject
          </Button>
          <Button size="sm" variant="outline" className="h-11 rounded-full border-2 font-bold" onClick={accept}>
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
