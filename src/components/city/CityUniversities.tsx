import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const SHOWN = 6;

/** Name without accents, case or company suffixes, to spot the same place listed twice. */
const nameKey = (n: string) =>
  n
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(s ?l ?u?|s ?a|sccl|sl|sa)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Main universities first, then business schools and other unis, then colleges and schools. */
const rank = (n: string) => {
  const uni = /universi/i.test(n);
  const sub = /^(fundaci|escola|institut|centro|colegio|ies |ins )|school|faculty|facultad/i.test(n);
  if (uni && !sub) return 0;
  if (uni || /business school|polytechnic|polit[eè]cnic|institute of technology|esade|iese|eada/i.test(n)) return 1;
  return 2;
};

export function cityUniversityOrder(names: string[]): string[] {
  const seen = new Set<string>();
  const unique = names.filter((n) => {
    const k = nameKey(n);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return unique.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

type Props = {
  title: string;
  sub: string;
  allLabel: (n: number) => string;
  fewerLabel: string;
  names: string[];
  hrefFor: (name: string) => string;
};

export const CityUniversities = ({ title, sub, allLabel, fewerLabel, names, hrefFor }: Props) => {
  const [showAll, setShowAll] = useState(false);
  const ordered = cityUniversityOrder(names);
  const visible = showAll ? ordered : ordered.slice(0, SHOWN);

  return (
    <section className="border-t border-border/60">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 md:py-14">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground sm:text-3xl">{title}</h2>
        <p className="mt-2 text-muted-foreground">{sub}</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((name) => (
            <li key={name}>
              <Link
                to={hrefFor(name)}
                className="group flex h-full items-center justify-between gap-3 rounded-2xl border-2 border-border/70 bg-card px-5 py-4 transition-colors hover:border-foreground/30"
              >
                <span className="font-semibold text-foreground">{name}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        {ordered.length > SHOWN && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
            className="mt-5 inline-flex h-11 items-center rounded-full border-2 border-border px-5 text-sm font-bold text-foreground hover:border-foreground/40"
          >
            {showAll ? fewerLabel : allLabel(ordered.length)}
          </button>
        )}
      </div>
    </section>
  );
};
