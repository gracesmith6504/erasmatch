import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "./NotificationBell";
import { useNavigation } from "./useNavigation";
import { NavigationLink } from "./NavigationLink";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { InviteButton } from "@/components/share/InviteButton";
import { AccountMenu } from "./AccountMenu";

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
        <AccountMenu active={isActive("/profile")} onLogout={onLogoutSelect} />
      </div>
    </>
  );
};