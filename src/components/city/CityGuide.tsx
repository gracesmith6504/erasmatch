import { Bus, ClipboardList, ExternalLink, GraduationCap, Home, MapPin, Wallet } from "lucide-react";
import type { CityGuide as Guide } from "@/data/cityGuides";
import type { CityLang } from "@/lib/cityCopy";

export const GUIDE_UI = {
  en: {
    title: (city: string) => `Moving to ${city}: the practical bits`,
    unis: "The main universities",
    areas: "Where exchange students live",
    housing: "Finding a room",
    transport: "Getting around",
    paperwork: "Your first weeks: paperwork",
    budget: "Monthly budget",
    sources: "Sources",
    checked: (d: string) => `Facts checked ${d}. Prices and rules change, so confirm with your host university.`,
    exchangePage: "exchange page",
  },
  es: {
    title: (city: string) => `Mudarte a ${city}: lo práctico`,
    unis: "Las universidades principales",
    areas: "Dónde viven los estudiantes de intercambio",
    housing: "Encontrar habitación",
    transport: "Moverte por la ciudad",
    paperwork: "Tus primeras semanas: papeleo",
    budget: "Presupuesto al mes",
    sources: "Fuentes",
    checked: (d: string) => `Datos revisados en ${d}. Los precios y las normas cambian, así que confírmalo con tu universidad de destino.`,
    exchangePage: "página de intercambio",
  },
};

/** "2026-12" → "December 2026" / "diciembre de 2026". */
export function checkedLabel(checked: string, lang: CityLang): string {
  const [y, m] = checked.split("-").map(Number);
  const month = new Date(Date.UTC(y, (m || 1) - 1, 1)).toLocaleString(lang === "es" ? "es-ES" : "en-GB", { month: "long", timeZone: "UTC" });
  return lang === "es" ? `${month} de ${y}` : `${month} ${y}`;
}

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
                <span className="font-semibold text-foreground">{u.name}</span>
                {u.url && (
                  <a
                    href={u.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-1.5 inline-flex items-center gap-0.5 text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
                  >
                    {t.exchangePage}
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
                <span className="font-semibold text-foreground">{n.name}.</span> {n[lang]}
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
              </a>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
};
