
import { PageTitle } from "@/components/PageTitle";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { MessageSquare, ArrowLeft, MoreVertical, Ban, UserPlus, Flag } from "lucide-react";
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
          <Button variant="ghost" size="sm" onClick={handleBackToStudents} className="rounded-full -ml-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Button>
        </div>
        <div className="bg-card shadow rounded-lg p-12 text-center">
          <Ban className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-foreground mb-2">Profile not available</h2>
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
          className="rounded-full -ml-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Button>
      </div>
      
      <div className="bg-card shadow rounded-lg overflow-hidden">
        <ProfileHeader profile={profile} isOwnProfile={isOwnProfile} />
        
        <div className="px-4 sm:px-6 pb-5">
          {!isOwnProfile && currentUserId && (
            <div className="mt-4 flex items-center gap-2">
              <Button
                onClick={handleMessageOrConnect}
                size="sm"
                className="flex-1 sm:flex-none sm:px-5 rounded-full h-10 font-medium"
              >
                {hasExistingConversation ? (
                  <>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Message
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Connect
                  </>
                )}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button aria-label="More options" variant="ghost" size="icon" className="rounded-full h-10 w-10 text-muted-foreground hover:text-foreground shrink-0">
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

          <ProfileDetails 
            profile={profile} 
            universityCity={universityCity} 
            isLoadingCity={isLoadingCity} 
            isOwnProfile={isOwnProfile}
          />
        </div>
      </div>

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
            initialNote={flatmateNote ?? (isAlumnus ? (city ? `Hey! Saw you went to ${city} — any tips?` : profile.university ? `Hey! Saw you studied at ${profile.university} — any tips?` : `Hey! Saw you've already done your Erasmus — any tips?`) : undefined)}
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
