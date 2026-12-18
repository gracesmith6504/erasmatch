import { Link } from "react-router-dom";
import { User, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "./NotificationBell";
import { useNavigation } from "./useNavigation";
import { NavigationLink } from "./NavigationLink";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { InviteButton } from "@/components/share/InviteButton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { transformAvatarUrl } from "@/lib/avatar";
import { fallbackColour } from "@/lib/avatarColour";
import { useAuth } from "@/contexts/AuthContext";

interface DesktopNavProps {
  isAuthenticated: boolean;
  isActive: (path: string) => boolean;
  onLogout?: (e: React.MouseEvent) => void;
  /** Logout from the account menu (no event to prevent). */
  onLogoutSelect: () => void;
}

export const DesktopNav = ({ isAuthenticated, isActive, onLogoutSelect }: DesktopNavProps) => {
  const { navigationItems } = useNavigation();
  const isAdmin = useIsAdmin();
  const { currentUserProfile } = useAuth();
  const initials = (currentUserProfile?.name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  if (!isAuthenticated) {
    return (
      <div className="hidden md:flex items-center gap-2">
        <Link to="/auth?mode=login">
          <Button variant="ghost" className="h-10 rounded-full px-5 text-sm font-bold text-foreground hover:bg-secondary">
            Log in
          </Button>
        </Link>
        <Link to="/auth?mode=signup">
          <Button className="h-10 rounded-full bg-[#19202C] px-5 text-sm font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C]">
            Sign up free
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="hidden md:flex items-center">
        <div className="bg-secondary rounded-full p-1 flex items-center gap-0.5">
          {navigationItems.map((item) => (
            <NavigationLink
              key={item.path}
              to={item.path}
              isActive={isActive(item.path)}
              className="px-4 py-2 rounded-full transition-all duration-200 text-sm font-semibold"
              activeClass="bg-[#19202C] text-white shadow-button dark:bg-white dark:text-[#19202C]"
              inactiveClass="text-foreground/70 hover:text-foreground hover:bg-background/70"
              icon={item.icon}
              badge={item.badge}
            >
              {item.name}
            </NavigationLink>
          ))}
        </div>
      </div>

      <div className="hidden md:flex items-center gap-1">
        {isAdmin && (
          <Link
            to="/admin/universities"
            className={`p-2 rounded-full transition-colors ${
              isActive('/admin/universities')
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
            title="Admin"
          >
            <ShieldCheck className="w-5 h-5" />
          </Link>
        )}
        <InviteButton variant="icon" />
        <NotificationBell />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Your account"
              className={`ml-1 rounded-full ring-2 ring-offset-2 ring-offset-background transition-colors focus:outline-none focus-visible:ring-[#2F5AE3] ${
                isActive("/profile") ? "ring-[#2F5AE3]" : "ring-transparent hover:ring-border"
              }`}
            >
              <Avatar className="h-9 w-9">
                <AvatarImage src={transformAvatarUrl(currentUserProfile?.avatar_url, 72)} alt="" />
                <AvatarFallback className={`text-sm font-bold ${fallbackColour(currentUserProfile?.name)}`}>
                  {initials}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 rounded-2xl p-1.5">
            <DropdownMenuItem asChild className="rounded-xl py-2.5">
              <Link to="/profile">
                <User className="mr-2 h-4 w-4" aria-hidden="true" />
                Your profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onLogoutSelect()} className="rounded-xl py-2.5 text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
};