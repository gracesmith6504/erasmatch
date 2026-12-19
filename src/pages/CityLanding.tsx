import { useParams, Link, useLocation } from "react-router-dom";
import NotFound from "@/pages/NotFound";
import { flagPrefix } from "@/lib/flagEmoji";
import { getCityBySlug, cityLandingData } from "@/data/cityLandingData";
import { useCityLandingData } from "@/hooks/useCityLandingData";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowRight, BedDouble, CalendarDays, Check, GraduationCap, Home, Lightbulb, MessageCircle, Search, Users } from "lucide-react";
import { SEO } from "@/components/SEO";
import { cityAlternates, cityDescription, cityJsonLd, cityPath, cityTitle, hasSpanish, intakeYear } from "@/lib/citySeo";
import { CITY_UI, allCityFaqs, local, roomRange, roomSource, type CityLang } from "@/lib/cityCopy";
import { ESimRecommendation } from "@/components/esim/ESimRecommendation";
import { CityUniversities } from "@/components/city/CityUniversities";
import { CityGuide } from "@/components/city/CityGuide";
import { loadCityGuide, type CityGuide as CityGuideData } from "@/data/cityGuides";
import { useEffect, useState } from "react";

const AVATAR_COLORS = ["#F6C945", "#2F5AE3", "#F2564A", "#10B981", "#8B5CF6"];

/** One row of the example "who's going" card. */
const PreviewRow = ({ color, initial, label, last }: { color: string; initial: string; label: string; last?: boolean }) => (
  <div className={`flex items-center gap-3 py-3.5 ${last ? "" : "border-b border-border/70"}`}>
    <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-base font-extrabold text-white" style={{ background: color }}>
      {initial}
    </span>
    <div className="flex min-w-0 flex-1 flex-col gap-1.5" aria-hidden="true">
      <span className="h-3 w-full max-w-24 rounded-full bg-foreground/15" />
      <span className="h-2.5 w-full max-w-36 rounded-full bg-foreground/10" />
    </div>
    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
      {label}
    </span>
  </div>
);

