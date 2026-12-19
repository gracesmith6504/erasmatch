/**
 * Application route definitions.
 * Public routes: home, auth, about, privacy, students, public profiles.
 * Protected routes: onboarding, profile, messages, groups.
 *
 * All routes except the landing page are lazy-loaded so the initial bundle
 * only ships the code needed for "/". Each non-landing route is fetched as
 * a separate chunk on first navigation.
 */
import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { captureFromSearch } from "@/lib/pendingSignup";
import ProtectedRoute from "./ProtectedRoute";
import ScrollToTop from "./ScrollToTop";
import { ProfileProvider } from "@/components/profile/ProfileContext";
import { safeReturnTo } from "@/lib/safeReturnTo";

/**
 * Where a signed-in visitor on /auth goes. Google sign-in comes back to
 * /auth?mode=google-callback, so the page they were trying to reach (saved
 * before the OAuth redirect) is restored here; otherwise /students.
 */
const AuthedRedirect = ({ onboarded }: { onboarded: boolean }) => {
  const [pending] = useState(() => safeReturnTo(sessionStorage.getItem("pendingReturnTo")));
  useEffect(() => {
    if (onboarded) sessionStorage.removeItem("pendingReturnTo");
  }, [onboarded]);
  return <Navigate to={onboarded ? pending ?? "/students" : "/onboarding"} replace />;
};

/** Remembers ?ref= and ?signupCity= from whatever page someone lands on. */
const CaptureSignupParams = () => {
  const { search } = useLocation();
  useEffect(() => {
    if (search) captureFromSearch(search);
  }, [search]);
  return null;
};

// Landing page stays eager — it's the most common first paint.
import Index from "@/pages/Index";

// Lazy-loaded route chunks.
const Auth = lazy(() => import("@/pages/Auth"));
const Profile = lazy(() => import("@/pages/Profile"));
const ProfileView = lazy(() => import("@/pages/ProfileView"));
const PublicProfile = lazy(() => import("@/pages/PublicProfile"));
const Students = lazy(() => import("@/pages/Students"));
const Messages = lazy(() => import("@/pages/Messages"));
const Groups = lazy(() => import("@/pages/Groups"));
const GroupsLanding = lazy(() => import("@/pages/GroupsLanding"));
const Flatmates = lazy(() => import("@/pages/Flatmates"));
const About = lazy(() => import("@/pages/About"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Onboarding = lazy(() => import("@/pages/Onboarding"));
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("@/pages/TermsOfService"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const AdminUniversities = lazy(() => import("@/pages/AdminUniversities"));
const CityLanding = lazy(() => import("@/pages/CityLanding"));

import { useAuth } from "@/contexts/AuthContext";

const RouteFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <div className="w-10 h-10 rounded-full border-4 border-erasmatch-blue border-t-transparent animate-spin" />
  </div>
);

const AppRoutes = () => {
  const { isAuthenticated, currentUserId, currentUserProfile, handleLogin, handleProfileUpdate, refreshProfile } = useAuth();

  return (
    <Suspense fallback={<RouteFallback />}>
      <ScrollToTop />
      <CaptureSignupParams />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Index />} />
        <Route 
          path="/auth" 
          element={
            isAuthenticated ? 
            <AuthedRedirect onboarded={!!currentUserProfile?.onboarding_complete} /> : 
            <Auth onLogin={handleLogin} />
          } 
        />
        <Route path="/about" element={<About />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route 
          path="/students" 
          element={
            <ProtectedRoute>
              <Students currentUserId={currentUserId} />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/profile/:id" 
          element={
            <ProtectedRoute>
              <ProfileView 
                currentUserId={currentUserId}
              />
            </ProtectedRoute>
          } 
        />
        <Route path="/u/:refCode" element={<PublicProfile />} />
        <Route path="/erasmus/:citySlug" element={<CityLanding />} />
        <Route path="/es/erasmus/:citySlug" element={<CityLanding />} />

        {/* Protected routes — require authentication */}
        <Route 
          path="/onboarding" 
          element={
            <ProtectedRoute>
              <Onboarding />
            </ProtectedRoute>
          }
        />
        <Route 
          path="/profile" 
          element={
            <ProtectedRoute>
              <ProfileProvider 
                profile={currentUserProfile} 
                onProfileUpdate={handleProfileUpdate}
                fetchProfile={refreshProfile}
              >
                <Profile />
              </ProfileProvider>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/messages" 
          element={
            <ProtectedRoute>
              <Messages 
                currentUserId={currentUserId!}
              />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/groups" 
          element={
            <ProtectedRoute publicFallback={<GroupsLanding />}>
              <ProfileProvider 
                profile={currentUserProfile} 
                onProfileUpdate={handleProfileUpdate}
                fetchProfile={refreshProfile}
              >
                <Groups />
              </ProfileProvider>
            </ProtectedRoute>
          } 
        />
        <Route
          path="/flatmates"
          element={
            <ProtectedRoute>
              <Flatmates />
            </ProtectedRoute>
          }
        />
        <Route 
          path="/admin/universities" 
          element={
            <ProtectedRoute>
              <AdminUniversities />
            </ProtectedRoute>
          } 
        />

        {/* Catch-all */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
