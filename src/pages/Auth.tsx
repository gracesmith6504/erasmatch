import { useState, FormEvent, useEffect, useMemo, useRef } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GoogleAuthHandler } from "@/components/auth/GoogleAuthHandler";
import { SEO } from "@/components/SEO";

const AUTH_TIMEOUT_MS = 12_000;
const TIMEOUT_MESSAGE = "Taking too long — check your connection and try again.";

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(TIMEOUT_MESSAGE)), AUTH_TIMEOUT_MS),
    ),
  ]);
}

type AuthProps = {
  onLogin: (email: string) => void;
};

const Auth = ({ onLogin }: AuthProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [referrerProfile, setReferrerProfile] = useState<{name: string | null; avatar_url: string | null} | null>(null);
  
  const activeTab = searchParams.get("mode") || "login";
  const refCode = searchParams.get("ref");
  // Only allow same-site paths like "/u/abc". Block "//evil.com", "/\evil.com"
  // and absolute URLs, which React Router can turn into an open redirect.
  const rawReturnTo = searchParams.get("returnTo");
  const returnTo =
    rawReturnTo && /^\/(?![/\\])[^\s\\]*$/.test(rawReturnTo) ? rawReturnTo : null;

  // Fetch the referrer's profile when ref code is present
  useEffect(() => {
    if (!refCode) return;
    const fetchReferrer = async () => {
      const { data } = await supabase.rpc("get_referrer_profile", { _ref_code: refCode });
      if (data && data.length > 0) {
        setReferrerProfile({ name: data[0].first_name, avatar_url: data[0].avatar_url });
      }
    };
    fetchReferrer();
  }, [refCode]);

  const referrerFirstName = useMemo(() => {
    if (!referrerProfile?.name) return null;
    return referrerProfile.name.split(" ")[0];
  }, [referrerProfile]);

  const handleTabChange = (value: string) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("mode", value);
    setSearchParams(newParams);
  };

  const googleTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const handleGoogleAuth = async () => {
    setGoogleLoading(true);

    if (refCode) sessionStorage.setItem("pendingRefCode", refCode);
    if (returnTo) sessionStorage.setItem("pendingReturnTo", returnTo);

    try {
      const { data, error } = await withTimeout(
        supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth?mode=google-callback`,
          }
        }),
      );

      if (error) throw error;

      // signInWithOAuth resolves immediately with a redirect URL — if the
      // browser hasn't navigated away within AUTH_TIMEOUT_MS the redirect
      // itself is stalled (e.g. blocked by a firewall).
      googleTimeoutRef.current = setTimeout(() => {
        setGoogleLoading(false);
        toast.error(TIMEOUT_MESSAGE);
      }, AUTH_TIMEOUT_MS);
    } catch (error: any) {
      console.error("Google auth error:", error);
      toast.error(error.message || "Failed to sign in with Google");
      setGoogleLoading(false);
    }
  };

  useEffect(() => () => clearTimeout(googleTimeoutRef.current), []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const isSignUp = activeTab === "signup";

    if (!email) {
      toast.error("Please enter your email");
      setLoading(false);
      return;
    }

    if (!password) {
      toast.error("Please enter your password");
      setLoading(false);
      return;
    }

    if (isSignUp && !privacyConsent) {
      toast.error("Please agree to the Privacy Policy to continue");
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        const ref = searchParams.get("ref");
        if (ref) {
          sessionStorage.setItem("pendingRefCode", ref);
        }

        const { data, error } = await withTimeout(
          supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: `${window.location.origin}/onboarding`,
              // Read by the handle_new_user trigger, which creates the profile
              // at signup. sessionStorage alone is lost when the confirmation
              // link opens in a new tab. Consent is mandatory (checked above).
              data: {
                ref: ref || null,
                privacy_consent: true,
              },
            },
          }),
        );

        if (error) throw error;

        if (data.session) {
          onLogin(email);
          navigate("/onboarding", { replace: true });
          return;
        } else if (data.user) {
          toast.info("Please check your email to confirm your registration");
        }
      } else {
        const { data, error } = await withTimeout(
          supabase.auth.signInWithPassword({
            email,
            password,
          }),
        );

        if (error) throw error;

        toast.success("Welcome back!");
        onLogin(email);

        if (returnTo) {
          navigate(returnTo);
        } else {
          navigate("/students");
        }
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      toast.error(error.message || "Email or password not recognised.");
    } finally {
      setLoading(false);
    }
  };

  if (activeTab === "google-callback") {
    return <GoogleAuthHandler />;
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-background px-4 py-12 sm:px-6 lg:px-8">
      <SEO
        title="Sign in or sign up | ErasMatch"
        description="Join ErasMatch to meet other Erasmus students heading to your city. Free, takes a minute."
        path="/auth"
        keywords="erasmatch sign up, erasmatch login, join erasmus community, erasmus student registration"
      />
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <h1 className="text-3xl font-display font-extrabold mb-2">
              <span className="text-erasmatch-blue">Eras</span><span className="text-erasmatch-green">Match</span>
            </h1>
          </Link>
          
          <Tabs 
            value={activeTab} 
            onValueChange={handleTabChange} 
            className="w-full mt-6"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login" className="mt-6">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-display font-bold text-foreground">Welcome back</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Sign in to connect with other students
                </p>
              </div>
            </TabsContent>
            
            <TabsContent value="signup" className="mt-6">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-display font-bold text-foreground">Create your account</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Join Erasmus students heading to your destination
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Referral welcome banner */}
        {refCode && referrerProfile && activeTab === "signup" && (
          <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
            <Avatar className="h-10 w-10 border-2 border-primary/30">
              {referrerProfile.avatar_url ? (
                <AvatarImage src={transformAvatarUrl(referrerProfile.avatar_url, 40)} alt={referrerFirstName || "Referrer"} loading="lazy" decoding="async" />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">
                {referrerFirstName?.[0]?.toUpperCase() || "?"}
              </AvatarFallback>
            </Avatar>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">
                {referrerFirstName} invited you to ErasMatch! 🎉
              </p>
              <p className="text-xs text-muted-foreground">
                Sign up to connect with {referrerFirstName} and other Erasmus students
              </p>
            </div>
          </div>
        )}

        <div className="bg-card py-8 px-6 shadow-card rounded-2xl border border-border">
          {/* Google Sign In Button */}
          <div className="mb-6">
            <Button
              type="button"
              variant="outline"
              className="w-full border-border hover:bg-secondary"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              {googleLoading ? "Connecting..." : `Continue with Google`}
            </Button>
          </div>

          {/* Divider */}
          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-card text-muted-foreground">Or continue with email</span>
            </div>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <Label htmlFor="email" className="block text-sm font-medium text-foreground">
                Email address
              </Label>
              <div className="mt-1">
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="block text-sm font-medium text-foreground">
                  Password
                </Label>
                {activeTab === "login" && (
                  <button
                    type="button"
                    className="text-sm text-primary hover:text-primary/80 font-medium"
                    onClick={async () => {
                      if (!email) {
                        toast.error("Please enter your email first");
                        return;
                      }
                      setLoading(true);
                      try {
                        const { error } = await withTimeout(
                          supabase.auth.resetPasswordForEmail(email, {
                            redirectTo: `${window.location.origin}/reset-password`,
                          }),
                        );
                        if (error) throw error;
                        toast.success("Password reset link sent! Check your email.");
                      } catch (error: any) {
                        toast.error(error.message || "Failed to send reset link");
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="mt-1 relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="mt-1 pr-10"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>
              </div>
            </div>

            {activeTab === "signup" && (
              <div className="flex items-start space-x-2">
                <Checkbox
                  id="privacy-consent"
                  checked={privacyConsent}
                  onCheckedChange={(checked) => setPrivacyConsent(checked === true)}
                  className="mt-1"
                />
                <Label htmlFor="privacy-consent" className="text-sm text-muted-foreground leading-relaxed">
                  I agree to the{" "}
                  <Link
                    to="/privacy-policy"
                    className="text-erasmatch-green hover:text-erasmatch-green/80 underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Privacy Policy
                  </Link>
                  {" "}and{" "}
                  <Link
                    to="/terms"
                    className="text-erasmatch-green hover:text-erasmatch-green/80 underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Terms of Service
                  </Link>
                </Label>
              </div>
            )}

            <div>
              <Button 
                type="submit" 
                className="w-full bg-foreground text-background hover:bg-foreground/90 rounded-full" 
                disabled={loading || googleLoading}
              >
                {loading ? "Processing..." : activeTab === "signup" ? "Create Account" : "Sign In"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Auth;