
import { isSendEnter, keepTypedAfterSend } from "@/lib/messageInput";
import { useState, useRef, useCallback, useEffect } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { GroupMessageSuggestions } from "./GroupMessageSuggestions";

const MAX_LENGTH = 500;

interface GroupChatInputProps {
  onSendMessage: (message: string) => Promise<void>;
  isSending: boolean;
  universityName: string;
  showSuggestions?: boolean;
  onSuggestionUsed?: () => void;
}

export const GroupChatInput = ({ 
  onSendMessage, 
  isSending, 
  universityName,
  showSuggestions = false,
  onSuggestionUsed = () => {}
}: GroupChatInputProps) => {
  const [newMessage, setNewMessage] = useState("");
  const [showPrompts, setShowPrompts] = useState(showSuggestions);
  const remaining = MAX_LENGTH - newMessage.length;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const lineHeight = parseInt(getComputedStyle(el).lineHeight) || 20;
    const maxHeight = lineHeight * 4;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, []);

  // Resize textarea when value changes programmatically (prompt selection, clear after send)
  useEffect(() => {
    autoResize();
  }, [newMessage, autoResize]);

  // Only clear the input once the send succeeded, so a failed send keeps the
  // typed text for a retry (the panel shows the error toast).
  const send = async () => {
    if (!newMessage.trim() || isSending) return;
    const text = newMessage;
    try {
      await onSendMessage(text);
    } catch {
      return;
    }
    setNewMessage((current) => keepTypedAfterSend(current, text));
    if (showPrompts) {
      setShowPrompts(false);
      onSuggestionUsed();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isSendEnter(e)) {
      e.preventDefault();
      send();
    }
  };

  const handleSelectPrompt = (prompt: string) => {
    setNewMessage(prompt);
    setShowPrompts(false);
    onSuggestionUsed();
  };

  const handleDismissPrompts = () => {
    setShowPrompts(false);
    onSuggestionUsed();
  };

  return (
    <div className="w-full space-y-4">
      {showPrompts && (
        <GroupMessageSuggestions
          chatType="university"
          universityName={universityName}
          onSelectPrompt={handleSelectPrompt}
          onDismiss={handleDismissPrompts}
        />
      )}
      <form onSubmit={handleSubmit} className="flex w-full space-x-2 items-end">
        <Textarea
          ref={textareaRef}
          className="flex-1 min-h-[44px] max-h-[120px] resize-none rounded-3xl border-2 px-4 py-2.5 text-base focus-visible:border-[#2F5AE3] focus-visible:ring-0 focus-visible:ring-offset-0"
          placeholder="Type a message to the group..."
          value={newMessage}
          rows={1}
          onChange={(e) => {
            setNewMessage(e.target.value.slice(0, MAX_LENGTH));
            autoResize();
          }}
          onKeyDown={handleKeyDown}
          maxLength={MAX_LENGTH}
        />
        <Button
          type="submit"
          disabled={!newMessage.trim() || isSending}
          // Keep focus in the textarea so the phone keyboard stays open.
          onMouseDown={(e) => e.preventDefault()}
          aria-label="Send message"
          className="h-11 w-11 shrink-0 rounded-full bg-[#2F5AE3] p-0 text-white hover:bg-[#2F5AE3]/90"
        >
          <Send className="h-[18px] w-[18px]" aria-hidden="true" />
        </Button>
      </form>
      {remaining <= 100 && (
        <p className={`text-xs mt-1 text-right ${remaining <= 20 ? 'text-red-500' : 'text-amber-500'}`}>
          {newMessage.length}/{MAX_LENGTH}
        </p>
      )}
    </div>
  );
};
