import { Bus, ClipboardList, ExternalLink, GraduationCap, Home, MapPin, Wallet } from "lucide-react";
import type { CityGuide as Guide } from "@/data/cityGuides";
import type { CityLang } from "@/lib/cityCopy";
import { guideName } from "@/data/cityGuides";
import { GUIDE_UI, checkedLabel } from "@/lib/cityGuideCopy";

const Card = ({ icon: Icon, title, children, className = "" }: { icon: typeof Home; title: string; children: React.ReactNode; className?: string }) => (
  <div className={`mb-4 break-inside-avoid rounded-3xl border-2 border-border/70 p-6 ${className}`}>
    <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-foreground">
      <Icon className="h-5 w-5 shrink-0 text-[#2F5AE3] dark:text-blue-400" aria-hidden="true" /> {title}
    </h3>
    <div className="mt-3 leading-relaxed text-muted-foreground">{children}</div>
  </div>
);

export const CityGuide = ({ guide, lang, cityName }: { guide: Guide; lang: CityLang; cityName: string }) => {
  const t = GUIDE_UI[lang];
  return (
    <section className="mx-auto max-w-6xl px-5 pb-6 sm:px-8" aria-labelledby="city-guide-title">
      <h2 id="city-guide-title" className="font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground [text-wrap:balance] sm:text-4xl">
        {t.title(cityName)}
      </h2>
      <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">{guide.intro[lang]}</p>

      <div className="mt-8 gap-4 md:columns-2">
        <Card icon={GraduationCap} title={t.unis}>
          <ul className="space-y-3">
            {guide.universities.map((u) => (
              <li key={u.name}>
                <span className="font-semibold text-foreground">{guideName(u, lang)}</span>
                {u.url && (
                  <a
                    href={u.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-1.5 inline-flex items-center gap-0.5 text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
                  >
                    {t.more}
                    <span className="sr-only">: {guideName(u, lang)} {t.newTab}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                <br />
                {u[lang]}
              </li>
            ))}
          </ul>
        </Card>

        <Card icon={MapPin} title={t.areas}>
          <ul className="space-y-3">
            {guide.neighbourhoods.map((n) => (
              <li key={n.name}>
                <span className="font-semibold text-foreground">{guideName(n, lang)}.</span> {n[lang]}
              </li>
            ))}
          </ul>
        </Card>

        <Card icon={Home} title={t.housing}>
          <p>{guide.housing[lang]}</p>
        </Card>

        <Card icon={Bus} title={t.transport}>
          <p>{guide.transport[lang]}</p>
        </Card>

        <Card icon={ClipboardList} title={t.paperwork}>
          <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-foreground">
            {guide.paperwork.map((p, i) => (
              <li key={i}>{p[lang]}</li>
            ))}
          </ol>
        </Card>

        {guide.budget && (
          <Card icon={Wallet} title={t.budget}>
            <p>{guide.budget[lang]}</p>
          </Card>
        )}
      </div>

      <details className="mt-2 text-sm text-muted-foreground">
        <summary className="cursor-pointer font-semibold text-foreground">
          {t.sources} <span className="font-normal text-muted-foreground">· {t.checked(checkedLabel(guide.checked, lang))}</span>
        </summary>
        <ul className="mt-3 space-y-1.5 pl-1">
          {guide.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
                {s.label}
                <span className="sr-only"> {t.newTab}</span>
              </a>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
};
