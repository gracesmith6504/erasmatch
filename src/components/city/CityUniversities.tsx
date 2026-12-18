import { useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const SHOWN = 6;

const plain = (n: string) =>
  n
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

/**
 * Main universities first, then business schools, polytechnics and other unis,
 * then colleges and schools. Names come in many languages.
 */
const rank = (n: string) => {
  const p = plain(n);
  const uniWord =
    /univer[sz]|uniwersytet|egyetem|sveucilist|yliopisto|universitesi|πανεπιστημ/.test(p) &&
    !/universitari|universitaire/.test(p);
  const school = /^(fundaci|escola|escuela|institut |instituto |centro|colegio|ies |ins )|school|faculty|facultad/.test(p);
  if (uniWord && !school) return 0;
  if (
    uniWord ||
    /universitari|business school|polytechn|politecn|politecnic|πολυτεχν|hochschule|^tu |^eth |ecole|institute of technology|instituto superior|esade|iese|eada/.test(p)
  )
    return 1;
  return 2;
};

/** Each name stays as stored, so its link matches the students saved under it exactly. */
export function cityUniversityOrder(names: string[]): string[] {
  return Array.from(new Set(names)).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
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
  const ordered = useMemo(() => cityUniversityOrder(names), [names]);
  const listId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const visible = showAll ? ordered : ordered.slice(0, SHOWN);

  return (
    <section className="border-t border-border/60">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 md:py-14">
        <h2 ref={headingRef} className="scroll-mt-20 font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground sm:text-3xl">{title}</h2>
        <p className="mt-2 text-muted-foreground">{sub}</p>
        <ul id={listId} className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
            onClick={() => {
              if (showAll) headingRef.current?.scrollIntoView({ block: "start" });
              setShowAll((v) => !v);
            }}
            aria-expanded={showAll}
            aria-controls={listId}
            className="mt-5 inline-flex h-11 items-center rounded-full border-2 border-border px-5 text-sm font-bold text-foreground hover:border-foreground/40"
          >
            {showAll ? fewerLabel : allLabel(ordered.length)}
          </button>
        )}
      </div>
    </section>
  );
};
