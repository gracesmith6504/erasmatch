import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

type ProtectedRouteProps = {
  children: JSX.Element;
  /** Shown to signed-out visitors instead of sending them to sign in (e.g. a public /groups page). */
  publicFallback?: JSX.Element;
};

const Spinner = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <div className="w-10 h-10 rounded-full border-4 border-erasmatch-green border-t-transparent animate-spin" />
  </div>
);

const ProtectedRoute = ({ children, publicFallback }: ProtectedRouteProps) => {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();
  // Guard against the race between supabase.auth.signUp/signIn returning
  // and the AuthProvider's onAuthStateChange propagating isAuthenticated.
  const [sessionChecked, setSessionChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setHasSession(!!data.session);
      setSessionChecked(true);
    });
    return () => { active = false; };
  }, [location.pathname]);

  if (loading || !sessionChecked) return <Spinner />;

  if (!isAuthenticated && !hasSession) {
    if (publicFallback) return publicFallback;
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth?mode=login&returnTo=${returnTo}`} replace />;
  }

  // Signed-in pages stay out of search (the server also sends X-Robots-Tag).
  return (
    <>
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      {children}
    </>
  );
};

export default ProtectedRoute;
