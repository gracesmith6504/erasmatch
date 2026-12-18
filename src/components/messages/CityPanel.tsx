
import { cityLandingData } from "@/data/cityLandingData";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Profile, CityMessage } from "@/types";
import { useConversationReactions } from "@/hooks/useReactions";
import { uniqueChannelName, appendUniqueById } from "@/lib/realtimeChannel";
import { toast } from "sonner";
import { CityParticipantsInfo } from "./CityParticipantsInfo";
import { CityMessageList } from "./CityMessageList";
import { CityInput } from "./CityInput";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { ShareButton } from "../share/ShareButton";

type CityPanelProps = {
  cityName: string;
  currentUserId: string;
  profiles: Profile[];
  onBack?: () => void;
  isFullScreen?: boolean;
};

export const CityPanel = ({
  cityName,
  currentUserId,
  profiles,
  onBack,
  isFullScreen = false,
}: CityPanelProps) => {
  const [messages, setMessages] = useState<CityMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [participants, setParticipants] = useState<Profile[]>([]);
  const [hasSentMessage, setHasSentMessage] = useState(false);
  
  useEffect(() => {
    const getParticipants = () => {
      const cityStudents = profiles.filter(
        (profile) => profile.city === cityName
      );
      setParticipants(cityStudents);
    };
    
    getParticipants();
  }, [cityName, profiles]);
  
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const { data, error } = await supabase
          .from("city_messages")
          .select("*")
          .eq("city_name", cityName)
          .order("created_at", { ascending: false })
          .limit(200);

        if (error) {
          throw error;
        }

        if (data) {
          setMessages((data as CityMessage[]).reverse());
          
          const userMessages = data.filter(msg => msg.sender_id === currentUserId);
          setHasSentMessage(userMessages.length > 0);
        }
      } catch (error) {
        console.error("Error fetching city messages:", error instanceof Error ? error.message : error);
      }
    };
    
    fetchMessages();
    
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(uniqueChannelName(`city_messages_${cityName}`))
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "city_messages",
            filter: `city_name=eq.${cityName}`,
          },
          (payload) => {
            const newMessage = payload.new as CityMessage;
            setMessages((prevMessages) => appendUniqueById(prevMessages, newMessage));
            
            if (newMessage.sender_id === currentUserId) {
              setHasSentMessage(true);
            }
          }
        )
        .subscribe();
    } catch (err) {
      console.warn("City chat realtime subscription failed:", err);
    }

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [cityName, currentUserId]);
  
  const messageIds = useMemo(() => messages.map((m) => m.id), [messages]);
  const { summariesByMessage, toggleReaction } = useConversationReactions(
    messageIds,
    "city",
    currentUserId
  );

  const handleSendMessage = async (message: string) => {
    setIsSending(true);
    try {
      const { error } = await supabase
        .from("city_messages")
        .insert({
          sender_id: currentUserId,
          city_name: cityName,
          content: message.trim(),
        });
      
      if (error) throw error;
      
      // "X joined the group" notifications for existing members are created by
      // a database trigger (notify_on_city_join) on the user's first post.

      setHasSentMessage(true);
      
    } catch (error) {
      toast.error("Failed to send message: " + (error instanceof Error ? error.message : "please try again"));
      console.error("Error sending city message:", error);
      throw error; // lets the input keep the unsent text
    } finally {
      setIsSending(false);
    }
  };

  const handleSuggestionUsed = () => {
  };
  
  // Share the public city page when there is one; /city/... was never a route.
  const landing = cityLandingData.find((c) => c.name.toLowerCase() === cityName.trim().toLowerCase());
  const shareLink = landing ? `https://www.erasmatch.com/erasmus/${landing.slug}` : "https://www.erasmatch.com";

  return (
    <div className="flex flex-col h-full w-full overflow-x-hidden">
      <div className="flex items-center justify-between gap-2 bg-[#F6C945] p-3 text-[#19202C] sm:p-4">
        <div className="flex min-w-0 flex-1 items-center overflow-hidden">
          {isFullScreen && onBack && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onBack} 
              className="mr-1 sm:mr-2 h-10 flex-shrink-0 rounded-full px-3 text-[#19202C] hover:bg-[#19202C]/10 hover:text-[#19202C]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only sm:ml-1">Back</span>
            </Button>
          )}
          <div className="truncate">
            <h2 className="truncate font-display text-lg font-extrabold tracking-[-0.02em] sm:text-xl">{cityName} group chat</h2>
            <CityParticipantsInfo count={participants.length} participants={participants} />
          </div>
        </div>
        
        <ShareButton variant="ghost" className="h-10 w-10 shrink-0 rounded-full p-0 text-[#19202C] hover:bg-[#19202C]/10 hover:text-[#19202C]" city={cityName}
                     link={shareLink}/>
      </div>
      
      <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 flex flex-col bg-background">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
          <CityMessageList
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
          <CityInput
            onSendMessage={handleSendMessage}
            isSending={isSending}
            cityName={cityName}
            showSuggestions={!hasSentMessage}
            onSuggestionUsed={handleSuggestionUsed}
          />
        </div>
      </div>
    </div>
  );
};
