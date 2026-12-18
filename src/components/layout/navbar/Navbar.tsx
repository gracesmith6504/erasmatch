import { useState, useEffect } from "react";
import { DesktopNav } from "./DesktopNav";
import { Link } from "react-router-dom";
import { AccountMenu, Logo } from "./AccountMenu";
import { InviteButton } from "@/components/share/InviteButton";
import { MobileBottomNav } from "./MobileBottomNav";
import { useNavigation } from "./useNavigation";
import { NotificationBell } from "./NotificationBell";

type NavbarProps = {
  isAuthenticated: boolean;
  onLogout: () => void;
};

const Navbar = ({ isAuthenticated, onLogout }: NavbarProps) => {
  const [scrolled, setScrolled] = useState(false);
  const { isActive } = useNavigation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);


  return (
    <>
      <nav
        aria-label="Top"
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          scrolled ? "border-b border-border/70 bg-background/85 backdrop-blur-xl" : "border-b border-transparent bg-background"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link to="/" aria-label="ErasMatch home" className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5AE3]">
              <Logo />
            </Link>

            {/* Desktop navigation */}
            <DesktopNav
              isAuthenticated={isAuthenticated}
              isActive={isActive}
              onLogoutSelect={onLogout}
            />

            {/* Phones: signed in = invite, bell, photo menu; signed out = log in + sign up */}
            <div className="flex items-center gap-1 md:hidden">
              {isAuthenticated ? (
                <>
                  <InviteButton variant="icon" surface="navbar_mobile" />
                  <NotificationBell />
                  <AccountMenu active={isActive("/profile")} onLogout={onLogout} />
                </>
              ) : (
                <>
                  <Link to="/auth?mode=login" className="rounded-full px-3 py-2 text-sm font-bold text-foreground hover:bg-secondary">
                    Log in
                  </Link>
                  <Link
                    to="/auth?mode=signup"
                    className="rounded-full bg-[#19202C] px-4 py-2 text-sm font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C]"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {isAuthenticated && <MobileBottomNav isActive={isActive} />}
    </>
  );
};

export default Navbar;
