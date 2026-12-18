import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ReferralBanner } from "@/components/home/ReferralBanner";
import { HomeAlumni, HomeCities, HomeFinal, HomeFlatmates, HomeGroupChats, HomeHero } from "@/components/home/HomeSections";
import { HomeFooter } from "@/components/home/HomeFooter";
import { SEO } from "@/components/SEO";

const Index = () => {
  const { isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const refCode = searchParams.get("ref");

  const safeRef = refCode && /^[A-Za-z0-9_-]{1,32}$/.test(refCode) ? refCode : null;

  // Remember who invited this visitor as soon as they land, so it isn't lost
  // if they wander to a city page before signing up.
  useEffect(() => {
    if (safeRef) {
      try {
        sessionStorage.setItem("pendingRefCode", safeRef);
      } catch {
        // storage blocked: the ?ref= on the secondary links still works
      }
    }
  }, [safeRef]);

  useEffect(() => {
    const timer = setTimeout(() => {
      import("@/pages/Students");
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // Keep the invite code on every signup link.
  const signup = `/auth?mode=signup${safeRef ? `&ref=${safeRef}` : ""}`;
  const links = {
    isAuthenticated,
    primaryHref: isAuthenticated ? "/students" : signup,
    flatmatesHref: isAuthenticated ? "/flatmates" : signup,
    groupsHref: isAuthenticated ? "/groups" : signup,
  };

  return (
    <div className="min-h-screen">
      <SEO
        title="ErasMatch: Meet the Erasmus Students Going to Your City"
        description="Free for Erasmus and exchange students: see who's going to your city, uni and dates, join your city group chat, and find a flatmate before you land."
        path="/"
        keywords="erasmus students, study abroad, exchange semester, find erasmus friends, erasmus group chat, erasmus flatmate, erasmus community, erasmus buddy"
      />
      <ReferralBanner />

      <>
        <HomeHero {...links} />
        <HomeGroupChats {...links} />
        <HomeFlatmates {...links} />
        <HomeAlumni {...links} />
        <HomeCities />
        <HomeFinal {...links} />
      </>
      <HomeFooter />
    </div>
  );
};

export default Index;
