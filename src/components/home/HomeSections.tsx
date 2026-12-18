import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, GraduationCap, MessageCircle, BedDouble } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { transformAvatarUrl } from "@/lib/avatar";
import { flagPrefix } from "@/lib/flagEmoji";
import { cityLandingData } from "@/data/cityLandingData";

/** The site's real numbers (checked Dec 2026). Round down, never up. */
// Also used in index.html's <noscript> fallback: keep the two in step.
import { HOME_STATS } from "@/lib/homeStats";
export { HOME_STATS };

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

type CityPreview = { count: number; avatars: string[] };

/** Real people per hero city: a count and up to 6 photos (no names), for the signed-out preview. */
function useHeroCityPreviews(enabled: boolean) {
  const [previews, setPreviews] = useState<Record<string, CityPreview>>({});
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    Promise.all(
      HERO_CITIES.map(async (c) => {
        const [stats, pics] = await Promise.all([
          supabase.rpc("get_city_stats", { _city_name: c }),
          supabase.rpc("get_city_preview_avatars", { _city_name: c }),
        ]);
        const count = Number(stats.data?.[0]?.student_count ?? 0);
        const avatars = ((pics.data as { avatar_url: string | null }[] | null) ?? [])
          .map((r) => r.avatar_url)
          .filter((u): u is string => !!u)
          .slice(0, 6);
        return [c, { count, avatars }] as const;
      }),
    ).then((rows) => {
      if (alive) setPreviews(Object.fromEntries(rows));
    });
    return () => {
      alive = false;
    };
  }, [enabled]);
  return previews;
}

