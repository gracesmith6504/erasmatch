import { Link } from "react-router-dom";
import { ArrowRight, Building2, Check, GraduationCap, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SEO } from "@/components/SEO";
import { cityLandingData } from "@/data/cityLandingData";
import { cityPath } from "@/lib/citySeo";
import { GROUPS, GROUPS_PATH, groupsJsonLd } from "@/lib/groupsCopy";

const SIGNUP = "/auth?mode=signup";
const CHAT_ICONS = [Building2, GraduationCap];

/** Public page for /groups when signed out: what the group chats are, for search and AI. */
const GroupsLanding = () => (
  <div className="-mb-10 min-h-screen bg-background md:-mb-8">
    <SEO title={GROUPS.title} description={GROUPS.description} path={GROUPS_PATH} jsonLd={groupsJsonLd()} />

    {/* Hero */}
    <section className="relative overflow-hidden bg-[#19202C] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#2F5AE3] sm:h-[26rem] sm:w-[26rem]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-8 sm:px-8 md:pb-20 md:pt-14 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F6C945] px-3.5 py-1.5 text-sm font-bold text-[#19202C]">
            <MessagesSquare className="h-4 w-4" aria-hidden="true" /> {GROUPS.eyebrow}
          </span>
          <h1 className="mt-6 font-display text-[2.5rem] font-extrabold leading-[1.04] tracking-[-0.035em] [text-wrap:balance] sm:text-6xl">
            {GROUPS.h1}
          </h1>
          <p className="mt-5 max-w-xl text-lg font-medium leading-relaxed text-white/85 sm:text-xl">{GROUPS.sub}</p>
          <Button asChild size="lg" className="mt-8 h-14 w-full rounded-full bg-[#F6C945] px-8 text-base font-bold text-[#19202C] hover:bg-[#F6C945]/90 sm:w-auto">
            <Link to={SIGNUP}>
              {GROUPS.cta}
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <p className="mt-3 text-sm font-semibold text-white/80">{GROUPS.free}</p>
        </div>

        <div className="relative rounded-[28px] bg-card p-6 text-foreground shadow-[0_30px_70px_-24px_rgba(0,0,0,0.6)] sm:p-8">
          <h2 className="font-display text-xl font-extrabold">{GROUPS.chatsTitle}</h2>
          <ul className="mt-5 space-y-5">
            {GROUPS.chats.map((c, i) => {
              const Icon = CHAT_ICONS[i];
              return (
                <li key={c.name} className="flex gap-4">
                  <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${i === 0 ? "bg-[#E8EEFD] text-[#2F5AE3]" : "bg-[#FFF4CF] text-[#19202C]"}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-extrabold">{c.name}</h3>
                    <p className="mt-1 leading-relaxed text-muted-foreground">{c.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>

    {/* How it works */}
    <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-20">
      <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground sm:text-4xl">{GROUPS.howTitle}</h2>
      <ol className="mt-8 grid gap-4 md:grid-cols-3">
        {GROUPS.how.map(([title, body], i) => (
          <li key={title} className={`rounded-3xl p-6 ${["bg-[#E8EEFD] dark:bg-[#2F5AE3]/20", "bg-[#FFF4CF] dark:bg-[#F6C945]/15", "bg-[#FFE3DE] dark:bg-[#FF6B57]/15"][i]}`}>
            <p className="text-sm font-bold text-foreground/70">Step {i + 1}</p>
            <h3 className="mt-2 font-display text-xl font-extrabold text-foreground">{title}</h3>
            <p className="mt-2 leading-relaxed text-foreground/80">{body}</p>
          </li>
        ))}
      </ol>
    </section>

    {/* Why not WhatsApp */}
    <section className="bg-secondary/50">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-20">
        <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground sm:text-4xl">{GROUPS.whyTitle}</h2>
        <ul className="mt-6 max-w-3xl space-y-4">
          {GROUPS.why.map((w) => (
            <li key={w} className="flex gap-3 text-lg leading-relaxed text-foreground/85">
              <Check className="mt-1 h-5 w-5 shrink-0 text-[#2F5AE3] dark:text-[#8AA6FF]" aria-hidden="true" />
              {w}
            </li>
          ))}
        </ul>
      </div>
    </section>

    {/* FAQ */}
    <section className="mx-auto max-w-3xl px-5 py-14 sm:px-8 md:py-20">
      <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground sm:text-4xl">{GROUPS.faqTitle}</h2>
      <Accordion type="single" collapsible className="mt-6 w-full">
        {GROUPS.faqs.map((faq, i) => (
          <AccordionItem key={faq.question} value={`faq-${i}`}>
            <AccordionTrigger className="text-left text-base font-semibold text-foreground">{faq.question}</AccordionTrigger>
            <AccordionContent forceMount className="text-base leading-relaxed text-muted-foreground data-[state=closed]:hidden">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>

    {/* Cities */}
    <section className="border-t border-border/60 bg-secondary/40">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground">{GROUPS.citiesTitle}</h2>
        <p className="mt-2 text-muted-foreground">{GROUPS.citiesSub}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {cityLandingData.map((city) => (
            <li key={city.slug}>
              <Link
                to={cityPath(city)}
                className="inline-flex items-center rounded-full border-2 border-border/70 bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-foreground/30"
              >
                Erasmus in {city.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>

    {/* Final call to action */}
    <section className="border-b border-white/10 bg-[#2F5AE3] text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-end md:justify-between md:py-20">
        <div>
          <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] [text-wrap:balance] sm:text-5xl">{GROUPS.finalTitle}</h2>
          <p className="mt-4 text-lg text-white/85">{GROUPS.finalSub}</p>
        </div>
        <Button asChild size="lg" className="h-14 shrink-0 rounded-full bg-[#19202C] px-8 text-base font-bold text-white hover:bg-[#19202C]/90">
          <Link to={SIGNUP}>
            {GROUPS.cta}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  </div>
);

export default GroupsLanding;
