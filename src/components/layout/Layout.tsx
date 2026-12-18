import { HomeFooter } from "@/components/home/HomeFooter";
import { ReactNode } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Navbar } from "./navbar";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

type LayoutProps = {
  children: ReactNode;
};

const Layout = ({ children }: LayoutProps) => {
  const navigate = useNavigate();
  const { isAuthenticated, currentUserId, handleLogout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!currentUserId) return;

    const updateActivity = () => {
      // Background tabs don't need to report activity every minute.
      if (document.hidden) return;
      supabase
        .from("profiles")
        .update({ last_active_at: new Date().toISOString() })
        .eq("id", currentUserId)
        .then();
    };

    updateActivity();
    const interval = setInterval(updateActivity, 60000);
    document.addEventListener("visibilitychange", updateActivity);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", updateActivity);
    };
  }, [currentUserId]);

  const handleLogoutClick = () => {
    handleLogout();
    toast.success("You have been logged out", {
      position: "top-center",
      duration: 3000,
      icon: "👋",
    });
    navigate("/");
  };

  const isMessagesPage = location.pathname === "/messages";
  const isHomePage = location.pathname === "/";
  const isGroupChatOpen = location.pathname === "/groups" && new URLSearchParams(location.search).has("chat");
  const isOnboarding = location.pathname === "/onboarding";

  if (isOnboarding) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <main className="flex-1 w-full">{children}</main>
      </div>
    );
  }

  return (
    <div className={`flex flex-col ${isMessagesPage ? 'h-dvh overflow-hidden' : 'min-h-screen'} bg-background overflow-x-hidden w-full max-w-full`}>
      <Navbar isAuthenticated={isAuthenticated} onLogout={handleLogoutClick} />

      <main className={`flex-1 pt-16 w-full max-w-full overflow-x-hidden ${!isMessagesPage ? 'pb-10 md:pb-8' : 'overflow-hidden min-h-0'}`}>
        {children}
      </main>

      {/* Footer — only on non-message, non-home pages (home has its own footer) */}
      {!isMessagesPage && !isHomePage && !isGroupChatOpen && (
        <div>
          <HomeFooter />
        </div>
      )}
    </div>
  );
};

export default Layout;