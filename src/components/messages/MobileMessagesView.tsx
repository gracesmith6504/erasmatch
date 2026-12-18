import { MessagesSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { Profile } from "@/types";
import { ThreadsList } from "./ThreadsList";
import { getInitials } from "./utils/messageUtils";

interface MobileMessagesViewProps {
  threads: any[];
  selectedThread: any;
  setSelectedThread: (thread: any) => void;
  profiles: Profile[];
  currentUserProfile: Profile | null;
}

export const MobileMessagesView = ({
  threads,
  selectedThread,
  setSelectedThread,
  profiles,
  currentUserProfile,
}: MobileMessagesViewProps) => {
  return (
    <div className="w-full overflow-hidden px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-foreground">Messages</h1>
        <Link to="/groups" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F6C945] px-3.5 text-sm font-bold text-[#19202C] hover:bg-[#F6C945]/90">
          <MessagesSquare className="h-4 w-4" aria-hidden="true" /> Group chats
        </Link>
      </div>
      
      
      <div className="bg-card rounded-2xl shadow-soft border border-border overflow-hidden">
        <ThreadsList 
          threads={threads} 
          selectedThread={selectedThread} 
          onSelectThread={setSelectedThread}
          getInitials={getInitials}
        />
      </div>
    </div>
  );
};