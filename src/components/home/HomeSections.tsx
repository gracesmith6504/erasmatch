import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, GraduationCap, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { transformAvatarUrl } from "@/lib/avatar";
import { flagPrefix } from "@/lib/flagEmoji";
import { cityLandingData } from "@/data/cityLandingData";

/** The site's real numbers (checked Dec 2026). Round down, never up. */
// Also used in index.html's <noscript> fallback: keep the two in step.
export const HOME_STATS = { students: "1,300+", messages: "1,800+", countries: "49" };

const HERO_CITIES = ["Budapest", "Lisbon", "Barcelona", "Madrid", "Granada", "Berlin", "Prague"];

const prefersReducedMotion = () => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};

/** Cycles through the cities twice, then stops. Paused while the tab is
 * hidden; off entirely when the visitor prefers less motion. */
function useCyclingCity() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let ticks = 0;
    const max = HERO_CITIES.length * 2 - 1;
    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = undefined;
    };
    const start = () => {
      if (timer || ticks >= max || prefersReducedMotion() || document.hidden) return;
      timer = window.setInterval(() => {
        ticks += 1;
        setI((n) => (n + 1) % HERO_CITIES.length);
        if (ticks >= max) stop();
      }, 2400);
    };
    const onChange = () => (prefersReducedMotion() || document.hidden ? stop() : start());
    start();
    mq?.addEventListener?.("change", onChange);
    document.addEventListener("visibilitychange", onChange);
    return () => {
      stop();
      mq?.removeEventListener?.("change", onChange);
      document.removeEventListener("visibilitychange", onChange);
    };
  }, []);
  return HERO_CITIES[i];
}

