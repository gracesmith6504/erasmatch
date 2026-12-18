import { Link } from "react-router-dom";
import { Users, MessageSquare, BedDouble } from "lucide-react";
import { HOME_STATS } from "@/lib/homeStats";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="About ErasMatch: meet the Erasmus students going to your city"
        description="ErasMatch is a free site where Erasmus and exchange students find the people going to the same city, uni and dates before they arrive."
        path="/about"
        keywords="erasmatch about, erasmus student community, study abroad platform, erasmus mission, erasmus exchange support"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "ErasMatch",
          url: "https://www.erasmatch.com/",
          logo: "https://www.erasmatch.com/erasmatch_favicon_64x64.png",
          description: "A community that connects Erasmus students before they arrive in their host city.",
        }}
      />
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#19202C] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[#2F5AE3]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 left-1/4 h-64 w-64 rounded-full bg-[#F6C945]" />
        <div className="relative mx-auto max-w-4xl px-5 pb-24 pt-12 sm:px-6 sm:pt-16">
          <span className="inline-flex rounded-full bg-[#F6C945] px-3.5 py-1.5 text-sm font-bold text-[#19202C]">About ErasMatch</span>
          <h1 className="mt-5 max-w-3xl font-display text-[2.5rem] font-extrabold leading-[1.03] tracking-[-0.035em] [text-wrap:balance] sm:text-6xl">
            Nobody should start Erasmus not knowing anyone.
          </h1>
          <p className="mt-5 max-w-2xl text-lg font-medium text-white/85">
            ErasMatch is a free site where Erasmus and exchange students find the people going to the same city,
            uni and dates, before they arrive.
          </p>
        </div>
      </section>

      {/* What you can do */}
      <section className="relative mx-auto -mt-14 max-w-5xl px-5 sm:px-6">
        <h2 className="sr-only">What you can do on ErasMatch</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-[28px] bg-[#2F5AE3] p-6 text-white shadow-[0_30px_60px_-34px_rgba(25,32,44,0.6)]">
            <Users className="h-8 w-8" aria-hidden="true" />
            <h3 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.02em]">Find people</h3>
            <p className="mt-2 text-white/90">See who's going to your city, filter by uni and arrival date, and message anyone.</p>
          </div>
          <div className="rounded-[28px] bg-[#F6C945] p-6 text-[#19202C] shadow-[0_30px_60px_-34px_rgba(25,32,44,0.6)]">
            <MessageSquare className="h-8 w-8" aria-hidden="true" />
            <h3 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.02em]">Group chats</h3>
            <p className="mt-2 text-[#19202C]/85">Every city and uni has its own chat for questions, plans and meetups.</p>
          </div>
          <div className="rounded-[28px] bg-[#FF6B57] p-6 text-[#19202C] shadow-[0_30px_60px_-34px_rgba(25,32,44,0.6)]">
            <BedDouble className="h-8 w-8" aria-hidden="true" />
            <h3 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.02em]">Flatmates</h3>
            <p className="mt-2 text-[#19202C]/85">Find someone with similar dates, budget and habits to live with.</p>
          </div>
        </div>
      </section>

      {/* Numbers */}
      <section className="mx-auto max-w-5xl px-5 py-14 sm:px-6">
        <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-foreground">So far</h2>
        <dl className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
          {[
            { n: HOME_STATS.students, l: "students joined" },
            { n: HOME_STATS.messages, l: "messages sent" },
            { n: HOME_STATS.countries, l: "home countries" },
          ].map(({ n, l }) => (
            <div key={l} className="rounded-[24px] bg-card p-4 ring-1 ring-border/70 sm:p-6">
              <dt className="sr-only">{l}</dt>
              <dd className="font-display text-3xl font-extrabold tracking-[-0.03em] text-foreground sm:text-5xl">{n}</dd>
              <dd className="mt-1 text-sm text-muted-foreground sm:text-base">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Who's behind it */}
      <section className="mx-auto max-w-5xl px-5 pb-14 sm:px-6">
        <div className="rounded-[28px] bg-card p-6 ring-1 ring-border/70 sm:p-10">
          <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-foreground">Who's behind ErasMatch?</h2>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-foreground/85">
            Hi! I'm Grace Smith, a student and developer who likes building tools that make life easier for other students.
            I built ErasMatch to solve real problems I noticed in the Erasmus process, and I keep adding features based on your feedback.
          </p>
          <p className="mt-4 text-lg">
            <a href="mailto:erasmatchbusiness@gmail.com" className="font-semibold text-[#2F5AE3] underline underline-offset-4 dark:text-[#8AA6FF]">
              erasmatchbusiness@gmail.com
            </a>
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-[#F6C945] text-[#19202C]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#FF6B57]" />
        <div className="relative mx-auto max-w-4xl px-5 py-16 sm:px-6">
          <h2 className="max-w-xl font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em]">See who's going to your city.</h2>
          <p className="mt-3 text-lg text-[#19202C]/85">Free, and it takes a minute.</p>
          <Button asChild size="lg" className="mt-6 h-14 rounded-full bg-[#19202C] px-8 text-base font-bold text-white hover:bg-[#19202C]/90">
            <Link to="/auth?mode=signup">Join ErasMatch</Link>
          </Button>
        </div>
      </section>
    </div>
  );
};

export default About;