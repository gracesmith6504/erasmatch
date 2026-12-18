
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Profile, GroupMessage } from "@/types";
import { useConversationReactions } from "@/hooks/useReactions";
import { uniqueChannelName, appendUniqueById } from "@/lib/realtimeChannel";
import { toast } from "sonner";
import { GroupParticipantsInfo } from "./GroupParticipantsInfo";
import { GroupChatMessageList } from "./GroupChatMessageList";
import { GroupChatInput } from "./GroupChatInput";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { ShareButton } from "../share/ShareButton";
import { useUniversityResolver } from "@/hooks/useUniversityResolver";

type GroupChatPanelProps = {
  universityName: string;
  currentUserId: string;
  profiles: Profile[];
  onBack?: () => void;
  isFullScreen?: boolean;
};

export const GroupChatPanel = ({
  universityName,
  currentUserId,
  profiles,
  onBack,
  isFullScreen = false,
}: GroupChatPanelProps) => {
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [participants, setParticipants] = useState<Profile[]>([]);
  const [hasSentMessage, setHasSentMessage] = useState(false);
  const { resolver, ready: resolverReady } = useUniversityResolver();

  // Canonicalise the chat identifier so reads include historical aliases and
  // writes go to the canonical name.
  const canonicalName = resolverReady ? resolver.resolveToCanonical(universityName) : universityName;

  useEffect(() => {
    const getParticipants = () => {
      const universityStudents = profiles.filter(
        (profile) => resolver.resolveToCanonical(profile.university || "") === canonicalName
      );
      setParticipants(universityStudents);
    };

    getParticipants();
  }, [canonicalName, profiles, resolver]);

  useEffect(() => {
    if (!resolverReady) return;
    const allNames = resolver.getAllNamesFor(canonicalName);

    const fetchMessages = async () => {
      try {
        const { data, error } = await supabase
          .from("group_messages")
          .select("*")
          .in("university_name", allNames)
          .order("created_at", { ascending: false })
          .limit(200);

        if (error) {
          throw error;
        }

        if (data) {
          setMessages((data as GroupMessage[]).reverse());

          const userMessages = data.filter(msg => msg.sender_id === currentUserId);
          setHasSentMessage(userMessages.length > 0);
        }
      } catch (error) {
        console.error("Error fetching group messages:", error instanceof Error ? error.message : error);
      }
    };

    fetchMessages();

    // Realtime subscribes to the canonical name only; new messages are always
    // written under the canonical name (see handleSendMessage below), so this
    // is sufficient. Historical messages under old names are loaded by the
    // initial fetch above.
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(uniqueChannelName(`group_messages_${canonicalName}`))
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "group_messages",
            filter: `university_name=eq.${canonicalName}`,
          },
          (payload) => {
            const newMessage = payload.new as GroupMessage;
            setMessages((prevMessages) => appendUniqueById(prevMessages, newMessage));

            if (newMessage.sender_id === currentUserId) {
              setHasSentMessage(true);
            }
          }
        )
        .subscribe();
    } catch (err) {
      console.warn("Group chat realtime subscription failed:", err);
    }

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [canonicalName, currentUserId, resolverReady, resolver]);

  const messageIds = useMemo(() => messages.map((m) => m.id), [messages]);
  const { summariesByMessage, toggleReaction } = useConversationReactions(
    messageIds,
    "group",
    currentUserId
  );

  const handleSendMessage = async (message: string) => {
    setIsSending(true);
    try {
      const { error } = await supabase
        .from("group_messages")
        .insert({
          sender_id: currentUserId,
          university_name: canonicalName,
          content: message.trim(),
        });
      
      if (error) throw error;
      setHasSentMessage(true);
      
    } catch (error) {
      toast.error("Failed to send message: " + (error instanceof Error ? error.message : "please try again"));
      console.error("Error sending group message:", error);
      throw error; // lets the input keep the unsent text
    } finally {
      setIsSending(false);
    }
  };

  const handleSuggestionUsed = () => {
  };
  
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 bg-[#F6C945] p-3 text-[#19202C] sm:p-4">
        <div className="flex min-w-0 flex-1 items-center">
          {isFullScreen && onBack && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onBack} 
              className="mr-2 h-10 flex-shrink-0 rounded-full px-3 text-[#19202C] hover:bg-[#19202C]/10 hover:text-[#19202C]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only sm:ml-1">Back</span>
            </Button>
          )}
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-extrabold tracking-[-0.02em] sm:text-xl">{canonicalName} group chat</h2>
            <GroupParticipantsInfo count={participants.length} participants={participants} />
          </div>
        </div>

        <ShareButton variant="ghost" className="h-10 w-10 shrink-0 rounded-full p-0 text-[#19202C] hover:bg-[#19202C]/10 hover:text-[#19202C]" city={canonicalName}
                     link={`https://www.erasmatch.com`}/>
      </div>
      
      <div className="flex-1 overflow-y-auto overscroll-contain p-4 flex flex-col bg-background">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
          <GroupChatMessageList
            messages={messages}
            profiles={profiles}
            currentUserId={currentUserId}
            reactionsByMessage={summariesByMessage}
            onToggleReaction={toggleReaction}
          />
        </div>
      </div>
      
      <div className="sticky bottom-0 z-10 border-t border-border bg-card p-3 sm:p-4">
        <div className="mx-auto w-full max-w-3xl">
          <GroupChatInput
            onSendMessage={handleSendMessage}
            isSending={isSending}
            universityName={universityName}
            showSuggestions={!hasSentMessage}
            onSuggestionUsed={handleSuggestionUsed}
          />
        </div>
      </div>
    </div>
  );
};
