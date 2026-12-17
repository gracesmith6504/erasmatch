import { format } from "date-fns";

/** "Arriving 3 Feb" for upcoming dates, "Arrived 30 Aug" for past ones; adds the year when it isn't this year. */
export function arrivalLabel(dateStr: string, now = new Date()): string {
  const d = new Date(dateStr);
  const fmt = d.getFullYear() === now.getFullYear() ? "d MMM" : "d MMM yyyy";
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return `${d < today ? "Arrived" : "Arriving"} ${format(d, fmt)}`;
}
