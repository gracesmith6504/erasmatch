import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Trash2,
  UserPlus,
  Home,
} from "lucide-react";
import { PageTitle } from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useDirectMessages } from "@/hooks/useDirectMessages";
import { useBlockedUsers } from "@/hooks/useBlockedUsers";
import ConnectModal from "@/components/student/ConnectModal";
import InviteFriendModal from "@/components/share/InviteFriendModal";
import { BlockUserDialog, type ReportReason } from "@/components/block/BlockUserDialog";
import { FlatmateForm } from "@/components/flatmates/FlatmateForm";
import { FlatmateMatchCard } from "@/components/flatmates/FlatmateMatchCard";
import { useOutboundLink } from "@/lib/analytics";
import { housingLinkFor } from "@/lib/housing";
import {
  defaultDraft,
  euros,
  draftFromListing,
  openingNote,
  shortDate,
  type FlatmateDraft,
  type FlatmateMatch,
} from "@/lib/flatmates";
import {
  flatmateErrorMessage,
  useDeleteFlatmateListing,
  useFlatmateCityCount,
  useFlatmateCityKey,
  useFlatmateMatches,
  useMoveFlatmateListing,
  useMyFlatmateListing,
  useSaveFlatmateListing,
  useSetFlatmateStatus,
} from "@/hooks/useFlatmates";

const track = (event: string, props?: Record<string, unknown>) => {
  try {
    window.posthog?.capture(event, props);
  } catch {
    // analytics is best-effort
  }
};

const RoomsLink = ({ city }: { city: string }) => {
  const url = housingLinkFor(city);
  const linkProps = useOutboundLink({
    partner: "housinganywhere",
    url: url ?? "https://housinganywhere.com",
    placement: "flatmates_page",
    city,
    category: "housing",
  });
  if (!url) return null;
  return (
    <a
      {...linkProps}
      className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-foreground/30"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-erasmatch-blue/10">
        <Home className="h-5 w-5 text-erasmatch-blue" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-foreground">Browse rooms in {city}</span>
        <span className="block text-sm text-muted-foreground">
          Rooms you can book online on HousingAnywhere. Your first month's rent is held until you move in.
        </span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </a>
  );
};

const ListSkeleton = () => (
  <div className="grid gap-4 rounded-[24px] bg-card p-4 ring-1 ring-border/60 md:grid-cols-2" aria-busy="true" aria-label="Loading matches">
    {[0, 1].map((i) => (
      <div key={i} className="space-y-3 rounded-2xl border border-border p-5">
        <div className="flex items-center gap-3">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-9 w-full rounded-full" />
      </div>
    ))}
  </div>
);

