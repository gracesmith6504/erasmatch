/**
 * Shown on /auth?mode=google-callback while Supabase finishes the Google
 * sign-in. First-time setup (consent, ref code, who invited them) now runs in
 * AuthProvider right after the profile loads, because this component unmounts
 * as soon as the user counts as signed in.
 */
export const GoogleAuthHandler = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <div className="flex flex-col items-center">
      <div className="w-10 h-10 rounded-full border-4 border-erasmatch-blue border-t-transparent animate-spin" />
      <p className="mt-4 text-sm text-muted-foreground">Signing you in...</p>
    </div>
  </div>
);
