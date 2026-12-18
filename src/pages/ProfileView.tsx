
import { PageTitle } from "@/components/PageTitle";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { MessageSquare, ArrowLeft, MoreVertical, Ban, Flag } from "lucide-react";
import { ProfileHeader } from "@/components/profile/view/ProfileHeader";
import { ProfileDetails } from "@/components/profile/view/ProfileDetails";
import { NotFoundView } from "@/components/profile/view/NotFoundView";
import { useProfileView } from "@/hooks/useProfileView";
import { recordProfileView } from "@/hooks/useProfileViewers";
import { useBlockedUsers } from "@/hooks/useBlockedUsers";
import { BlockUserDialog, type ReportReason } from "@/components/block/BlockUserDialog";
import { useProfiles } from "@/hooks/useProfiles";
import { useSendMessage } from "@/hooks/useSendMessage";
import { useDirectMessages } from "@/hooks/useDirectMessages";
import ConnectModal from "@/components/student/ConnectModal";
import { FlatmateProfilePanel } from "@/components/flatmates/FlatmateProfilePanel";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { isPastSemester } from "@/lib/semesterParsing";


type ProfileViewProps = {
  currentUserId: string | null;
};

const ProfileView = ({ currentUserId }: ProfileViewProps) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: profiles = [] } = useProfiles();
  const sendMessage = useSendMessage();
  const profile = profiles.find((p) => p.id === id);
  const { blockUser, reportUser, isBlocked } = useBlockedUsers();
  const [isBlockedByOther, setIsBlockedByOther] = useState(false);
  const [dialogMode, setDialogMode] = useState<"block" | "report" | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [flatmateNote, setFlatmateNote] = useState<string | undefined>(undefined);

  const { data: messages = [] } = useDirectMessages(currentUserId);

  // Check if a conversation already exists with this user
  const hasExistingConversation = useMemo(() => {
    if (!id || !currentUserId) return false;
    return messages.some(
      (m) =>
        (m.sender_id === currentUserId && m.receiver_id === id) ||
        (m.sender_id === id && m.receiver_id === currentUserId)
    );
  }, [messages, id, currentUserId]);

  const {
    universityCity,
    isLoadingCity,
    isMessageDialogOpen,
    setIsMessageDialogOpen,
    messageContent,
    setMessageContent,
    isSending,
    handleSendMessage,
    isOwnProfile
  } = useProfileView(profile, currentUserId, sendMessage);

  // Check if the other user has blocked us (bidirectional)
  useEffect(() => {
    if (currentUserId && id && currentUserId !== id) {
      supabase.rpc("is_blocked", { other_user: id })
        .then(({ data }) => setIsBlockedByOther(!!data));
    }
  }, [currentUserId, id]);

  // Record profile view
  useEffect(() => {
    if (currentUserId && profile?.id && currentUserId !== profile.id) {
      recordProfileView(profile.id);
      window.posthog?.capture("profile_viewed");
    }
  }, [currentUserId, profile?.id]);

  const handleBackToStudents = () => {
    // Go back to where they came from (keeps their place in the list); fall back to /students.
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/students', { state: { fromProfile: true }});
  };

  const handleBlock = () => {
    if (id) blockUser(id);
  };

  const handleReport = (reason: ReportReason, details: string) => {
    if (id) reportUser(id, reason, details);
  };

  const handleMessageOrConnect = () => {
    if (hasExistingConversation) {
      navigate(`/messages?user=${id}`);
    } else {
      setConnectOpen(true);
    }
  };

  // Shared context for connect modal placeholder
  const currentProfile = profiles.find((p) => p.id === currentUserId);
  const sharedCity =
    currentProfile?.city && profile?.city && currentProfile.city === profile.city
      ? profile.city
      : null;
  const sharedUniversity =
    currentProfile?.university && profile?.university && currentProfile.university === profile.university
      ? profile.university
      : null;

  if (!profile) {
    return <NotFoundView />;
  }

  // If either user has blocked the other, show unavailable
  if (isBlockedByOther || (id && isBlocked(id))) {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
        <div className="mb-4">
          <Button variant="ghost" size="sm" onClick={handleBackToStudents} className="-ml-2 h-10 rounded-full px-3 font-semibold text-foreground/80 hover:text-foreground">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Button>
        </div>
        <div className="rounded-[28px] bg-card p-12 text-center ring-1 ring-border/70">
          <Ban className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="mb-2 font-display text-2xl font-extrabold text-foreground">Profile not available</h1>
          <p className="text-muted-foreground">This profile is no longer accessible.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <PageTitle title={`${profile?.name ?? "Profile"} | ErasMatch`} />
      <div className="mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBackToStudents}
          className="-ml-2 h-10 rounded-full px-3 font-semibold text-foreground/80 hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Button>
      </div>
      
      <div className="rounded-[28px] bg-card shadow-[0_30px_60px_-34px_rgba(25,32,44,0.45)] ring-1 ring-border/70">
        <ProfileHeader
          profile={profile}
          isOwnProfile={isOwnProfile}
          city={isLoadingCity ? profile.city : universityCity || profile.city}
        />

        <div className="px-5 pb-6 sm:px-7">
          {!isOwnProfile && currentUserId && (
            <div className="mt-4 flex items-center gap-2">
              <Button
                onClick={handleMessageOrConnect}
                size="sm"
                className="h-12 flex-1 rounded-full bg-[#2F5AE3] text-base font-bold text-white hover:bg-[#2F5AE3]/90 sm:flex-none sm:px-7"
              >
                {hasExistingConversation ? (
                  <>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Message
                  </>
                ) : (
                  <>
                    <MessageSquare className="mr-2 h-4 w-4" aria-hidden="true" />
                    Message
                  </>
                )}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button aria-label="More options" variant="outline" size="icon" className="h-12 w-12 shrink-0 rounded-full border-2 text-foreground">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => setDialogMode("report")}
                    className="text-destructive focus:text-destructive"
                  >
                    <Flag className="mr-2 h-4 w-4" />
                    Report
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDialogMode("block")}>
                    <Ban className="mr-2 h-4 w-4" />
                    Block
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
          
          {!isOwnProfile && currentUserId && id && (
            <FlatmateProfilePanel
              userId={id}
              name={profile.name || "This student"}
              onMessage={(note) => {
                if (hasExistingConversation) {
                  navigate(`/messages?user=${id}`);
                } else {
                  setFlatmateNote(note);
                  setConnectOpen(true);
                }
              }}
            />
          )}

        </div>
      </div>

      <ProfileDetails
        profile={profile}
        universityCity={universityCity}
        isLoadingCity={isLoadingCity}
        isOwnProfile={isOwnProfile}
      />

      {profile && id && (() => {
        const city = universityCity || profile.city;
        const isAlumnus = isPastSemester(profile.semester);
        return (
          <ConnectModal
            open={connectOpen}
            onOpenChange={(o) => {
              setConnectOpen(o);
              if (!o) setFlatmateNote(undefined);
            }}
            studentId={id}
            studentName={profile.name || "Student"}
            studentAvatarUrl={profile.avatar_url}
            studentCity={city}
            studentSemester={profile.semester}
            studentLastActiveAt={profile.last_active_at}
            sharedCity={sharedCity}
            sharedUniversity={sharedUniversity}
            initialNote={flatmateNote ?? (isAlumnus ? (city ? `Hey! Saw you went to ${city}. Any tips?` : profile.university ? `Hey! Saw you studied at ${profile.university}. Any tips?` : `Hey! Saw you've already done your Erasmus. Any tips?`) : undefined)}
          />
        );
      })()}

      <BlockUserDialog
        isOpen={dialogMode !== null}
        onOpenChange={(open) => !open && setDialogMode(null)}
        mode={dialogMode ?? "block"}
        userName={profile.name || "this user"}
        onBlock={handleBlock}
        onReport={handleReport}
      />
    </div>
  );
};

export default ProfileView;