const Flatmates = () => {
  const navigate = useNavigate();
  const { currentUserId, currentUserProfile } = useAuth();
  const city = currentUserProfile?.city?.trim() || "";

  const mine = useMyFlatmateListing();
  const listing = mine.data ?? null;
  const hasListing = !!listing;
  const profileKey = useFlatmateCityKey(city);
  // Profile city now differs from the search's city (same alias rules as the database).
  const drifted = hasListing && profileKey.isSuccess && profileKey.data !== listing.city_key;
  const matchesQuery = useFlatmateMatches(hasListing && listing.status === "looking" && !drifted);
  const cityCount = useFlatmateCityCount(hasListing ? null : city);
  const save = useSaveFlatmateListing();
  const setStatus = useSetFlatmateStatus();
  const move = useMoveFlatmateListing();
  const remove = useDeleteFlatmateListing();
  const { data: messages = [] } = useDirectMessages(currentUserId);
  const { blockUser, reportUser } = useBlockedUsers();

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [connect, setConnect] = useState<FlatmateMatch | null>(null);
  const [moderate, setModerate] = useState<{ match: FlatmateMatch; mode: "block" | "report" } | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const topRef = useRef<HTMLDivElement>(null);

  const talkedTo = useMemo(() => {
    const s = new Set<string>();
    for (const m of messages) {
      if (m.sender_id === currentUserId) s.add(m.receiver_id);
      else s.add(m.sender_id);
    }
    return s;
  }, [messages, currentUserId]);

  const matches = (matchesQuery.data ?? []).filter((m) => !hidden.has(m.user_id));
  const close = matches.filter((m) => !m.is_near);
  const near = matches.filter((m) => m.is_near);
  const showForm = !hasListing || editing;

  useEffect(() => {
    if (hasListing && matchesQuery.isSuccess) {
      track("flatmate_matches_viewed", { close: close.length, near: near.length, status: listing.status });
    }
    // once per load of the list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasListing, matchesQuery.isSuccess]);

  const initialDraft: FlatmateDraft = useMemo(
    () => (listing ? draftFromListing(listing) : defaultDraft(currentUserProfile)),
    [listing, currentUserProfile]
  );

  const handleSave = (draft: FlatmateDraft) => {
    const isNew = !hasListing;
    save.mutate(
      { draft, isNew },
      {
        onSuccess: () => {
          setEditing(false);
          track("flatmate_listing_saved", {
            is_new: isNew,
            mode: draft.mode,
            has_note: !!draft.note.trim(),
            habits_answered: [draft.tidiness, draft.schedule, draft.vibe, draft.smoker].filter((v) => v !== null).length,
            restricted: draft.live_with !== "anyone",
          });
          toast({
            title: isNew ? "Your flatmate search is live" : "Saved",
            description: isNew ? `We'll let you know when someone new in ${city} is looking too.` : undefined,
          });
          topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        },
        onError: (err) => toast({ title: "Couldn't save", description: flatmateErrorMessage(err), variant: "destructive" }),
      }
    );
  };

  const changeStatus = (status: "looking" | "paused" | "found") => {
    setStatus.mutate(status, {
      onSuccess: () => {
        track("flatmate_status_changed", { status });
        toast({
          title:
            status === "found"
              ? "Congrats on finding a place!"
              : status === "paused"
                ? "Search paused"
                : "You're looking again",
          description:
            status === "looking" ? undefined : "Your search is hidden from other students until you turn it back on.",
        });
      },
      onError: (err) => toast({ title: "Couldn't update", description: flatmateErrorMessage(err), variant: "destructive" }),
    });
  };

  const handleMessage = (m: FlatmateMatch) => {
    track("flatmate_message_clicked", { score: m.score, near: m.is_near, existing: talkedTo.has(m.user_id) });
    if (talkedTo.has(m.user_id)) navigate(`/messages?user=${m.user_id}`);
    else setConnect(m);
  };

  if (!currentUserId) return null;

  // ---------- No city yet ----------
  if (!city) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <PageTitle title="Flatmates | ErasMatch" />
        <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">Find a flatmate</h1>
        <p className="mt-2 text-muted-foreground">
          Add the city you're going to on your profile first, so we can show you students looking for a flatmate there.
        </p>
        <Button asChild className="mt-6 rounded-full">
          <Link to="/profile">
            <MapPin className="mr-2 h-4 w-4" aria-hidden="true" /> Add my Erasmus city
          </Link>
        </Button>
      </div>
    );
  }

  const status = listing?.status;
  const listingCity = listing?.city_label || city;

  return (
    <div ref={topRef} className="scroll-mt-20 pb-28 md:pb-12">
      <PageTitle title={`Flatmates in ${listingCity} | ErasMatch`} />

      <header className="relative overflow-hidden bg-[#FF6B57] text-[#19202C]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#FFB199]/45" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-16 h-80 w-80 rounded-full bg-[#FFB199]/35" />
        <div className="relative mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#19202C] px-3.5 py-1.5 text-sm font-bold text-white">
            <BedDouble className="h-4 w-4 text-[#F6C945]" aria-hidden="true" /> Flatmate search
          </span>
          <h1 className="mt-5 font-display text-[2.4rem] font-extrabold leading-[1.03] tracking-[-0.035em] break-words [hyphens:auto] [text-wrap:balance] sm:text-6xl">
            {mine.isLoading ? "Flatmates" : hasListing && !editing ? `Flatmates in ${listingCity}` : `Find your flatmate in ${city}.`}
          </h1>
          {!hasListing && !mine.isLoading && (
            <>
              <p className="mt-4 max-w-2xl text-base font-medium sm:text-lg leading-relaxed text-[#19202C]/85">
                Add your dates, budget and habits. See other students looking in {city}, best matches first, and message
                them for free.
              </p>
              <ol className="mt-6 hidden flex-wrap gap-2 sm:flex">
                {["Fill in one short form", "See who fits", "Message and team up"].map((step, i) => (
                  <li key={step} className="inline-flex items-center gap-2 rounded-full bg-white/75 py-1.5 pl-1.5 pr-3.5 text-sm font-semibold">
                    <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-[#19202C] text-xs font-bold text-white">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </>
          )}
          {!hasListing && !mine.isLoading && cityCount.data !== undefined && cityCount.data > 0 && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#19202C] px-3.5 py-1.5 text-sm font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-[#F6C945]" aria-hidden="true" />
              {cityCount.data === 1
                ? `1 student in ${city} is already looking`
                : `${cityCount.data} students in ${city} are already looking`}
            </p>
          )}
        </div>
      </header>

      <div className="relative mx-auto -mt-16 w-full max-w-4xl px-4 sm:px-6">
      {mine.isLoading ? (
        <ListSkeleton />
      ) : mine.isError ? (
        <div className="rounded-[24px] bg-card p-6 text-center shadow-[0_30px_60px_-28px_rgba(25,32,44,0.35)] ring-1 ring-border/60">
          <p className="text-foreground">We couldn't load your flatmate search.</p>
          <Button variant="outline" className="mt-4 rounded-full" onClick={() => mine.refetch()}>
            Try again
          </Button>
        </div>
      ) : showForm ? (
        <div className="rounded-[28px] bg-card p-5 shadow-[0_30px_60px_-28px_rgba(25,32,44,0.35)] ring-1 ring-border/60 sm:p-8">
          {editing && <h2 className="mb-5 font-display text-xl font-bold text-foreground">Edit your search</h2>}
          <FlatmateForm
            // Remount once the profile loads so its dates fill in.
            key={listing?.updated_at ?? `new-${currentUserProfile?.arrival_date ?? ""}-${currentUserProfile?.departure_date ?? ""}`}
            city={city}
            initial={initialDraft}
            isNew={!hasListing}
            saving={save.isPending}
            onSave={handleSave}
            onCancel={editing ? () => setEditing(false) : undefined}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* My search */}
          <section
            aria-label="Your search"
            className="flex items-center justify-between gap-3 rounded-[24px] bg-card p-4 shadow-[0_30px_60px_-28px_rgba(25,32,44,0.35)] ring-1 ring-border/60 sm:p-6"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={
                  status === "looking"
                    ? "h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.15)]"
                    : status === "paused"
                      ? "h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400"
                      : "h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground"
                }
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-semibold text-foreground">
                  {status === "looking" ? "You're looking" : status === "paused" ? "Paused" : "Found a place"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {status === "looking" ? (listing.mode === "have_room" ? "Room to fill" : "Looking for a flatmate") : "Hidden"}
                  {" · "}from {shortDate(listing.move_in)} · {euros(listing.budget)}/month
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {status === "looking" ? (
                <Button size="sm" variant="outline" className="hidden rounded-full sm:inline-flex" onClick={() => changeStatus("found")} disabled={setStatus.isPending}>
                  <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" /> Found a place
                </Button>
              ) : (
                <Button size="sm" className="rounded-full" onClick={() => changeStatus("looking")} disabled={setStatus.isPending}>
                  <Play className="mr-1.5 h-4 w-4" aria-hidden="true" /> {status === "found" ? "Look again" : "Resume"}
                </Button>
              )}
              <Button size="sm" variant="ghost" className="hidden rounded-full sm:inline-flex" onClick={() => setEditing(true)}>
                <Pencil className="mr-1.5 h-4 w-4" aria-hidden="true" /> Edit
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full" aria-label="More options for your search">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem className="sm:hidden" onClick={() => setEditing(true)}>
                    <Pencil className="mr-2 h-4 w-4" /> Edit
                  </DropdownMenuItem>
                  {status === "looking" && (
                    <DropdownMenuItem className="sm:hidden" onClick={() => changeStatus("found")}>
                      <CheckCircle2 className="mr-2 h-4 w-4" /> Found a place
                    </DropdownMenuItem>
                  )}
                  {status === "looking" && (
                    <DropdownMenuItem onClick={() => changeStatus("paused")}>
                      <Pause className="mr-2 h-4 w-4" /> Pause
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => setConfirmDelete(true)} className="text-destructive focus:text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" /> Delete search
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </section>

          {drifted && (
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm">
                Your profile now says <strong>{city}</strong>, but your flatmate search is in <strong>{listing.city_label}</strong>,
                so it's hidden. Move it, or change your profile city back. You can move it once a day.
              </p>
              <Button
                size="sm"
                className="shrink-0 rounded-full"
                disabled={move.isPending}
                onClick={() =>
                  move.mutate(undefined, {
                    onSuccess: (label) => toast({ title: `Moved to ${label}` }),
                    onError: (err) => toast({ title: "Couldn't move it", description: flatmateErrorMessage(err), variant: "destructive" }),
                  })
                }
              >
                {move.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                Move my search to {city}
              </Button>
            </div>
          )}

          {drifted ? null : status === "found" ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-center sm:p-8">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold text-foreground">Nice one. Enjoy {listingCity}!</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                Your search is hidden. If it falls through, tap "Look again" and everything's still here.
              </p>
            </div>
          ) : (
            <>
              {status === "paused" ? (
                <div className="rounded-2xl border border-border bg-card p-6 text-center sm:p-8">
                  <Pause className="mx-auto h-8 w-8 text-amber-500" aria-hidden="true" />
                  <h2 className="mt-3 text-lg font-semibold text-foreground">Your search is paused</h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                    Nobody sees you while it's paused, and you won't see the list either. Resume whenever you're ready.
                  </p>
                </div>
              ) : (
              <>

              {matchesQuery.isLoading ? (
                <ListSkeleton />
              ) : matchesQuery.isError ? (
                <div className="rounded-[24px] bg-card p-6 text-center shadow-[0_30px_60px_-28px_rgba(25,32,44,0.35)] ring-1 ring-border/60">
                  <p className="text-foreground">We couldn't load the list.</p>
                  <Button variant="outline" className="mt-4 rounded-full" onClick={() => matchesQuery.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : (
                <>
                  <section aria-labelledby="close-heading">
                    <h2 id="close-heading" className="mb-4 mt-2 font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground">
                      {close.length > 0
                        ? `Moving in around the same time (${close.length})`
                        : "Moving in around the same time"}
                    </h2>
                    {close.length > 0 ? (
                      <div className="grid gap-4 md:grid-cols-2">
                        {close.map((m) => (
                          <FlatmateMatchCard
                            key={m.user_id}
                            match={m}
                            hasConversation={talkedTo.has(m.user_id)}
                            onMessage={handleMessage}
                            onReport={(x) => setModerate({ match: x, mode: "report" })}
                            onBlock={(x) => setModerate({ match: x, mode: "block" })}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-[24px] bg-[#FFE7E0] p-6 text-center dark:bg-[#FF6B57]/10 sm:p-10">
                        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FF6B57]">
                          <BedDouble className="h-7 w-7 text-[#19202C]" aria-hidden="true" />
                        </span>
                        <p className="mt-4 font-display text-xl font-bold text-foreground">
                          {near.length > 0
                            ? `No one moving in close to ${shortDate(listing.move_in)} yet`
                            : `No one else in ${listingCity} matches your search yet`}
                        </p>
                        <p className="mx-auto mt-2 max-w-md text-sm text-foreground/75">
                          When someone with similar dates starts looking, you'll get a notification here on ErasMatch.
                          Know someone going to {listingCity}? Invite them.
                        </p>
                        <Button className="mt-5 h-11 rounded-full bg-[#19202C] px-6 font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#FF6B57] dark:text-[#19202C] dark:hover:bg-[#FF6B57]/90" onClick={() => setInviteOpen(true)}>
                          <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" /> Invite a friend
                        </Button>
                      </div>
                    )}
                  </section>

                  {near.length > 0 && (
                    <section aria-labelledby="near-heading">
                      <h2 id="near-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground">
                        Also looking in {listingCity} ({near.length})
                      </h2>
                      <p className="mb-3 text-sm text-muted-foreground">Different move-in dates, but worth a look.</p>
                      <div className="grid gap-4 md:grid-cols-2">
                        {near.map((m) => (
                          <FlatmateMatchCard
                            key={m.user_id}
                            match={m}
                            hasConversation={talkedTo.has(m.user_id)}
                            onMessage={handleMessage}
                            onReport={(x) => setModerate({ match: x, mode: "report" })}
                            onBlock={(x) => setModerate({ match: x, mode: "block" })}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}
              </>
              )}
            </>
          )}

          {status !== "found" && <RoomsLink city={city} />}
        </div>
      )}

      </div>

      {connect && (
        <ConnectModal
          open={!!connect}
          onOpenChange={(o) => !o && setConnect(null)}
          studentId={connect.user_id}
          studentName={connect.first_name || "Student"}
          studentAvatarUrl={connect.avatar_url}
          studentCity={connect.city_label}
          studentLastActiveAt={connect.last_active_at}
          sharedCity={connect.city_label}
          initialNote={openingNote(connect, listing?.mode ?? "together")}
          onSent={() => track("flatmate_message_sent", { score: connect.score, near: connect.is_near })}
        />
      )}

      {moderate && (
        <BlockUserDialog
          isOpen={!!moderate}
          onOpenChange={(o) => !o && setModerate(null)}
          mode={moderate.mode}
          userName={moderate.match.first_name || "this student"}
          onBlock={() => {
            blockUser(moderate.match.user_id);
            setHidden((s) => new Set(s).add(moderate.match.user_id));
          }}
          onReport={(reason: ReportReason, details: string) => {
            reportUser(moderate.match.user_id, reason, details);
            setHidden((s) => new Set(s).add(moderate.match.user_id));
          }}
        />
      )}

      <InviteFriendModal open={inviteOpen} onOpenChange={setInviteOpen} refCode={currentUserProfile?.ref_code || ""} />

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your flatmate search?</AlertDialogTitle>
            <AlertDialogDescription>
              Your dates, rent, habits and note are deleted and nobody will see your search. Your profile and messages
              stay. If you just want a break, pause it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() =>
                remove.mutate(undefined, {
                  onSuccess: () => {
                    track("flatmate_listing_deleted");
                    toast({ title: "Flatmate search deleted" });
                  },
                  onError: (err) => toast({ title: "Couldn't delete", description: flatmateErrorMessage(err), variant: "destructive" }),
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Flatmates;