const ExampleTag = ({ dark = false }: { dark?: boolean }) => (
  <span
    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
      dark ? "bg-white/15 text-white/85" : "bg-secondary text-foreground/70"
    }`}
  >
    Example
  </span>
);

/** One example line instead of a name, e.g. "From Germany · arrives 2 Sep". */
const Line = ({ children }: { children: React.ReactNode }) => (
  <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-foreground/80 sm:text-sm">{children}</p>
);

const Initial = ({ letter, color, size = "h-11 w-11 text-base" }: { letter: string; color: string; size?: string }) => (
  <span
    aria-hidden="true"
    className={`flex shrink-0 items-center justify-center rounded-full font-display font-extrabold text-white ${size}`}
    style={{ background: color }}
  >
    {letter}
  </span>
);

const Chip = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
    {children}
  </span>
);

interface HomeSectionsProps {
  isAuthenticated: boolean;
  /** Where "find people" buttons go: /students when signed in, else signup (with ?ref). */
  primaryHref: string;
  flatmatesHref: string;
  groupsHref: string;
}

export const HomeHero = ({ isAuthenticated, primaryHref }: HomeSectionsProps) => {
  const city = useCyclingCity();
  const [avatars, setAvatars] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    supabase.rpc("get_featured_activity_profiles").then(({ data }) => {
      if (alive && data) setAvatars(data.filter((p) => p.avatar_url).map((p) => p.avatar_url!).slice(0, 6));
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="border-b border-border/60">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-10 sm:px-8 md:pb-24 md:pt-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div>
          <span className="inline-flex items-center rounded-full bg-secondary px-3.5 py-1.5 text-sm font-semibold text-foreground">
            Free for Erasmus and exchange students
          </span>
          <h1 className="mt-6 font-display text-[2.7rem] font-extrabold leading-[1.02] tracking-[-0.035em] text-foreground sm:text-6xl lg:text-[4.6rem]">
            Is anyone else going to <span className="sr-only">your city? </span>
            {/* The city changes every few seconds; screen readers get "your city" instead. */}
            <span aria-hidden="true" className="relative block whitespace-nowrap text-emerald-700 dark:text-emerald-400">
              <span key={city} className="inline-block motion-safe:animate-[fadeUp_0.35s_ease-out]">
                {city}
              </span>
              ?
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            See who's heading to your city, your uni and your dates, and say hi before you land.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="h-14 rounded-full px-8 text-base font-semibold">
              <Link to={primaryHref}>
                {isAuthenticated ? "See who's going" : "Find your people"}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            {!isAuthenticated && (
              <Button asChild size="lg" variant="ghost" className="h-14 rounded-full px-6 text-base font-semibold">
                <Link to="/auth?mode=login">Log in</Link>
              </Button>
            )}
          </div>
          <ol className="mt-6 flex flex-col gap-1.5 text-sm font-medium text-foreground/75 sm:flex-row sm:flex-wrap sm:gap-x-5">
            <li><span className="font-bold text-foreground">1.</span> Add your city, uni and dates</li>
            <li><span className="font-bold text-foreground">2.</span> Join your city chat</li>
            <li><span className="font-bold text-foreground">3.</span> Message anyone going</li>
          </ol>
          <div className="mt-6 flex min-h-10 items-center gap-4">
            {avatars.length >= 3 && (
              <div className="flex shrink-0 items-center">
                {avatars.map((url, i) => (
                  <img
                    key={url}
                    src={transformAvatarUrl(url, 80)}
                    alt=""
                    width={40}
                    height={40}
                    loading="eager"
                    decoding="async"
                    className="h-10 w-10 rounded-full border-2 border-background object-cover"
                    style={{ marginLeft: i === 0 ? 0 : -10 }}
                  />
                ))}
              </div>
            )}
            <p className="text-sm font-medium text-muted-foreground">
              <span className="font-bold text-foreground">{HOME_STATS.students} students</span> from {HOME_STATS.countries}{" "}
              countries have joined
            </p>
          </div>
        </div>

        {/* Example card, following the headline's city */}
        <div
          className="relative rounded-[28px] border-2 border-border/70 bg-card p-5 shadow-[0_24px_60px_-20px_rgba(25,32,44,0.18)] sm:p-7"
          aria-label="Example of what you see: students heading to the same city, with what you have in common"
          role="img"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="min-h-[3.5rem] font-display text-lg font-bold text-foreground sm:min-h-0">Students heading to {city}</p>
            <ExampleTag />
          </div>
          <div className="mt-2" aria-hidden="true">
            {[
              ["L", "#F6C945", "From Germany · arrives 2 Sep", "Same uni"],
              ["T", "#2F5AE3", "From Poland · arrives 8 Sep", "Arrives same week"],
              ["C", "#F2564A", "From Italy · Sep to Feb", "Wants a flatmate"],
            ].map(([l, c, line, label], i) => (
              <div key={l} className={`flex items-center gap-3 py-3.5 ${i < 2 ? "border-b border-border/70" : ""}`}>
                <Initial letter={l} color={c} />
                <Line>{line}</Line>
                <Chip>{label}</Chip>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export const HomeGroupChats = ({ groupsHref }: HomeSectionsProps) => (
  <section className="bg-[#19202C] text-white">
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] [text-wrap:balance] sm:text-5xl">
          Arrive knowing <span className="text-[#F6C945]">someone.</span>
        </h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/75">
          As soon as you sign up, you're in the group chat for your city and your uni. Ask about housing, plan welcome
          week, and find the people arriving the same week as you.
        </p>
        <Button asChild size="lg" className="mt-8 h-12 w-full rounded-full sm:w-auto bg-[#F6C945] px-7 font-bold text-[#19202C] hover:bg-[#F6C945]/90">
          <Link to={groupsHref}>
            Find your group chat
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div className="rounded-[28px] bg-white/[0.06] p-5 ring-1 ring-white/10 sm:p-7" role="img" aria-label="Example of a city group chat">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MessageCircle className="h-5 w-5 text-white/70" aria-hidden="true" />
            <p className="font-display font-bold">Lisbon group chat</p>
          </div>
          <ExampleTag dark />
        </div>
        <div className="mt-6 space-y-3" aria-hidden="true">
          <div className="flex items-end gap-2.5">
            <Initial letter="A" color="#F2564A" size="h-8 w-8 text-xs" />
            <p className="max-w-[80%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-3 text-[15px]">
              Anyone else arriving the first week of September?
            </p>
          </div>
          <div className="flex items-end gap-2.5">
            <Initial letter="L" color="#2F5AE3" size="h-8 w-8 text-xs" />
            <p className="max-w-[80%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-3 text-[15px]">
              Me! Landing on the 3rd. Want to do welcome week together?
            </p>
          </div>
          <div className="flex justify-end">
            <p className="max-w-[80%] rounded-2xl rounded-br-md bg-[#F6C945] px-4 py-3 text-[15px] font-medium text-[#19202C]">
              Yes! I'm at NOVA, where are you studying?
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
);

export const HomeFlatmates = ({ flatmatesHref }: HomeSectionsProps) => (
  <section className="bg-[#EAE1D4] dark:bg-secondary">
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-2 lg:gap-16">
      <div className="lg:order-2">
        <span className="inline-flex rounded-full bg-background/70 px-3.5 py-1.5 text-sm font-semibold text-foreground">New</span>
        <h2 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] text-foreground [text-wrap:balance] sm:text-5xl">
          Find a flatmate who's on Erasmus too.
        </h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-foreground/75">
          Add your dates, budget and habits. See other students looking in your city, best matches first, and team up
          to find a place together.
        </p>
        <Button asChild size="lg" className="mt-8 h-12 w-full rounded-full sm:w-auto px-7 font-semibold">
          <Link to={flatmatesHref}>
            Find a flatmate
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div
        className="relative mx-auto w-full max-w-md rounded-[28px] bg-card p-6 shadow-[0_24px_60px_-20px_rgba(25,32,44,0.25)] sm:p-7 lg:order-1"
        role="img"
        aria-label="Example of a flatmate match card"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Initial letter="I" color="#2F5AE3" size="h-12 w-12 text-lg" />
            <Line>From France · Sciences Po</Line>
          </div>
          <ExampleTag />
        </div>
        <div className="mt-5 space-y-1.5 text-[15px] text-foreground" aria-hidden="true">
          <p>From 2 Feb · 5 months</p>
          <p>Up to €650/month</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" aria-hidden="true">
          {["Same move-in week", "Similar budget", "Both night owls"].map((r) => (
            <Chip key={r}>
              <Check className="h-3 w-3" /> {r}
            </Chip>
          ))}
        </div>
        <div className="mt-5 rounded-full border-2 border-foreground/20 py-2 text-center text-sm font-semibold text-foreground/75" aria-hidden="true">
          Message
        </div>
      </div>
    </div>
  </section>
);

export const HomeAlumni = ({ primaryHref, isAuthenticated }: HomeSectionsProps) => (
  <section className="bg-[#2F5AE3] text-white">
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] [text-wrap:balance] sm:text-5xl">
          Ask someone who&apos;s <span className="text-[#F6C945]">already been.</span>
        </h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-white">
          Find students who already did their exchange in your city and message them about neighbourhoods, rent and
          which courses are worth it.
        </p>
        <Button asChild size="lg" className="mt-8 h-12 w-full rounded-full sm:w-auto bg-white px-7 font-bold text-[#19202C] hover:bg-white/90">
          <Link to={primaryHref}>
            {isAuthenticated ? "Browse students" : "Find someone who's been"}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div className="rounded-[28px] bg-white p-5 text-[#19202C] sm:p-7" role="img" aria-label="Example of a message to a student who has been there">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Initial letter="E" color="#10B981" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <GraduationCap className="h-4 w-4 text-[#5A6270]" aria-hidden="true" /> Did Erasmus in Barcelona
              </p>
              <p className="mt-0.5 text-sm text-[#5A6270]">From Belgium · spring semester</p>
            </div>
          </div>
          <ExampleTag />
        </div>
        <div className="mt-6 space-y-3" aria-hidden="true">
          <div className="flex justify-end">
            <p className="max-w-[85%] rounded-2xl rounded-br-md bg-[#19202C] px-4 py-3 text-[15px] text-white">
              Hi! I'm going to UPF in spring. Which area would you live in?
            </p>
          </div>
          <div className="flex">
            <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-[#F1ECE4] px-4 py-3 text-[15px]">
              Gràcia if you like a local feel, Poblenou if you want the beach. Happy to send you the groups I used!
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const CITIES_FIRST = 12;

export const HomeCities = () => {
  const [showAll, setShowAll] = useState(false);
  return (
  <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
    <h2 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-foreground sm:text-5xl">Pick your city.</h2>
    <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
      Guides for {cityLandingData.length} Erasmus cities: who's going, room prices, arrival dates and common questions.
    </p>
    <ul className="mt-8 flex flex-wrap gap-2.5">
      {cityLandingData.map((c, i) => (
        // On phones only the first few show until "Show all"; every link stays in the page.
        <li key={c.slug} className={i >= CITIES_FIRST && !showAll ? "hidden sm:block" : undefined}>
          <Link
            to={`/erasmus/${c.slug}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-border/70 bg-card px-4 text-[15px] font-semibold text-foreground transition-colors hover:border-foreground/30"
          >
            {flagPrefix(c.flag)}
            {c.name}
          </Link>
        </li>
      ))}
    </ul>
    {!showAll && (
      <Button variant="outline" className="mt-5 h-11 rounded-full px-6 font-semibold sm:hidden" onClick={() => setShowAll(true)} aria-expanded={showAll}>
        Show all {cityLandingData.length} cities
      </Button>
    )}
  </section>
  );
};

export const HomeFinal = ({ isAuthenticated, primaryHref }: HomeSectionsProps) => (
  <section className="bg-[#19202C] text-white">
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
      <dl className="grid grid-cols-3 gap-4 border-b border-white/15 pb-10 sm:max-w-2xl">
        {[
          [HOME_STATS.students, "students"],
          [HOME_STATS.messages, "messages sent"],
          [HOME_STATS.countries, "home countries"],
        ].map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="mt-1 text-sm text-white/75 sm:text-base">{label}</dt>
            <dd className="font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-5xl">{n}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] [text-wrap:balance] sm:text-5xl">
            Your Erasmus starts before you land.
          </h2>
          <p className="mt-4 text-lg text-white/75">
            Free, made by an Erasmus student, and you can delete your account any time.
          </p>
        </div>
        <Button asChild size="lg" className="h-14 shrink-0 rounded-full bg-[#F6C945] px-8 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90">
          <Link to={primaryHref}>
            {isAuthenticated ? "See who's going" : "Find your people"}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  </section>
);
