
import React, { useMemo } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Profile } from "@/types";
import { useIsMobile } from "@/hooks/use-mobile";

interface SuggestedPromptsProps {
  onSelectPrompt: (prompt: string) => void;
  onDismiss: () => void;
  currentUser?: Profile | null;
  selectedUser?: Profile | null;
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

export const SuggestedPrompts: React.FC<SuggestedPromptsProps> = ({
  onSelectPrompt,
  onDismiss,
  currentUser,
  selectedUser,
}) => {
  const isMobile = useIsMobile();

  // Generate personalized prompts based on user similarities
  const prompts = useMemo(() => {
    const suggestions: string[] = [];

    // Always include the fallback prompt
    suggestions.push("hey 👋");

    if (currentUser && selectedUser) {
      // Same university match
      if (currentUser.university && selectedUser.university &&
          currentUser.university === selectedUser.university) {
        suggestions.push(
          `Hey! Saw you're going to ${currentUser.university} too. Nice to know someone else headed there.`,
          `Hey! Just saw we're both going to ${currentUser.university}! Have you heard anything about student housing there?`
        );
      }

      // Same city match
      if (currentUser.city && selectedUser.city &&
          currentUser.city === selectedUser.city) {
        suggestions.push(
          `Hey, have you found accommodation in ${currentUser.city} yet?`,
          `Have you heard about any student events in ${currentUser.city}?`
        );
      }

      // Same home university match
      if (currentUser.home_university && selectedUser.home_university &&
          currentUser.home_university === selectedUser.home_university) {
        const cityToMention = currentUser.city || "your exchange destination";
        suggestions.push(
          `Hey! We're both from ${currentUser.home_university}! Have you chatted with anyone else going to ${cityToMention}?`
        );
      }
    }

    // Get up to 3 random prompts (or all if there are fewer than 3)
    return shuffleArray(suggestions).slice(0, 3);
  }, [currentUser, selectedUser]);

  // Handle prompt selection with any necessary cleanup
  const handleSelectPrompt = (prompt: string) => {
    onSelectPrompt(prompt);
  };

  return (
    <div className="relative mb-2 w-full max-w-full overflow-hidden rounded-[20px] bg-card p-3 ring-1 ring-border/70">
      <Button
        variant="ghost"
        size="sm"
        className="absolute right-1 top-1 h-9 w-9 rounded-full p-0"
        onClick={onDismiss}
        aria-label="Hide suggestions"
      >
        <X className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </Button>

      <div className="mb-2">
        <p className="pr-10 text-sm font-semibold text-foreground">Not sure what to say? Tap one to use it.</p>
      </div>

      {isMobile ? (
        // Mobile scrollable container for suggested prompts
        <div className="overflow-x-auto pb-1 hide-scrollbar">
          <div className="flex gap-2 pr-4 w-max">
            {prompts.map((prompt, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                className="h-auto min-h-[36px] max-w-[85vw] flex-shrink-0 whitespace-normal rounded-full border-0 bg-[#E8EEFD] px-4 py-2 text-left text-sm font-medium text-[#1E3FB0] transition-colors hover:bg-[#D9E2FC] hover:text-[#1E3FB0] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]"
                onClick={() => handleSelectPrompt(prompt)}
              >
                <span className="line-clamp-2">{prompt}</span>
              </Button>
            ))}
          </div>
        </div>
      ) : (
        // Desktop layout with wrapping prompts
        <div className="flex flex-wrap gap-2">
          {prompts.map((prompt, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              className="h-auto min-h-[36px] max-w-full whitespace-normal rounded-full border-0 bg-[#E8EEFD] px-4 py-2 text-left text-sm font-medium text-[#1E3FB0] transition-colors hover:bg-[#D9E2FC] hover:text-[#1E3FB0] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]"
              onClick={() => handleSelectPrompt(prompt)}
            >
              {prompt}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};
