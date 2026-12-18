import { Link, useLocation } from "react-router-dom";
import { User } from "lucide-react";
import { useNavigation } from "./useNavigation";

interface MobileBottomNavProps {
  isActive: (path: string) => boolean;
}

export const MobileBottomNav = ({ isActive }: MobileBottomNavProps) => {
  const { navigationItems } = useNavigation();
  const location = useLocation();

  // Hide bottom nav on the messages page — the conversation view needs
  // the full screen and the nav covers the text input otherwise
  if (location.pathname === "/messages") return null;
  // Same for an open group chat on /groups (?chat=city|uni).
  if (location.pathname === "/groups" && new URLSearchParams(location.search).has("chat")) return null;

  return (
    <div
      className="md:hidden fixed left-0 right-0 z-50 flex justify-center px-4 pointer-events-none"
      style={{ bottom: `calc(1rem + env(safe-area-inset-bottom, 0px))` }}
    >
      <div className="bg-card/90 backdrop-blur-xl shadow-elevated rounded-full flex items-center px-1.5 py-1.5 gap-0.5 border border-border/60 pointer-events-auto">
        {navigationItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            aria-label={item.name}
            className={`p-2.5 rounded-full transition-colors relative ${
              isActive(item.path)
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            <item.icon className="w-[18px] h-[18px]" strokeWidth={2} />
            {item.badge > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1">
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            )}
          </Link>
        ))}
        
        <Link
          to="/profile"
          aria-label="Profile"
          className={`p-2.5 rounded-full transition-colors ${
            isActive("/profile")
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          }`}
        >
          <User className="w-[18px] h-[18px]" strokeWidth={2} />
        </Link>
      </div>
    </div>
  );
};