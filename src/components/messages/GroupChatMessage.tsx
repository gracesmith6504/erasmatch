
import { fallbackColour } from "@/lib/avatarColour";
import { Profile } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { MessageReactions } from "./MessageReactions";
import { ReactionSummary } from "@/hooks/useReactions";

interface GroupChatMessageProps {
  content: string;
  createdAt: string;
  senderId: string;
  isCurrentUser: boolean;
  senderProfile?: Profile;
  messageId?: string;
  messageType?: "group" | "city";
  currentUserId?: string;
  reactions?: ReactionSummary[];
  onToggleReaction?: (emoji: string) => void;
}

export const GroupChatMessage = ({
  content,
  createdAt,
  senderId,
  isCurrentUser,
  senderProfile,
  messageId,
  messageType = "group",
  currentUserId,
  reactions = [],
  onToggleReaction,
}: GroupChatMessageProps) => {
  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  const formatMessageDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, "MMM d, h:mm a");
  };

  return (
    <div className={`group/msg flex ${isCurrentUser ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[75%] ${isCurrentUser ? "flex-row-reverse" : ""}`}>
        {!isCurrentUser && (
          <Link to={`/profile/${senderId}`}>
            <Avatar className="h-9 w-9 mr-2 hover:ring-2 hover:ring-primary/30 transition">
              <AvatarImage src={transformAvatarUrl(senderProfile?.avatar_url)} loading="lazy" decoding="async" />
              <AvatarFallback className={`text-xs font-bold ${fallbackColour(senderProfile?.name)}`}>
                {getInitials(senderProfile?.name)}
              </AvatarFallback>
            </Avatar>
          </Link>
        )}

        <div className={`flex flex-col ${isCurrentUser ? "items-end" : "items-start"}`}>
          {!isCurrentUser && (
            <div className="mb-1 ml-1 text-xs font-semibold text-muted-foreground">
              {senderProfile?.name || "Unknown user"}
            </div>
          )}

          <div
            className={`rounded-[20px] px-4 py-2.5 text-[15px] ${
              isCurrentUser
                ? "bg-[#2F5AE3] text-white rounded-tr-md"
                : "bg-card text-foreground rounded-tl-md ring-1 ring-border/70 dark:bg-secondary"
            }`}
          >
            <div>{content}</div>
            <div
              className={`text-xs mt-1 ${
                isCurrentUser ? "text-blue-100" : "text-muted-foreground"
              }`}
            >
              {formatMessageDate(createdAt)}
            </div>
          </div>

          {messageId && onToggleReaction && (
            <MessageReactions
              summaries={reactions}
              onToggleReaction={onToggleReaction}
              isCurrentUser={isCurrentUser}
            />
          )}
        </div>
      </div>
    </div>
  );
};
