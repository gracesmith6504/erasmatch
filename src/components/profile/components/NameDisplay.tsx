
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Edit2, Check } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/contexts/auth";

type NameDisplayProps = {
  name: string | null;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
};

export const NameDisplay = ({ name, handleChange }: NameDisplayProps) => {
  const { currentUserEmail } = useAuth();
  const isMobile = useIsMobile();
  const [isEditing, setIsEditing] = useState(false);
  
  const toggleEdit = () => {
    setIsEditing(!isEditing);
  };

  const handleSaveClick = () => {
    setIsEditing(false);
  };

  return (
    <div className="relative">
      {isEditing ? (
        <div className="flex items-center">
          <Input
            id="name"
            name="name"
            value={name || ""}
            onChange={handleChange}
            placeholder="Your full name"
            required
            autoFocus={!isMobile}
            className="text-center text-lg font-semibold border-none focus:ring-0 bg-transparent"
          />
          <Button 
            type="button"
            variant="ghost" 
            size="sm" 
            className="absolute right-0 text-gray-500 hover:text-gray-700"
            onClick={handleSaveClick}
          >
            <Check className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-center">
          <h2 className="text-center font-display text-xl font-extrabold text-foreground">
            {name || "Your full name"}
          </h2>
          <Button 
            type="button"
            variant="ghost" 
            size="sm" 
            className="ml-2 h-9 w-9 rounded-full p-0 text-muted-foreground hover:text-foreground"
            onClick={toggleEdit}
            aria-label="Edit name"
          >
            <Edit2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}
      
      {/* Only show email on user's own profile — sourced from auth session, not the DB */}
      <div className="text-sm text-center text-muted-foreground">
        {currentUserEmail}
      </div>
    </div>
  );
};
