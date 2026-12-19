import { Link } from "react-router-dom";
import { ArrowRight, BedDouble, CalendarDays, Euro } from "lucide-react";
import { Button } from "@/components/ui/button";
import { budgetLine, extraHabitLabels, mismatchLabel, openingNote, reasonLabels, shortDate, stayLength } from "@/lib/flatmates";
import { useFlatmateFlags, useFlatmateListingFor, useMyFlatmateListing } from "@/hooks/useFlatmates";

/**
 * "Looking for a flatmate" box on someone's profile. Full details only if the
 * viewer has their own search in the same city (same rules as the list);
 * otherwise just the fact that they're looking, with a way in.
 */
export const FlatmateProfilePanel = ({
  userId,
  name,
  onMessage,
}: {
  userId: string;
  name: string;
  onMessage: (note: string) => void;
}) => {
  const flags = useFlatmateFlags([userId]);
  const flagged = flags.data?.has(userId) ?? false;
  const details = useFlatmateListingFor(userId, flagged);
  const first = name.split(" ")[0] || name;
  const m = details.data;
  const mine = useMyFlatmateListing();

  if (!flagged) return null;

  if (!m) {
    // Only invite them to start a search if they really don't have one.
    if (details.isLoading || details.isError || mine.isLoading || mine.data) return null;
    return (
      <section className="mt-4 flex flex-col gap-3 rounded-xl border border-border bg-secondary/40 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <BedDouble className="mt-0.5 h-5 w-5 shrink-0 text-erasmatch-blue" aria-hidden="true" />
          <p className="text-sm text-foreground">
            <span className="font-semibold">{first} is looking for a flatmate.</span>{" "}
            <span className="text-muted-foreground">Start your own search to see their dates and budget.</span>
          </p>
        </div>
        <Button asChild size="sm" variant="outline" className="shrink-0 rounded-full">
          <Link to="/flatmates">
            Find a flatmate <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </section>
    );
  }

  const stay = stayLength(m.move_in, m.move_out);
  const reasons = reasonLabels(m);
  const mismatch = mismatchLabel(m);
  const habits = extraHabitLabels(m);

  return (
    <section aria-label="Flatmate search" className="mt-4 rounded-xl border border-border bg-secondary/40 p-4">
      <div className="flex items-center gap-2">
        <BedDouble className="h-5 w-5 text-erasmatch-blue" aria-hidden="true" />
        <h2 className="font-semibold text-foreground">
          {m.mode === "have_room" ? `Has a room in ${m.city_label}` : `Looking for a flatmate in ${m.city_label}`}
        </h2>
      </div>
      <dl className="mt-3 grid gap-1.5 text-sm">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Dates</dt>
          <dd>
            From {shortDate(m.move_in)}
            {stay && <span className="text-muted-foreground"> · {stay}</span>}
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <Euro className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Rent</dt>
          <dd>{budgetLine(m.mode, m.budget)}</dd>
        </div>
      </dl>
      {(reasons.length > 0 || mismatch) && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="How you compare">
          {reasons.map((r) => (
            <li key={r} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              ✓ {r}
            </li>
          ))}
          {mismatch && (
            <li className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground/80">{mismatch}</li>
          )}
        </ul>
      )}
      {habits.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{habits.join(" · ")}</p>}
      {m.note && (
        <blockquote className="mt-3 border-l-2 border-border pl-3 text-sm italic text-foreground/90 [overflow-wrap:anywhere]">
          {m.note}
        </blockquote>
      )}
      <Button size="sm" variant="outline" className="mt-4 rounded-full bg-background" onClick={() => onMessage(openingNote(m, mine.data?.mode ?? "together"))}>
        {m.mode === "have_room" ? "Ask about the room" : "Message about sharing a flat"}
      </Button>
    </section>
  );
};
