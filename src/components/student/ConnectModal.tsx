import { fallbackColour } from "@/lib/avatarColour";
import { buildOpeners, type OpenerProfile } from "@/lib/openers";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send } from "lucide-react";
import { differenceInDays } from "date-fns";
import { useSendMessage } from "@/hooks/useSendMessage";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import InviteFriendModal from "@/components/share/InviteFriendModal";
import { useIsMobile } from "@/hooks/use-mobile";
import { transformAvatarUrl } from "@/lib/avatar";
import { cn } from "@/lib/utils";

const MAX_CHARS = 300;

interface ConnectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: string;
  studentName: string;
  studentAvatarUrl?: string | null;
  studentCity?: string | null;
  studentSemester?: string | null;
  studentLastActiveAt?: string | null;
  sharedCity?: string | null;
  sharedUniversity?: string | null;
  initialNote?: string;
  onSent?: () => void;
}

const ConnectModal: React.FC<ConnectModalProps> = ({
  open,
  onOpenChange,
  studentId,
  studentName,
  studentAvatarUrl,
  studentCity,
  studentSemester,
  studentLastActiveAt,
  sharedCity,
  sharedUniversity,
  initialNote,
  onSent,
}) => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [note, setNote] = useState(initialNote ?? "");

  useEffect(() => {
    if (open) setNote(initialNote ?? "");
  }, [open, studentId, initialNote]);
  const [sending, setSending] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const sendMessage = useSendMessage();
  const { currentUserId, currentUserProfile } = useAuth();

  // Their profile, to suggest openers from what you share (fetched when the box opens).
  const [them, setThem] = useState<OpenerProfile | null>(null);
  useEffect(() => {
    if (!open || !studentId) return;
    setThem(null);
    let alive = true;
    supabase
      .from("profiles")
      .select("name, city, university, home_university, arrival_date, semester, looking_for")
      .eq("id", studentId)
      .maybeSingle()
      .then(({ data }) => {
        if (alive) setThem((data as OpenerProfile | null) ?? { city: studentCity, semester: studentSemester });
      });
    return () => {
      alive = false;
    };
  }, [open, studentId, studentCity, studentSemester]);

  const openers = buildOpeners(currentUserProfile, them ?? { city: sharedCity || studentCity, university: sharedUniversity, semester: studentSemester });
  const placeholder = `Write your own, or tap one above`;

  const handleSend = async () => {
    if (!note.trim() || sending) return;
    setSending(true);
    try {
      await sendMessage(studentId, note.trim());
      window.posthog?.capture("say_hi_sent", { used_opener: openers.find((o) => o.text === note.trim())?.kind ?? null });
      onSent?.();
      toast({ title: "Message sent!", description: `Your note is on its way to ${studentName.split(" ")[0]}.` });
      setNote("");

      if (currentUserId && !localStorage.getItem("invitePromptSeen")) {
        const { count } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("sender_id", currentUserId);

        if (count === 1) {
          setShowInviteModal(true);
          setSending(false);
          return;
        }
      }

      onOpenChange(false);
    } catch {
      toast({ title: "Failed to send", description: "Something went wrong. Please try again.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && note.trim()) {
      e.preventDefault();
      handleSend();
    }
  };

  const refCode = currentUserProfile?.ref_code || "";
  const firstName = studentName.split(" ")[0] || studentName;
  const initials = studentName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const avatarSrc = transformAvatarUrl(studentAvatarUrl, 144);

  const subtitleParts = [studentCity, studentSemester].filter(Boolean) as string[];
  const subtitle = subtitleParts.join(" · ");

  const isActive = studentLastActiveAt
    ? differenceInDays(new Date(), new Date(studentLastActiveAt)) <= 21
    : false;

  const goToProfile = () => {
    onOpenChange(false);
    navigate(`/profile/${studentId}`);
  };

  const pct = Math.min(100, (note.length / MAX_CHARS) * 100);
  const barColor =
    note.length > MAX_CHARS - 20
      ? "bg-erasmatch-coral"
      : note.length > MAX_CHARS - 50
        ? "bg-erasmatch-orange"
        : "bg-primary";
  const counterColor =
    note.length > MAX_CHARS - 20
      ? "text-erasmatch-coral"
      : note.length > MAX_CHARS - 50
        ? "text-erasmatch-orange"
        : "text-muted-foreground";

  // Stop click/keypress from bubbling out of the modal (Radix portals to body
  // but React events still bubble through the React tree to parent handlers
  // like clickable cards on the /students page).
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <>
      <Dialog open={open && !showInviteModal} onOpenChange={onOpenChange}>
        <DialogContent
          onClick={stop}
          onMouseDown={stop}
          onPointerDown={stop}
          onKeyDown={stop}
          className="sm:max-w-[440px] w-[calc(100vw-2rem)] p-0 gap-0 overflow-hidden rounded-[28px] border-0"
        >
          <DialogTitle className="sr-only">Say hi to {firstName}</DialogTitle>
          {/* Header */}
          <div className="relative pt-7 pb-4 px-5 sm:px-6 text-center bg-gradient-to-b from-secondary/40 to-transparent">
            <div className="flex justify-center mb-3">
              <button
                type="button"
                onClick={goToProfile}
                aria-label={`View ${firstName}'s profile`}
                className="relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-transform hover:scale-[1.03] active:scale-100 cursor-pointer"
              >
                <Avatar className="h-24 w-24 ring-4 ring-[#E8EEFD] dark:ring-[#2F5AE3]/30">
                  {avatarSrc && <AvatarImage src={avatarSrc} alt={studentName} />}
                  <AvatarFallback className={`text-3xl font-bold ${fallbackColour(studentName)}`}>
                    {initials}
                  </AvatarFallback>
                </Avatar>
                {isActive && (
                  <span
                    aria-label="Recently active"
                    className="absolute bottom-1 right-1 h-4 w-4 rounded-full bg-green-500 border-2 border-background"
                  />
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={goToProfile}
              className="font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground leading-tight hover:underline underline-offset-4 decoration-2 decoration-[#2F5AE3]/40"
            >
              Say hi to {firstName}
            </button>
            {subtitle && (
              <p className="text-sm text-muted-foreground mt-1 px-2 break-words">{subtitle}</p>
            )}
            {sharedCity && (
              <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium max-w-full">
                <span>🎉</span>
                <span className="truncate">You're both heading to {sharedCity}</span>
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="px-5 sm:px-6 pb-4 pt-1">
            {!note.trim() && (
              <div className="mb-3">
                <p className="mb-2 text-sm font-semibold text-foreground">Not sure what to say? Tap one:</p>
                <div className="flex flex-col gap-2">
                  {openers.map((o) => (
                    <button
                      key={o.text}
                      type="button"
                      onClick={() => {
                        setNote(o.text);
                        window.posthog?.capture("opener_tapped", { kind: o.kind });
                      }}
                      className="rounded-2xl bg-[#E8EEFD] px-4 py-2.5 text-left text-sm font-medium text-[#1E3FB0] transition-colors hover:bg-[#D9E2FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5AE3] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]"
                    >
                      {o.text}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <label className="sr-only" htmlFor="connect-note">
              Your message
            </label>
            <Textarea
              id="connect-note"
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, MAX_CHARS))}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              maxLength={MAX_CHARS}
              rows={4}
              autoFocus={!isMobile}
              className="resize-none rounded-2xl bg-secondary/40 border-border/60 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/40 text-base leading-relaxed px-4 py-3 min-h-[110px] transition-colors"
            />

            {/* Counter + progress */}
            <div className="mt-2.5 flex items-center gap-3">
              <div className="flex-1 h-1 rounded-full bg-muted overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all duration-200", barColor)}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className={cn("text-xs font-medium tabular-nums", counterColor)}>
                {note.length}/{MAX_CHARS}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-3 border-t border-border/60 bg-secondary/20">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="h-11 rounded-full font-semibold text-foreground/75 hover:text-foreground"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSend}
              disabled={!note.trim() || sending}
              className="h-11 gap-2 rounded-full bg-[#2F5AE3] px-6 font-bold text-white hover:bg-[#2F5AE3]/90"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {sending ? "Sending…" : "Send"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {refCode && (
        <InviteFriendModal
          open={showInviteModal}
          onOpenChange={(v) => {
            setShowInviteModal(v);
            if (!v) onOpenChange(false);
          }}
          refCode={refCode}
        />
      )}
    </>
  );
};

export default ConnectModal;
