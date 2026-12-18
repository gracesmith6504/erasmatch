
import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

interface GroupMessageSuggestionProps {
  chatType: "city" | "university";
  cityName?: string;
  universityName?: string;
  onSelectPrompt: (prompt: string) => void;
  onDismiss: () => void;
}

// Function to shuffle array (for randomizing prompt order)
const shuffleArray = (array: string[]) => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

export const GroupMessageSuggestions = ({
  chatType,
  cityName = "",
  universityName = "",
  onSelectPrompt,
  onDismiss,
}: GroupMessageSuggestionProps) => {
  // Default fallback prompt for both chat types
  const fallbackPrompt = "hey 👋 just saying hi before things get busy";
  const isMobile = useIsMobile();
  
  // Define suggestions based on chat type
  const [prompts] = useState(() => {
    const suggestions: string[] = [];
    
    if (chatType === "city" && cityName) {
      suggestions.push(
        `Any advice on which neighborhoods are good for Erasmus housing in ${cityName}?`,
        `Are there any Erasmus meetups or events happening soon in ${cityName}?`,
        `Best cheap places to eat in ${cityName}?`,
        `Is anyone arriving in ${cityName} early and want to meet up?`,
        `Any advice on public transport in ${cityName}?`
      );
    } else if (chatType === "university" && universityName) {
      suggestions.push(
        `Best place to live near campus at ${universityName}?`,
        `Is anyone doing the orientation week at ${universityName}?`,
        `Are courses at ${universityName} mostly in English or do we need the local language?`
      );
    }
    
    // Always add the fallback prompt
    suggestions.push(fallbackPrompt);
    
    // Get 3 random prompts (or fewer if there aren't 3)
    return shuffleArray(suggestions).slice(0, 3);
  });

  return (
    <div className="mb-3 w-full max-w-full overflow-hidden rounded-[20px] bg-card p-3 ring-1 ring-border/70">
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-sm font-bold text-foreground">Start the conversation</h3>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Hide suggestions"
          className="-mr-2 -mt-2 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      
      {isMobile ? (
        // Mobile scrollable container for suggested prompts with improved overflow handling
        <div className="overflow-x-auto pb-1 hide-scrollbar">
          <div className="flex gap-2 pr-4 w-max">
            {prompts.map((prompt, index) => (
              <button
                key={index}
                className="max-w-[85vw] flex-shrink-0 whitespace-normal rounded-2xl bg-[#E8EEFD] px-4 py-2 text-left text-sm font-medium text-[#1E3FB0] transition-colors hover:bg-[#D9E2FC] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]"
                onClick={() => onSelectPrompt(prompt)}
              >
                <span className="line-clamp-2">{prompt}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        // Desktop layout with stacked prompts
        <div className="space-y-2">
          {prompts.map((prompt, index) => (
            <button
              key={index}
              className="w-full rounded-2xl bg-[#E8EEFD] px-4 py-2 text-left text-sm font-medium text-[#1E3FB0] transition-colors hover:bg-[#D9E2FC] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]"
              onClick={() => onSelectPrompt(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
