import { useEffect, useId, useRef, useState } from "react";
import {
  addMonths,
  endOfMonth,
  format,
  getDay,
  isSameDay,
  isSameMonth,
  isValid,
  parse,
  startOfDay,
  startOfMonth,
} from "date-fns";
import { ChevronDown, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type DateFieldProps = {
  value: string | null;
  onChange: (iso: string | null) => void;
  label: string;
  icon: LucideIcon;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  inputStyle?: "card" | "input";
};

const toDate = (iso: string | null): Date | undefined => {
  if (!iso) return undefined;
  const d = parse(iso, "yyyy-MM-dd", new Date());
  return isValid(d) ? d : undefined;
};

const toIso = (d: Date): string => format(d, "yyyy-MM-dd");

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/**
 * Date field with a calendar that opens inline, right under the field.
 * Inline (not a pop-up) so it can never open off-screen or above the page on
 * phones, and the page scrolls normally around it. Month arrows on both sides.
 */
export const DateField = ({
  value,
  onChange,
  label,
  icon: Icon,
  placeholder = "Pick a date",
  minDate,
  maxDate,
  disabled,
  inputStyle = "card",
}: DateFieldProps) => {
  const [open, setOpen] = useState(false);
  const selected = toDate(value);
  const panelId = useId();
  const now = new Date();
  const min = minDate ? startOfDay(minDate) : undefined;
  const max = maxDate ? startOfDay(maxDate) : undefined;

  const initialMonth = startOfMonth(
    selected ?? (min && min > now ? min : new Date(now.getFullYear(), now.getMonth() + 1, 1)),
  );
  const [month, setMonth] = useState(initialMonth);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // If the date changes from outside while closed, open on that month next time.
  const initialKey = initialMonth.getTime();
  useEffect(() => {
    if (!open) setMonth(new Date(initialKey));
  }, [initialKey, open]);
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const toggle = () => {
    if (!open) setMonth(initialMonth);
    setOpen((o) => !o);
  };

  const canPrev = !min || startOfMonth(min) < month;
  const canNext = !max || startOfMonth(max) > month;

  // Monday-first grid with blanks before the 1st.
  const first = startOfMonth(month);
  const lead = (getDay(first) + 6) % 7;
  const daysInMonth = endOfMonth(month).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];

  const isDisabled = (d: Date) => (min ? d < min : false) || (max ? d > max : false);
  const shown = selected ? format(selected, "d MMM yyyy") : placeholder;

  const trigger =
    inputStyle === "input" ? (
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${label}: ${shown}`}
        className={cn(
          "relative flex h-11 w-full items-center rounded-xl border-2 border-border bg-background pl-10 pr-9 text-left text-sm font-medium transition-colors",
          "hover:border-[#2F5AE3]/50 focus:outline-none focus-visible:border-[#2F5AE3]",
          open && "border-[#2F5AE3]",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <Icon className="absolute left-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span className={cn("truncate", selected ? "text-foreground" : "text-muted-foreground")}>{shown}</span>
        <ChevronDown
          className={cn("absolute right-3 h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
    ) : (
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-card px-3 py-3 text-left transition-colors",
          "hover:border-[#2F5AE3]/50 focus:outline-none focus-visible:border-[#2F5AE3]",
          open && "border-[#2F5AE3]",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFD] dark:bg-[#2F5AE3]/20">
          <Icon className="h-[18px] w-[18px] text-[#2F5AE3] dark:text-[#8AA6FF]" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold leading-tight text-muted-foreground">{label}</span>
          <span
            className={cn(
              "mt-0.5 block truncate text-base leading-snug",
              selected ? "font-bold text-foreground" : "font-medium text-muted-foreground",
            )}
          >
            {shown}
          </span>
        </span>
        <ChevronDown
          className={cn("h-5 w-5 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
    );

  return (
    <div>
      {trigger}
      {open && !disabled && (
        <div
          id={panelId}
          role="group"
          aria-label={`${label} calendar`}
          className="mt-2 rounded-2xl border-2 border-border bg-card p-2 sm:p-4"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close();
            }
          }}
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMonth((m) => addMonths(m, -1))}
              disabled={!canPrev}
              aria-label="Previous month"
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="font-display text-base font-extrabold" aria-live="polite">
              {format(month, "MMMM yyyy")}
            </p>
            <button
              type="button"
              onClick={() => setMonth((m) => addMonths(m, 1))}
              disabled={!canNext}
              aria-label="Next month"
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-7 text-center text-xs font-semibold text-muted-foreground" aria-hidden="true">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {cells.map((d, i) =>
              d ? (
                <button
                  key={i}
                  type="button"
                  disabled={isDisabled(d)}
                  onClick={() => {
                    onChange(toIso(d));
                    close();
                  }}
                  aria-label={format(d, "EEEE d MMMM yyyy")}
                  aria-pressed={selected ? isSameDay(d, selected) : false}
                  aria-current={isSameDay(d, now) ? "date" : undefined}
                  className={cn(
                    "mx-auto flex aspect-square w-full max-w-[2.5rem] items-center justify-center rounded-full text-sm font-semibold transition-colors",
                    "hover:bg-[#E8EEFD] dark:hover:bg-[#2F5AE3]/20 disabled:text-muted-foreground/40 disabled:hover:bg-transparent",
                    selected && isSameDay(d, selected) && "bg-[#2F5AE3] text-white hover:bg-[#2F5AE3] dark:hover:bg-[#2F5AE3]",
                    isSameDay(d, now) && !(selected && isSameDay(d, selected)) && "ring-2 ring-inset ring-border",
                  )}
                >
                  {d.getDate()}
                </button>
              ) : (
                <span key={i} aria-hidden="true" />
              ),
            )}
          </div>
          {selected && !isSameMonth(month, selected) && (
            <button
              type="button"
              onClick={() => setMonth(startOfMonth(selected))}
              className="mt-2 text-sm font-semibold text-[#1E3FB0] underline underline-offset-2 dark:text-[#8AA6FF]"
            >
              Back to {format(selected, "MMMM")}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
