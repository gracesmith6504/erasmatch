import { useMemo, useState } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import { CalendarCheck, CalendarX, Home, Users, AlertTriangle, Loader2 } from "lucide-react";
import { parseISO, addDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { DateField } from "@/components/ui/DateField";
import { cn } from "@/lib/utils";
import {
  BUDGET_MAX,
  BUDGET_MIN,
  BUDGET_STEP,
  HABIT_PAIRS,
  NOTE_MAX,
  euros,
  noteWarning,
  roomPriceHint,
  validateDraft,
  type FlatmateDraft,
  type Gender,
  type LiveWith,
} from "@/lib/flatmates";

interface FlatmateFormProps {
  city: string;
  initial: FlatmateDraft;
  isNew: boolean;
  saving: boolean;
  onSave: (draft: FlatmateDraft) => void;
  onCancel?: () => void;
}

/**
 * A row of options where one (or none) can be picked; picking the chosen one
 * again clears it. Radix ToggleGroup gives arrow-key navigation and one tab stop.
 */
function Choice<T extends string | boolean>({
  label,
  value,
  options,
  onChange,
  allowClear = true,
}: {
  label: string;
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (v: T | null) => void;
  allowClear?: boolean;
}) {
  const enc = (v: T) => String(v);
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      aria-label={label}
      value={value === null ? "" : enc(value)}
      onValueChange={(v) => {
        if (!v) {
          if (allowClear) onChange(null);
          return;
        }
        const hit = options.find((o) => enc(o.value) === v);
        if (hit) onChange(hit.value);
      }}
      className="flex flex-wrap gap-2"
    >
      {options.map((o) => (
        <ToggleGroupPrimitive.Item
          key={enc(o.value)}
          value={enc(o.value)}
          className={cn(
            "min-h-[40px] rounded-full border px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background",
            "data-[state=off]:border-border data-[state=off]:bg-background data-[state=off]:text-foreground data-[state=off]:hover:border-foreground/40 data-[state=off]:hover:bg-secondary/60"
          )}
        >
          {o.label}
        </ToggleGroupPrimitive.Item>
      ))}
    </ToggleGroupPrimitive.Root>
  );
}

