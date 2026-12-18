import { Link, useLocation } from "react-router-dom";
import { User } from "lucide-react";
import { useNavigation } from "./useNavigation";
import { useMobileChatOpen } from "@/lib/chatOpenStore";

interface MobileBottomNavProps {
  isActive: (path: string) => boolean;
}

/**
 * Floating tab bar for phones: a solid pill with icon + label, sitting above the
 * browser's own bottom bar (iOS Safari floats its address bar too), so nothing
 * scrolls visibly behind or under it.
 */
export const MobileBottomNav = ({ isActive }: MobileBottomNavProps) => {
  const { navigationItems } = useNavigation();
  const location = useLocation();
  const chatOpen = useMobileChatOpen();

  // Hide while a conversation is open full screen on /messages (the list keeps the bar).
  if (location.pathname === "/messages" && chatOpen) return null;
  // Same for an open group chat on /groups (?chat=city|uni).
  if (location.pathname === "/groups" && new URLSearchParams(location.search).has("chat")) return null;

  const tabs = [
    ...navigationItems.filter((item) => item.path !== "/groups"),
    { name: "Profile", path: "/profile", icon: User, badge: 0 },
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 z-50 md:hidden"
      style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between rounded-[26px] bg-card px-1.5 py-1.5 shadow-[0_12px_32px_-8px_rgba(25,32,44,0.35)] ring-1 ring-border">
        {tabs.map((item) => {
          const active = isActive(item.path);
          return (
            <li key={item.path} className="flex-1">
              <Link
                to={item.path}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11px] font-bold transition-colors ${
                  active
                    ? "bg-[#19202C] text-white dark:bg-white dark:text-[#19202C]"
                    : "text-foreground/65 hover:text-foreground"
                }`}
              >
                <item.icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                {item.name}
                {item.badge > 0 && (
                  <span className="absolute right-[calc(50%-20px)] top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF6B57] px-1 text-[10px] font-bold text-[#19202C] ring-2 ring-card">
                    {item.badge > 99 ? "99+" : item.badge}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