const ExampleTag = ({ dark = false, light = false }: { dark?: boolean; light?: boolean }) => (
  <span
    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
      dark ? "bg-white/15 text-white/85" : light ? "bg-[#F3EEE8] text-[#19202C]/70" : "bg-secondary text-foreground/70"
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

const Chip = ({ children, light = false }: { children: React.ReactNode; light?: boolean }) => (
  <span
    className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ${
      light ? "" : "dark:bg-emerald-950/40 dark:text-emerald-300"
    }`}
  >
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
  // Signed-out visitors see real photos for the hero city with the most of them.
  // The card stays on that one city (the headline keeps cycling), so it never jumps.
  const previews = useHeroCityPreviews(!isAuthenticated);
  const previewCity = Object.entries(previews)
    .filter(([, p]) => p.avatars.length >= 4)
    .sort((a, b) => b[1].avatars.length - a[1].avatars.length || b[1].count - a[1].count)[0]?.[0];
  const preview = previewCity ? previews[previewCity] : undefined;
  const [avatars, setAvatars] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    // Photos only: signed-out visitors don't get names or countries.
    const show = (data: { avatar_url: string | null }[] | null) => {
      if (alive && data) setAvatars(data.filter((p) => p.avatar_url).map((p) => p.avatar_url!).slice(0, 6));
    };
    supabase.rpc("get_featured_avatars").then(({ data, error }) => {
      // Until the database update is applied, fall back to the older function.
      if (error) supabase.rpc("get_featured_activity_profiles").then(({ data: old }) => show(old));
      else show(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="relative overflow-hidden bg-[#19202C] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#2F5AE3] sm:h-[28rem] sm:w-[28rem]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-white/[0.05]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-14 pt-8 sm:px-8 md:pb-24 md:pt-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div>
          <span className="inline-flex items-center rounded-full bg-[#F6C945] px-3.5 py-1.5 text-sm font-bold text-[#19202C]">
            Free for Erasmus and exchange students
          </span>
          <h1 className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-6xl lg:text-[4.4rem]">
            Is anyone else going to <span className="sr-only">your city? </span>
            {/* The city changes every few seconds; screen readers get "your city" instead. */}
            <span
              aria-hidden="true"
              className="mt-2 flex w-fit items-baseline overflow-hidden whitespace-nowrap rounded-[18px] bg-[#F6C945] px-3 pb-1.5 pt-0.5 text-[#19202C] sm:rounded-3xl sm:px-4"
            >
              <span key={city} className="inline-block motion-safe:animate-[slideUp_0.3s_ease-out]">
                {city}
              </span>
              ?
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg font-medium leading-relaxed text-white/85 sm:text-xl">
            Don't spend your first week alone. See who's going to your city, uni and dates, and say hi before you land.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              asChild
              size="lg"
              className="h-14 rounded-full bg-[#F6C945] px-8 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90"
            >
              <Link to={primaryHref}>
                {isAuthenticated ? "See who's going" : "Find your people"}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            {!isAuthenticated && (
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="h-14 rounded-full px-6 text-base font-bold text-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/auth?mode=login">Log in</Link>
              </Button>
            )}
          </div>
          <div className="mt-7 flex min-h-10 flex-wrap items-center gap-x-4 gap-y-2">
            {avatars.length >= 3 && (
              <div className="flex shrink-0 items-center">
                {avatars.map((url, i) => (
                  <img
                    key={url}
                    src={transformAvatarUrl(url, 96)}
                    alt=""
                    width={48}
                    height={48}
                    loading="eager"
                    decoding="async"
                    className="h-12 w-12 rounded-full border-2 border-[#19202C] object-cover"
                    style={{ marginLeft: i === 0 ? 0 : -10 }}
                  />
                ))}
              </div>
            )}
            <p className="text-sm font-medium text-white/80">
              <span className="font-bold text-white">{HOME_STATS.students} students</span> from {HOME_STATS.countries}{" "}
              countries have joined
            </p>
          </div>
          <ul className="mt-6 flex flex-col gap-2 text-[15px] font-semibold sm:flex-row sm:flex-wrap">
            {[
              { icon: MessageCircle, text: "Meet people before you land" },
              { icon: BedDouble, text: "Find someone to flat-hunt with" },
              { icon: GraduationCap, text: "Ask students who've already been" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4 text-white">
                <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6C945] text-[#19202C]">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* Who's going: real photos (no names) when the city has enough people; otherwise a labelled example. */}
        {preview && previewCity ? (
          <div className="relative rounded-[28px] bg-white p-5 text-[#19202C] shadow-[0_30px_70px_-24px_rgba(0,0,0,0.6)] sm:p-7">
            <p className="font-display text-lg font-extrabold">
              {preview.count >= 10 ? `${preview.count} students have signed up for ${previewCity}` : `Students heading to ${previewCity}`}
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3" role="img" aria-label={`Photos of students heading to ${previewCity}`}>
              {preview.avatars.map((url) => (
                <img
                  key={url}
                  src={transformAvatarUrl(url, 192)}
                  alt=""
                  loading="eager"
                  decoding="async"
                  className="aspect-square w-full rounded-2xl bg-[#F3EEE8] object-cover"
                />
              ))}
            </div>
            <p className="mt-4 text-sm font-medium text-[#19202C]/75">Names and profiles show once you join.</p>
            <Link
              to={primaryHref}
              className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-[#19202C] px-5 text-sm font-bold text-white hover:bg-[#19202C]/90"
            >
              See who's going to {previewCity}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div
            className="relative rounded-[28px] bg-white p-5 text-[#19202C] shadow-[0_30px_70px_-24px_rgba(0,0,0,0.6)] sm:p-7"
            aria-label="Example of what you see: students heading to the same city, with what you have in common"
            role="img"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="min-h-[3.5rem] font-display text-lg font-extrabold text-[#19202C] sm:min-h-0">Students heading to {city}</p>
              <ExampleTag light />
            </div>
            <div className="mt-2" aria-hidden="true">
              {[
                ["L", "#F6C945", "From Germany · arrives 2 Sep", "Same uni"],
                ["T", "#2F5AE3", "From Poland · arrives 8 Sep", "Arrives same week"],
                ["C", "#F2564A", "From Italy · Sep to Feb", "Wants a flatmate"],
              ].map(([l, c, line, label], i) => (
                <div key={l} className={`flex items-center gap-3 py-3.5 text-[#19202C] ${i < 2 ? "border-b border-[#19202C]/10" : ""}`}>
                  <Initial letter={l} color={c} />
                  <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-[#19202C]/80 sm:text-sm">{line}</p>
                  <Chip light>{label}</Chip>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export const HomeDirectMessages = ({ primaryHref }: HomeSectionsProps) => (
  <section className="relative overflow-hidden bg-[#F6C945] text-[#19202C]">
    <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/20" />
    <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-2 lg:gap-16">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full bg-[#19202C] px-3.5 py-1.5 text-sm font-bold text-white">
          <MessageCircle className="h-4 w-4 text-[#F6C945]" aria-hidden="true" /> Direct messages
        </span>
        <h2 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] [text-wrap:balance] sm:text-5xl">
          Message anyone going. Just the two of you.
        </h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#19202C]/85">
          Found someone at your uni or landing the same week? Send them a message straight from their profile.
        </p>
        <Button asChild size="lg" className="mt-8 h-12 w-full rounded-full bg-[#19202C] px-7 font-bold text-white hover:bg-[#19202C]/90 sm:w-auto">
          <Link to={primaryHref}>
            See who you can message
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
        <p className="mt-4 text-sm font-medium text-[#19202C]/80">There's also a group chat for your city and your uni.</p>
      </div>
      <div className="rounded-[28px] bg-white p-5 text-[#19202C] shadow-[0_30px_60px_-30px_rgba(25,32,44,0.6)] sm:p-7" role="img" aria-label="Example of a direct message conversation">
        <div className="flex items-center justify-between gap-3 border-b border-[#19202C]/10 pb-4">
          <div className="flex items-center gap-3">
            <Initial letter="L" color="#2F5AE3" size="h-11 w-11 text-base" />
            <div>
              <p className="font-display font-extrabold leading-tight">Lucía</p>
              <p className="text-xs font-medium text-[#19202C]/70">Also going to Lisbon · arrives 3 Sep</p>
            </div>
          </div>
          <ExampleTag light />
        </div>
        <div className="mt-5 space-y-3" aria-hidden="true">
          <div className="flex justify-end">
            <p className="max-w-[80%] rounded-[20px] rounded-br-md bg-[#2F5AE3] px-4 py-3 text-[15px] text-white">
              Hi! Saw we're both at NOVA in September. Where are you living?
            </p>
          </div>
          <div className="flex">
            <p className="max-w-[80%] rounded-[20px] rounded-bl-md bg-[#F3EEE8] px-4 py-3 text-[15px]">
              Hey!! Still looking, probably Arroios. Want to look together?
            </p>
          </div>
          <div className="flex justify-end">
            <p className="max-w-[80%] rounded-[20px] rounded-br-md bg-[#2F5AE3] px-4 py-3 text-[15px] text-white">
              Yes! I land on the 3rd too
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
);

/** Example match card used in the flatmates section. */
const FlatmateExampleCard = ({
  initial,
  color,
  line,
  dates,
  budget,
  reasons,
  room,
  className = "",
}: {
  initial: string;
  color: string;
  line: string;
  dates: string;
  budget: string;
  reasons: string[];
  room?: boolean;
  className?: string;
}) => (
  <div className={`rounded-[26px] bg-white p-5 text-[#19202C] shadow-[0_30px_60px_-24px_rgba(25,32,44,0.45)] sm:p-6 ${className}`}>
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Initial letter={initial} color={color} size="h-12 w-12 text-lg" />
        <p className="min-w-0 flex-1 text-sm font-medium leading-snug text-[#19202C]/80">{line}</p>
      </div>
      <ExampleTag light />
    </div>
    {room && (
      <span className="mt-4 inline-flex rounded-full bg-[#FFE7E0] px-2.5 py-1 text-xs font-bold text-[#A3301F]">Has a room</span>
    )}
    <div className="mt-4 space-y-1 text-[15px]">
      <p>{dates}</p>
      <p className="font-semibold">{budget}</p>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      {reasons.map((r) => (
        <Chip key={r} light>
          <Check className="h-3 w-3" /> {r}
        </Chip>
      ))}
    </div>
  </div>
);

export const HomeFlatmates = ({ flatmatesHref }: HomeSectionsProps) => (
  <section className="relative overflow-hidden bg-[#FF6B57] text-[#19202C]">
    {/* Soft shapes for depth; decorative only */}
    <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#FFB199]/40" />
    <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-[#F6C945]/25" />
    <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full bg-[#19202C] px-3.5 py-1.5 text-sm font-bold text-white">
          <span className="h-2 w-2 rounded-full bg-[#F6C945]" aria-hidden="true" /> New: flatmate search
        </span>
        <h2 className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.035em] [text-wrap:balance] sm:text-6xl">
          Find a flatmate who's on Erasmus too.
        </h2>
        <p className="mt-5 max-w-lg text-lg font-medium leading-relaxed text-[#19202C]/85">
          Add your dates, budget and habits. See other students looking in your city, best matches first, and team up
          to find a place together.
        </p>
        <ul className="mt-6 flex flex-wrap gap-2">
          {["Takes a minute", "Matched on dates, budget and habits", "Free to message"].map((t) => (
            <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3.5 py-1.5 text-sm font-semibold">
              <Check className="h-4 w-4 text-[#A3301F]" aria-hidden="true" /> {t}
            </li>
          ))}
        </ul>
        <Button asChild size="lg" className="mt-8 h-14 w-full rounded-full bg-[#19202C] px-8 text-base font-bold text-white hover:bg-[#19202C]/90 sm:w-auto">
          <Link to={flatmatesHref}>
            Start my flatmate search
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <div className="relative mx-auto h-[25rem] w-full max-w-md sm:h-[27rem]" role="img" aria-label="Two example flatmate match cards">
        <FlatmateExampleCard
          className="absolute left-0 right-8 top-0 -rotate-[4deg] sm:right-12"
          initial="M"
          color="#8B5CF6"
          line="From Italy · Politecnico"
          dates="From 1 Sep · 10 months"
          budget="Room is €620/month"
          reasons={["Both very tidy"]}
          room
        />
        <FlatmateExampleCard
          className="absolute bottom-0 left-6 right-0 rotate-[2deg] sm:left-12"
          initial="I"
          color="#2F5AE3"
          line="From France · Sciences Po"
          dates="From 2 Feb · 5 months"
          budget="Up to €650/month"
          reasons={["Same move-in week", "Similar budget", "Both night owls"]}
        />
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
          <Link to={isAuthenticated ? "/students?view=been" : primaryHref}>
            {isAuthenticated ? "See who's already been" : "Find someone who's been"}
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
  <section className="relative overflow-hidden bg-[#2F5AE3] text-white">
    <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 hidden h-72 w-72 rounded-full bg-[#F6C945] md:block" />
    <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
      <dl className="grid grid-cols-3 gap-4 border-b border-white/25 pb-10 sm:max-w-2xl">
        {[
          [HOME_STATS.students, "students"],
          [HOME_STATS.messages, "messages sent"],
          [HOME_STATS.countries, "home countries"],
        ].map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="mt-1 text-sm text-white/90 sm:text-base">{label}</dt>
            <dd className="font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-5xl">{n}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] [text-wrap:balance] sm:text-5xl">
            Your Erasmus starts before you land.
          </h2>
          <p className="mt-4 text-lg text-white/90">
            Free, made by an Erasmus student, and you can delete your account any time.
          </p>
        </div>
        <Button asChild size="lg" className="relative h-14 shrink-0 rounded-full bg-[#19202C] px-8 text-base font-bold text-white hover:bg-[#19202C]/90">
          <Link to={primaryHref}>
            {isAuthenticated ? "See who's going" : "Find your people"}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  </section>
);
