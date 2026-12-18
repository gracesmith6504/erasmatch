import { Link } from "react-router-dom";
import { LogOut, MessagesSquare, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { transformAvatarUrl } from "@/lib/avatar";
import { fallbackColour } from "@/lib/avatarColour";
import { useAuth } from "@/contexts/AuthContext";

/** The signed-in user's photo; opens Profile / Group chats / Log out. */
export const AccountMenu = ({ active, onLogout }: { active: boolean; onLogout: () => void }) => {
  const { currentUserProfile } = useAuth();
  const initials = (currentUserProfile?.name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={currentUserProfile?.name ? `Account menu for ${currentUserProfile.name}` : "Account menu"}
          className={`ml-1 rounded-full ring-2 ring-offset-2 ring-offset-background transition-colors focus:outline-none focus-visible:ring-[#2F5AE3] ${
            active ? "ring-[#2F5AE3]" : "ring-transparent hover:ring-border"
          }`}
        >
          <Avatar className="h-9 w-9">
            <AvatarImage src={transformAvatarUrl(currentUserProfile?.avatar_url, 72)} alt="" className="object-cover" />
            <AvatarFallback className={`text-sm font-bold ${fallbackColour(currentUserProfile?.name)}`}>{initials}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-56 rounded-2xl p-1.5">
        <DropdownMenuItem asChild className="rounded-xl py-2.5 font-medium">
          <Link to="/profile">
            <User className="mr-2 h-4 w-4" aria-hidden="true" />
            Your profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="rounded-xl py-2.5 font-medium">
          <Link to="/groups">
            <MessagesSquare className="mr-2 h-4 w-4" aria-hidden="true" />
            Group chats
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onLogout()} className="rounded-xl py-2.5 font-medium text-destructive focus:text-destructive">
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** The chat-bubble mark (people messaging). */
export const LogoMark = ({ className = "h-8 w-8" }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect width="32" height="32" rx="10" fill="#2F5AE3" />
    <path
      d="M9 10.5A3.5 3.5 0 0 1 12.5 7h7A3.5 3.5 0 0 1 23 10.5v5a3.5 3.5 0 0 1-3.5 3.5H15l-4 3.6V19A3.5 3.5 0 0 1 9 15.6z"
      fill="#FFFFFF"
    />
    <circle cx="22.5" cy="21.5" r="4.5" fill="#F6C945" stroke="#2F5AE3" strokeWidth="1.5" />
  </svg>
);

/** Logo: mark plus wordmark. */
export const Logo = () => (
  <span className="flex items-center gap-2">
    <LogoMark />
    <span className="font-display text-[1.3rem] font-extrabold tracking-[-0.03em] text-foreground">ErasMatch</span>
  </span>
);