const CityLanding = () => {
  const { citySlug } = useParams<{ citySlug: string }>();
  const { pathname } = useLocation();
  const lang: CityLang = pathname.startsWith("/es/") ? "es" : "en";
  const cityInfo = citySlug ? getCityBySlug(citySlug) : undefined;
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { studentCount, universities, avatars } = useCityLandingData(cityInfo?.name ?? "");
  // The practical guide (biggest cities only) loads separately so other pages stay light.
  const [guide, setGuide] = useState<CityGuideData | undefined>();
  useEffect(() => {
    let alive = true;
    setGuide(undefined);
    if (cityInfo) loadCityGuide(cityInfo.slug).then((g) => alive && setGuide(g));
    return () => {
      alive = false;
    };
  }, [cityInfo]);

  if (!cityInfo || (lang === "es" && !hasSpanish(cityInfo))) return <NotFound />;

  const t = CITY_UI[lang];
  const l = local(cityInfo, lang);
  const year = intakeYear();
  const room = roomRange(cityInfo, lang);
  const faqs = allCityFaqs(cityInfo, lang, year, guide);
  const otherCities = cityLandingData.filter((c) => c.slug !== cityInfo.slug && (lang === "en" || hasSpanish(c)));
  const budget = cityInfo.room?.kind === "budget";

  // Wait for auth before choosing where the buttons go: signed-in people go
  // straight to the city's students.
  const authed = !authLoading && isAuthenticated;
  const signupLink = `/auth?mode=signup&signupCity=${encodeURIComponent(cityInfo.name)}`;
  const ctaLink = authed ? `/students?city=${encodeURIComponent(cityInfo.name)}` : signupLink;
  const flatLink = authed ? "/flatmates" : signupLink;
  const ctaLabel = authed ? t.ctaSee(l.name) : t.ctaJoin;

  return (
    <div className="-mb-10 min-h-screen bg-background md:-mb-8" lang={lang}>
      <SEO
        title={cityTitle(cityInfo, year, lang)}
        description={cityDescription(cityInfo, lang)}
        path={cityPath(cityInfo, lang)}
        jsonLd={cityJsonLd(cityInfo, lang, year, guide)}
        alternates={cityAlternates(cityInfo)}
        locale={lang === "es" ? "es_ES" : "en_US"}
        htmlLang={lang}
      />

      {/* Hero: blue city-guide band, so city pages look different from the homepage */}
      <section className="relative overflow-hidden bg-[#2F5AE3] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 hidden h-96 w-96 rounded-full bg-[#F6C945] lg:block" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-1/3 h-80 w-80 rounded-full bg-white/10" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-8 sm:px-8 md:pb-20 md:pt-14 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-[#19202C] px-3.5 py-1.5 text-sm font-bold text-white">
                {flagPrefix(cityInfo.flag)}
                {t.eyebrow(l.name, year)}
              </span>
              {hasSpanish(cityInfo) && (
                <Link
                  to={cityPath(cityInfo, lang === "es" ? "en" : "es")}
                  hrefLang={lang === "es" ? "en" : "es"}
                  className="text-sm font-semibold text-white underline underline-offset-4 hover:text-white/85"
                >
                  {t.langSwitch}
                </Link>
              )}
            </div>
            <h1 className="mt-6 font-display text-[2.8rem] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              {t.h1a}{" "}
              <span className="block [overflow-wrap:anywhere]">{l.name}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg font-medium leading-relaxed text-white sm:text-xl">{t.sub(l.name)}</p>
            <Button asChild size="lg" className="mt-8 h-14 w-full rounded-full bg-[#19202C] px-8 text-base font-bold text-white ring-1 ring-white/30 hover:bg-[#19202C]/90 sm:w-auto">
              <Link to={ctaLink}>
                {ctaLabel}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <p className="mt-3 text-sm font-semibold text-white">{t.free}</p>
          </div>

          {/* Who's going: real members' photos when there are enough (no names, no count),
              otherwise a labelled example. */}
          {avatars.length >= 3 ? (
            <div className="relative rounded-[28px] bg-card p-6 text-foreground shadow-[0_30px_70px_-24px_rgba(0,0,0,0.5)] sm:p-8">
              <p className="font-display text-xl font-extrabold text-foreground">{t.heading(studentCount, l.name)}</p>
              <div className="mt-6 flex items-center">
                {avatars.slice(0, 6).map((url, i) => (
                  <img
                    key={url}
                    src={url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-16 w-16 rounded-full border-[3px] border-card object-cover"
                    style={{ marginLeft: i === 0 ? 0 : -14 }}
                  />
                ))}
              </div>
              <Link
                to={ctaLink}
                className="mt-6 inline-flex h-11 items-center gap-1.5 rounded-full bg-[#F6C945] px-5 text-sm font-bold text-[#19202C] hover:bg-[#F6C945]/90"
              >
                {t.seeWho}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="relative rounded-[28px] bg-card p-5 text-foreground shadow-[0_30px_70px_-24px_rgba(0,0,0,0.5)] sm:p-7">
              <span className="absolute right-5 top-5 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground/70">{t.example}</span>
              <p className="pr-20 font-display text-lg font-bold text-foreground">{t.heading(0, l.name)}</p>
              <div className="mt-2">
                <PreviewRow color={AVATAR_COLORS[0]} initial="L" label={t.sameUni} />
                <PreviewRow color={AVATAR_COLORS[1]} initial="T" label={t.sameWeek} />
                <PreviewRow color={AVATAR_COLORS[2]} initial="C" label={t.flatmate} last />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How it works (less bottom space: the eSIM card follows) */}
      <section className={`mx-auto max-w-6xl px-5 pt-14 sm:px-8 md:pt-20 ${lang === "en" ? "pb-2" : "pb-14 md:pb-20"}`}>
        <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground sm:text-4xl">{t.howTitle}</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {t.how.map(([title, body], i) => {
            const Icon = [GraduationCap, Search, MessageCircle][i];
            const tile = [
              "bg-[#E8EEFD] text-[#2F5AE3] dark:bg-[#2F5AE3]/20 dark:text-[#9DB4FF]",
              "bg-[#FFF1C7] text-[#8A6400] dark:bg-[#F6C945]/15 dark:text-[#F6C945]",
              "bg-[#FFE7E0] text-[#A3301F] dark:bg-[#E5533D]/15 dark:text-[#FF9C8A]",
            ][i];
            return (
              <li key={title} className="rounded-3xl bg-card p-6 ring-1 ring-border/70">
                <span aria-hidden="true" className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tile}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <p className="mt-5 text-sm font-bold text-muted-foreground">
                  {lang === "es" ? "Paso" : "Step"} {i + 1}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-foreground">{title}</h3>
                <p className="mt-2 leading-relaxed text-foreground/75">{body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* eSIM recommendation (Airalo affiliate), English pages only. Early on the page,
          since it's something to sort before you fly. */}
      {lang === "en" && <ESimRecommendation country={cityInfo.country} city={cityInfo.name} />}

      {/* Flatmates */}
      <section className="bg-[#EAE1D4] dark:bg-secondary">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 sm:px-8 md:py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-background/70 px-3.5 py-1.5 text-sm font-semibold text-foreground">
              <BedDouble className="h-4 w-4" aria-hidden="true" />
              {lang === "es" ? "Nuevo" : "New"}
            </span>
            <h2 className="mt-5 font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground [text-wrap:balance] sm:text-5xl">
              {t.flatTitle(l.name)}
            </h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-foreground/75">{t.flatBody(l.name)}</p>
            {room && <p className="mt-3 max-w-lg font-semibold text-foreground">{t.flatRoom(room, budget)}</p>}
            <Button asChild size="lg" className="mt-7 h-12 rounded-full px-7 font-semibold">
              <Link to={flatLink}>
                {t.flatCta}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <div className="relative mx-auto w-full max-w-md rounded-[28px] bg-card p-6 shadow-[0_24px_60px_-20px_rgba(25,32,44,0.25)] sm:p-7">
            <span className="absolute right-5 top-5 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground/70">{t.example}</span>
            <div aria-hidden="true">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2F5AE3] font-display text-lg font-extrabold text-white">I</span>
              <div className="flex flex-col gap-1.5">
                <span className="h-3 w-20 rounded-full bg-foreground/15" />
                <span className="h-2.5 w-32 rounded-full bg-foreground/10" />
              </div>
            </div>
            <div className="mt-5 space-y-1.5 text-[15px] text-foreground">
              <p>{t.flatCardFrom}</p>
              <p>{t.flatCardBudget}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {t.flatReasons.map((r) => (
                <span key={r} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <Check className="h-3 w-3" /> {r}
                </span>
              ))}
            </div>
            <div className="mt-5 rounded-full bg-foreground py-2.5 text-center text-sm font-semibold text-background">{t.flatMessage}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Essentials */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-20">
        <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground [text-wrap:balance] sm:text-4xl">{t.factsTitle(l.name)}</h2>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">{l.tagline}.</span> {l.description}
        </p>
        <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {room && cityInfo.room && (
            <div className="rounded-3xl border-2 border-border/70 p-6">
              <dt className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <Home className="h-4 w-4" aria-hidden="true" /> {budget ? t.factBudget : t.factRoom}
              </dt>
              <dd className="mt-3">
                <span className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground">{room}</span>{" "}
                <span className="text-muted-foreground">{t.factRoomPer}</span>
                <a
                  href={cityInfo.room.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
                >
                  {t.source}: {roomSource(cityInfo, lang)}
                </a>
              </dd>
            </div>
          )}
          {l.arrivals && (
            <div className="rounded-3xl border-2 border-border/70 p-6">
              <dt className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <CalendarDays className="h-4 w-4" aria-hidden="true" /> {t.factArrivals}
              </dt>
              <dd className="mt-3 leading-relaxed text-foreground">{l.arrivals}</dd>
            </div>
          )}
          {cityInfo.esn && cityInfo.esn.length > 0 && (
            <div className="rounded-3xl border-2 border-border/70 p-6">
              <dt className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <Users className="h-4 w-4" aria-hidden="true" /> {t.factEsn}
              </dt>
              <dd className="mt-3 leading-relaxed text-foreground">{cityInfo.esn.join(" · ")}</dd>
            </div>
          )}
          {l.tip && (
            <div className="rounded-3xl bg-[#FFF6D9] p-6 dark:bg-yellow-950/30 sm:col-span-2 lg:col-span-1">
              <dt className="flex items-center gap-2 text-sm font-semibold text-foreground/70">
                <Lightbulb className="h-4 w-4" aria-hidden="true" /> {t.factTip}
              </dt>
              <dd className="mt-3 leading-relaxed text-foreground">{l.tip}</dd>
            </div>
          )}
        </dl>
      </section>

      {/* Practical guide (biggest cities only) */}
      {guide && <CityGuide guide={guide} lang={lang} cityName={l.name} />}

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-14 sm:px-8 md:py-20">
        <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground [text-wrap:balance] sm:text-4xl">{t.faqTitle(l.name)}</h2>
        <Accordion type="single" collapsible className="mt-6 w-full">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`}>
              <AccordionTrigger className="text-left text-base font-semibold text-foreground">{faq.question}</AccordionTrigger>
              <AccordionContent forceMount className="text-base leading-relaxed text-muted-foreground data-[state=closed]:hidden">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* Other cities */}
      <section className="border-t border-border/60 bg-secondary/40">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground">{t.othersTitle}</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {otherCities.map((city) => (
              <li key={city.slug}>
                <Link
                  to={cityPath(city, lang)}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-border/70 bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-foreground/30"
                >
                  {flagPrefix(city.flag)}
                  {local(city, lang).name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Universities: the main ones first, the rest behind "Show all" */}
      {universities.length > 0 && (
        <CityUniversities
          title={t.unisTitle(l.name)}
          sub={t.unisSub}
          allLabel={t.unisAll}
          fewerLabel={t.unisFewer}
          names={universities.map((u) => u.name)}
          hrefFor={(name) =>
            authed
              ? `/students?city=${encodeURIComponent(cityInfo.name)}&university=${encodeURIComponent(name)}`
              : signupLink
          }
        />
      )}

      {/* Final call to action */}
      <section className="border-b border-white/10 bg-[#19202C] text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-end md:justify-between md:py-20">
          <div>
            <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] [text-wrap:balance] sm:text-5xl">
              {t.finalTitle(l.name)}
            </h2>
            <p className="mt-4 text-lg text-white/75">{t.finalSub}</p>
          </div>
          <Button asChild size="lg" className="h-14 shrink-0 rounded-full bg-[#F6C945] px-8 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90">
            <Link to={ctaLink}>
              {ctaLabel}
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
};

export default CityLanding;
