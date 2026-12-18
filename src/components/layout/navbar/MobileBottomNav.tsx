import { Link, useLocation } from "react-router-dom";
import { User } from "lucide-react";
import { useNavigation } from "./useNavigation";
import { useMobileChatOpen } from "@/lib/chatOpenStore";

interface MobileBottomNavProps {
  isActive: (path: string) => boolean;
}

/** Docked tab bar for phones: icon + label, so each tab is obvious. Group chats live in the menu and on Messages. */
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
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2">
        {tabs.map((item) => {
          const active = isActive(item.path);
          return (
            <li key={item.path} className="flex-1">
              <Link
                to={item.path}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? "text-[#2F5AE3] dark:text-[#8AA6FF]" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-[#E8EEFD] dark:bg-[#2F5AE3]/20" : ""
                  }`}
                >
                  <item.icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                </span>
                {item.name}
                {item.badge > 0 && (
                  <span className="absolute right-[calc(50%-22px)] top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF6B57] px-1 text-[10px] font-bold text-[#19202C]">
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
