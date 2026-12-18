import { useNavigate } from "react-router-dom";
import { CalendarDays, Euro, GraduationCap, MessageCircle, MoreHorizontal, Flag, Ban, Home } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import GradientAvatar from "@/components/ui/GradientAvatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { cn } from "@/lib/utils";
import {
  budgetLine,
  extraHabitLabels,
  mismatchLabel,
  reasonLabels,
  activeLabel,
  shortDate,
  stayLength,
  type FlatmateMatch,
} from "@/lib/flatmates";
import { recordProfileView } from "@/hooks/useProfileViewers";

interface FlatmateMatchCardProps {
  match: FlatmateMatch;
  onMessage: (m: FlatmateMatch) => void;
  onReport: (m: FlatmateMatch) => void;
  onBlock: (m: FlatmateMatch) => void;
  hasConversation?: boolean;
}

export const FlatmateMatchCard = ({ match: m, onMessage, onReport, onBlock, hasConversation }: FlatmateMatchCardProps) => {
  const navigate = useNavigate();
  const reasons = reasonLabels(m);
  const mismatch = mismatchLabel(m);
  const habits = extraHabitLabels(m);
  const stay = stayLength(m.move_in, m.move_out);
  const name = m.first_name || "Student";
  const uni = m.home_university || m.university;
  const active = activeLabel(m.last_active_at);

  const openProfile = async () => {
    await recordProfileView(m.user_id);
    navigate(`/profile/${m.user_id}`, { state: { fromProfile: true } });
  };

  return (
    <article
      aria-label={`${name}, looking for a flatmate`}
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[24px] bg-card p-4 pt-5 shadow-[0_18px_40px_-24px_rgba(25,32,44,0.35)] ring-1 ring-border/60 transition-shadow hover:shadow-[0_24px_50px_-24px_rgba(25,32,44,0.45)] sm:p-5 sm:pt-6"
    >
      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 ${m.mode === "have_room" ? "bg-[#FF6B57]" : "bg-[#FFB199]"}`} />
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={openProfile}
          className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={`View ${name}'s profile`}
        >
          <Avatar className="h-14 w-14">
            <AvatarImage src={transformAvatarUrl(m.avatar_url, 112)} alt="" className="object-cover" loading="lazy" decoding="async" />
            <AvatarFallback className="bg-transparent p-0">
              <GradientAvatar id={m.user_id} name={name} size={56} className="shadow-none ring-0" />
            </AvatarFallback>
          </Avatar>
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <button
                type="button"
                onClick={openProfile}
                className="truncate text-left text-base font-semibold text-foreground underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
              >
                {name}
              </button>
              {uni && (
                <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{uni}</span>
                </p>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="-mr-2 -mt-1 h-8 w-8 shrink-0 rounded-full text-muted-foreground" aria-label={`More options for ${name}`}>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onReport(m)} className="text-destructive focus:text-destructive">
                  <Flag className="mr-2 h-4 w-4" /> Report
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onBlock(m)}>
                  <Ban className="mr-2 h-4 w-4" /> Block
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {m.mode === "have_room" && (
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#FFE7E0] px-2 py-0.5 text-xs font-bold text-[#A3301F] dark:bg-[#FF6B57]/15 dark:text-[#FFB199]">
              <Home className="h-3 w-3" aria-hidden="true" /> Has a room
            </span>
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-1.5 text-sm">
        <div className="flex items-center gap-2 text-foreground">
          <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Dates</dt>
          <dd>
            From {shortDate(m.move_in)}
            {stay ? <span className="text-muted-foreground"> · {stay}</span> : null}
          </dd>
        </div>
        <div className="flex items-center gap-2 text-foreground">
          <Euro className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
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
            <li className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground/80">
              {mismatch}
            </li>
          )}
        </ul>
      )}

      {habits.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          <span className="sr-only">Also: </span>
          {habits.join(" · ")}
        </p>
      )}

      {m.note && (
        <blockquote className="mt-3 border-l-2 border-border pl-3 text-sm italic leading-relaxed text-foreground/90 [overflow-wrap:anywhere]">
          {m.note}
        </blockquote>
      )}

      {active && <p className="mt-3 text-xs text-muted-foreground">{active}</p>}

      <div className="mt-4 flex gap-2 pt-1">
        <Button onClick={() => onMessage(m)} className={cn("h-11 flex-1 rounded-full bg-[#FF6B57] font-bold text-[#19202C] hover:bg-[#FF6B57]/90")}>
          <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
          {hasConversation ? "Open chat" : `Message ${name}`}
        </Button>
        <Button variant="outline" onClick={openProfile} className="h-11 rounded-full">
          Profile
        </Button>
      </div>
    </article>
  );
};
