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
import { CITY_UI, cityFaqs, local, roomRange, roomSource, type CityLang } from "@/lib/cityCopy";
import { ESimRecommendation } from "@/components/esim/ESimRecommendation";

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

  if (!cityInfo || (lang === "es" && !hasSpanish(cityInfo))) return <NotFound />;

  const t = CITY_UI[lang];
  const l = local(cityInfo, lang);
  const year = intakeYear();
  const room = roomRange(cityInfo, lang);
  const faqs = [...cityFaqs(cityInfo, lang, year), ...(lang === "es" ? cityInfo.es?.faqs ?? [] : cityInfo.faqs)];
  const otherCities = cityLandingData.filter((c) => c.slug !== cityInfo.slug && (lang === "en" || hasSpanish(c)));
  const budget = cityInfo.room?.kind === "budget";

  // Wait for auth before choosing where the buttons go: signed-in people go
  // straight to the city's students.
  const authed = !authLoading && isAuthenticated;
  const ctaLink = authed ? `/students?city=${encodeURIComponent(cityInfo.name)}` : "/auth?mode=signup";
  const flatLink = authed ? "/flatmates" : "/auth?mode=signup";
  const ctaLabel = authed ? t.ctaSee(l.name) : t.ctaJoin;

  return (
    <div className="min-h-screen bg-background" lang={lang}>
      <SEO
        title={cityTitle(cityInfo, year, lang)}
        description={cityDescription(cityInfo, lang)}
        path={cityPath(cityInfo, lang)}
        jsonLd={cityJsonLd(cityInfo, lang, year)}
        alternates={cityAlternates(cityInfo)}
        locale={lang === "es" ? "es_ES" : "en_US"}
        htmlLang={lang}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#19202C] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#2F5AE3] sm:h-[28rem] sm:w-[28rem]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-8 sm:px-8 md:pb-20 md:pt-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-[#F6C945] px-3.5 py-1.5 text-sm font-bold text-[#19202C]">
                {flagPrefix(cityInfo.flag)}
                {t.eyebrow(l.name, year)}
              </span>
              {hasSpanish(cityInfo) && (
                <Link
                  to={cityPath(cityInfo, lang === "es" ? "en" : "es")}
                  hrefLang={lang === "es" ? "en" : "es"}
                  className="text-sm font-semibold text-white/85 underline underline-offset-4 hover:text-white"
                >
                  {t.langSwitch}
                </Link>
              )}
            </div>
            <h1 className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              {t.h1a}{" "}
              <span className="mt-2 inline-block rounded-[18px] bg-[#F6C945] px-3 pb-1.5 pt-0.5 text-[#19202C] [overflow-wrap:anywhere] sm:rounded-3xl sm:px-4">
                {l.name}?
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg font-medium leading-relaxed text-white/85 sm:text-xl">{t.sub(l.name)}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="h-14 rounded-full bg-[#F6C945] px-8 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90">
                <Link to={ctaLink}>
                  {ctaLabel}
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <span className="text-sm font-medium text-white/80 sm:ml-2">{t.free}</span>
            </div>
          </div>

          {/* Who's going. With enough real members: their photos (names
              hidden, no claims about them). Otherwise an example, labelled. */}
          {avatars.length >= 3 ? (
            <div className="relative rounded-[28px] bg-card p-6 text-foreground shadow-[0_30px_70px_-24px_rgba(0,0,0,0.6)] sm:p-8">
              <p className="font-display text-xl font-bold text-foreground">{t.heading(studentCount, l.name)}</p>
              <div className="mt-6 flex items-center">
                {avatars.slice(0, 6).map((url, i) => (
                  <img
                    key={url}
                    src={url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-14 rounded-full border-[3px] border-card object-cover"
                    style={{ marginLeft: i === 0 ? 0 : -14 }}
                  />
                ))}
              </div>
              <div aria-hidden="true" className="mt-6 space-y-3">
                <span className="block h-3 w-3/4 rounded-full bg-foreground/10" />
                <span className="block h-3 w-1/2 rounded-full bg-foreground/10" />
              </div>
              <p className="mt-6 text-sm font-medium text-muted-foreground">{t.hiddenNames}</p>
            </div>
          ) : (
            <div className="relative rounded-[28px] bg-card p-5 text-foreground shadow-[0_30px_70px_-24px_rgba(0,0,0,0.6)] sm:p-7">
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

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-20">
        <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground sm:text-4xl">{t.howTitle}</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {t.how.map(([title, body], i) => {
            const Icon = [GraduationCap, Search, MessageCircle][i];
            return (
              <li key={title} className="rounded-3xl bg-secondary/70 p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground font-display text-base font-extrabold text-background">
                    {i + 1}
                  </span>
                  <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-foreground">{title}</h3>
                <p className="mt-2 leading-relaxed text-foreground/75">{body}</p>
              </li>
            );
          })}
        </ol>
      </section>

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

      {/* eSIM recommendation (Airalo affiliate), English pages only */}
      {lang === "en" && <ESimRecommendation country={cityInfo.country} city={cityInfo.name} />}

      {/* Universities on ErasMatch */}
      {universities.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-16">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground sm:text-3xl">{t.unisTitle(l.name)}</h2>
          <p className="mt-2 text-muted-foreground">{t.unisSub}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {universities.map((uni) => (
              <li key={uni.name}>
                <Link
                  to={authed ? `/students?city=${encodeURIComponent(cityInfo.name)}&university=${encodeURIComponent(uni.name)}` : "/auth?mode=signup"}
                  className="group flex items-center justify-between gap-3 rounded-2xl border-2 border-border/70 bg-card px-5 py-4 transition-colors hover:border-foreground/30"
                >
                  <span className="font-medium text-foreground">{uni.name}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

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

      {/* Final call to action */}
      <section className="bg-[#19202C] text-white">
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