function Section({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3 py-5 first:pt-0">
      <div>
        <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
        {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export const FlatmateForm = ({ city, initial, isNew, saving, onSave, onCancel }: FlatmateFormProps) => {
  const [d, setD] = useState<FlatmateDraft>(initial);
  const [touched, setTouched] = useState(false);
  const set = <K extends keyof FlatmateDraft>(k: K, v: FlatmateDraft[K]) => setD((prev) => ({ ...prev, [k]: v }));

  const errors = useMemo(() => validateDraft(d), [d]);
  const hasErrors = Object.keys(errors).length > 0;
  const warning = noteWarning(d.note);
  const hint = roomPriceHint(city);
  const moveInDate = d.move_in ? parseISO(d.move_in) : undefined;
  const genderChanged = !isNew && (d.gender !== initial.gender || d.live_with !== initial.live_with);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (hasErrors) {
      const first = document.querySelector("[data-flatmate-error]");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    onSave(d);
  };

  const err = (k: keyof FlatmateDraft) =>
    touched && errors[k] ? (
      <p data-flatmate-error className="text-sm font-medium text-destructive" role="alert">
        {errors[k]}
      </p>
    ) : null;

  return (
    <form onSubmit={submit} noValidate className="divide-y divide-border">
      <Section title="What are you looking for?">
        <div role="radiogroup" aria-label="What are you looking for?" className="grid gap-2 sm:grid-cols-2">
          {[
            { value: "together" as const, icon: Users, title: "Someone to find a flat with", body: "Team up and look for a place together, before you arrive or once you're there." },
            { value: "have_room" as const, icon: Home, title: "I have a free room", body: "You have a flat and need someone for the spare room." },
          ].map((o) => {
            const selected = d.mode === o.value;
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => set("mode", o.value)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  selected ? "border-foreground bg-secondary/60 ring-1 ring-foreground" : "border-border hover:border-foreground/40"
                )}
              >
                <o.icon className={cn("mt-0.5 h-5 w-5 shrink-0", selected ? "text-foreground" : "text-muted-foreground")} aria-hidden="true" />
                <span>
                  <span className="block font-semibold text-foreground">{o.title}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{o.body}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Dates" hint={isNew ? "We filled these in from your profile. Change them if your rental dates differ." : undefined}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-sm text-muted-foreground">Moving in</span>
            <DateField
              value={d.move_in}
              onChange={(v) => set("move_in", v)}
              label="Moving in"
              icon={CalendarCheck}
              placeholder="Pick a date"
              inputStyle="input"
              minDate={addDays(new Date(), -60)}
            />
            {err("move_in")}
          </div>
          <div className="space-y-1.5">
            <span className="text-sm text-muted-foreground">Leaving (optional)</span>
            <DateField
              value={d.move_out}
              onChange={(v) => set("move_out", v)}
              label="Leaving"
              icon={CalendarX}
              placeholder="Not sure yet"
              inputStyle="input"
              minDate={moveInDate ? addDays(moveInDate, 1) : undefined}
            />
            {err("move_out")}
          </div>
        </div>
      </Section>

      <Section
        title={d.mode === "have_room" ? "Rent for the room" : "Most you'd pay"}
        hint={hint ? `Per month. A room in ${city} usually costs ${euros(hint[0])} to ${euros(hint[1])}.` : "Per month, for one room."}
      >
        <div className="flex items-center gap-4">
          <SliderPrimitive.Root
            value={[d.budget]}
            min={BUDGET_MIN}
            max={BUDGET_MAX}
            step={BUDGET_STEP}
            onValueChange={([v]) => set("budget", v)}
            className="relative flex h-8 w-full touch-none select-none items-center"
          >
            <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-secondary">
              <SliderPrimitive.Range className="absolute h-full bg-foreground" />
            </SliderPrimitive.Track>
            <SliderPrimitive.Thumb
              aria-label={d.mode === "have_room" ? "Rent for the room" : "Most you'd pay"}
              aria-valuetext={`${euros(d.budget)} per month`}
              className="block h-6 w-6 rounded-full border-2 border-foreground bg-background shadow transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-110"
            />
          </SliderPrimitive.Root>
          <output className="w-24 shrink-0 text-right text-lg font-semibold tabular-nums text-foreground" aria-hidden="true">
            {euros(d.budget)}
          </output>
        </div>
      </Section>

      <Section title="How you live" hint="Optional. Skip any you don't mind about.">
        <div className="space-y-3">
          {HABIT_PAIRS.map((pair) => (
            <div key={pair.key} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
              <span className="w-24 shrink-0 text-sm text-muted-foreground">{pair.label}</span>
              <Choice
                label={pair.label}
                value={d[pair.key] as string | null}
                options={pair.options}
                onChange={(v) => set(pair.key, v as never)}
              />
            </div>
          ))}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
            <span className="w-24 shrink-0 text-sm text-muted-foreground">Smoking</span>
            <Choice
              label="Smoking"
              value={d.smoker}
              options={[
                { value: false, label: "Non-smoker" },
                { value: true, label: "Smoker" },
              ]}
              onChange={(v) => set("smoker", v)}
            />
          </div>
        </div>
      </Section>

      <Section
        title="Who you'd like to live with"
        hint="Not shown on your search or profile. It decides who sees you and who you see."
      >
        <Choice<LiveWith>
          label="Who you'd like to live with"
          value={d.live_with}
          allowClear={false}
          options={[
            { value: "anyone", label: "Anyone" },
            { value: "women", label: "Women only" },
            { value: "men", label: "Men only" },
          ]}
          onChange={(v) => set("live_with", v ?? "anyone")}
        />
        <div className="space-y-1.5 pt-1">
          <span className="text-sm text-muted-foreground">I am</span>
          <Choice<Gender>
            label="Your gender"
            value={d.gender}
            options={[
              { value: "woman", label: "A woman" },
              { value: "man", label: "A man" },
              { value: "non_binary", label: "Non-binary" },
            ]}
            onChange={(v) => set("gender", v)}
          />
          <p className="text-xs text-muted-foreground">
            {d.gender
              ? "Not shown either. Gender isn't checked, so meet people before agreeing to anything."
              : "Optional. If you skip it, people who only want to live with women or men won't see you."}
          </p>
          {(d.live_with !== "anyone" || d.gender) && (
            <p className="text-xs text-muted-foreground">
              Good to know: because these decide who sees you, someone who only looks for women or men can tell
              from whether you show up.
            </p>
          )}
          {genderChanged && (
            <p className="text-xs font-medium text-foreground">You can change these two once a day.</p>
          )}
        </div>
      </Section>

      <Section title="Anything else? (optional)" hint="Shown on your search. No addresses or phone numbers.">
        <Textarea
          value={d.note}
          onChange={(e) => set("note", e.target.value.slice(0, NOTE_MAX))}
          maxLength={NOTE_MAX}
          rows={3}
          placeholder={
            d.mode === "have_room"
              ? "e.g. 3-bed flat near Malasaña, two Spanish students, bills included"
              : "e.g. Studying engineering, love cooking, happy to share a 3-bed"
          }
          aria-label="Anything else"
          className="resize-none rounded-xl text-base"
        />
        <p className="text-right text-xs tabular-nums text-muted-foreground">
          {d.note.length}/{NOTE_MAX}
        </p>
        {warning && (
          <p className="flex items-start gap-1.5 text-sm font-medium text-amber-800 dark:text-amber-300" role="status">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {warning}
          </p>
        )}
        {err("note")}
      </Section>

      <div className="space-y-4 pt-5">
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox
            checked={d.adult_confirmed}
            onCheckedChange={(v) => set("adult_confirmed", v === true)}
            className="mt-0.5"
          />
          <span className="text-sm text-foreground">I'm 18 or older</span>
        </label>
        {err("adult_confirmed")}

        <p className="text-xs leading-relaxed text-muted-foreground">
          Students in {city} can see that you're looking. The ones with a search of their own see your dates,
          rent, habits and note. Pause or delete it any time. It's deleted 30 days after you leave.
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel} className="rounded-full">
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={saving} className="h-11 rounded-full px-6 font-semibold">
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {isNew ? "Start my flatmate search" : "Save changes"}
          </Button>
        </div>
      </div>
    </form>
  );
};
