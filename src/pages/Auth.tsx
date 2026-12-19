import { useState, FormEvent, useEffect, useMemo, useRef } from "react";
import { safeReturnTo } from "@/lib/safeReturnTo";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { toast } from "sonner";
import { Check, Eye, EyeOff } from "lucide-react";
import { HOME_STATS } from "@/lib/homeStats";
import { supabase } from "@/integrations/supabase/client";
import { GoogleAuthHandler } from "@/components/auth/GoogleAuthHandler";
import { InAppBrowserNotice } from "@/components/auth/InAppBrowserNotice";
import { detectInAppBrowser } from "@/lib/inAppBrowser";
import { getPendingRef, savePendingRef } from "@/lib/pendingSignup";
import { SEO } from "@/components/SEO";

const AUTH_TIMEOUT_MS = 12_000;
const TIMEOUT_MESSAGE = "Taking too long. Check your connection and try again.";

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
  const refCode = searchParams.get("ref") || getPendingRef();
  const inApp = useMemo(() => detectInAppBrowser(), []);
  const returnTo = safeReturnTo(searchParams.get("returnTo"));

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

    savePendingRef(refCode);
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

    if (isSignUp && password.length < 8) {
      toast.error("Your password needs at least 8 characters");
      setLoading(false);
      return;
    }

    if (isSignUp && !privacyConsent) {
      toast.error("Please confirm you're 16 or older and agree to the Privacy Policy and Terms");
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        const ref = refCode;
        savePendingRef(ref);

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

  const isSignup = activeTab === "signup";
  const NAVY_BTN =
    "h-12 w-full rounded-full bg-[#19202C] text-base font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C] dark:hover:bg-[#F6C945]/90";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background lg:grid lg:grid-cols-[1.05fr_1fr]">
      <SEO
        title="Sign in or sign up | ErasMatch"
        description="Join ErasMatch to meet other Erasmus students heading to your city. Free, takes a minute."
        path="/auth"
        noIndex
      />

      {/* Navy side: what you get */}
      <section className="relative overflow-hidden bg-[#19202C] px-5 pb-20 pt-6 text-white sm:px-8 lg:flex lg:flex-col lg:justify-center lg:px-14 lg:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#2F5AE3]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-white/[0.06]" />
        <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F6C945] px-3.5 py-1.5 text-sm font-bold text-[#19202C]">
            Free for exchange students
          </span>
          <h1 className="mt-5 font-display text-[2.4rem] font-extrabold leading-[1.03] tracking-[-0.035em] [text-wrap:balance] sm:text-5xl lg:text-6xl">
            {isSignup ? "Meet the people going to your city." : "Welcome back."}
          </h1>
          <p className="mt-4 hidden max-w-md text-base font-medium leading-relaxed text-white/80 sm:block sm:text-lg">
            {isSignup
              ? "See who's going to your city, uni and dates, message them directly and find a flatmate before you land."
              : "Sign in to see who's new in your city and pick up your chats."}
          </p>
          <ul className="mt-8 hidden space-y-3 text-base font-medium text-white/90 lg:block">
            {[
              `${HOME_STATS.students} students have joined`,
              "Filter by city, uni and when you arrive",
              "Message anyone, free",
            ].map((line) => (
              <li key={line} className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6C945]">
                  <Check className="h-4 w-4 text-[#19202C]" aria-hidden="true" />
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Form side */}
      <div className="relative -mt-14 px-4 pb-14 sm:px-6 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:py-16">
        <div className="mx-auto w-full max-w-md space-y-4">
          {/* Referral welcome banner */}
          {refCode && referrerProfile && isSignup && (
            <div className="flex items-center gap-3 rounded-[20px] bg-[#FFF4CF] px-4 py-3 text-[#19202C] ring-1 ring-[#F6C945] dark:bg-[#F6C945]/15 dark:text-foreground">
              <Avatar className="h-10 w-10 ring-2 ring-[#F6C945]">
                {referrerProfile.avatar_url ? (
                  <AvatarImage src={transformAvatarUrl(referrerProfile.avatar_url, 40)} alt={referrerFirstName || "Referrer"} loading="lazy" decoding="async" />
                ) : null}
                <AvatarFallback className="bg-[#2F5AE3] text-sm font-bold text-white">
                  {referrerFirstName?.[0]?.toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
              <div className="text-left">
                <p className="text-sm font-bold">{referrerFirstName} invited you to ErasMatch</p>
                <p className="text-xs opacity-80">Sign up to connect with {referrerFirstName} and other Erasmus students</p>
              </div>
            </div>
          )}

          <div className="rounded-[28px] bg-card p-5 shadow-[0_30px_60px_-28px_rgba(25,32,44,0.35)] ring-1 ring-border/60 sm:p-8">
            {/* Sign in / Sign up switch */}
            <div role="group" aria-label="Sign in or sign up" className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-secondary p-1">
              {[
                { value: "signup", label: "Sign up" },
                { value: "login", label: "Sign in" },
              ].map((t) => (
                <button
                  key={t.value}
                  type="button"
                  aria-pressed={activeTab === t.value}
                  onClick={() => handleTabChange(t.value)}
                  className={`h-10 rounded-full text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    activeTab === t.value ? "bg-card text-foreground shadow-sm" : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <h2 className="mb-5 font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground">
              {isSignup ? "Create your free account" : "Sign in to ErasMatch"}
            </h2>

            {inApp.inApp && <InAppBrowserNotice info={inApp} />}

            {/* Google Sign In Button: Google blocks sign-in inside app browsers */}
            {!inApp.inApp && (
            <>
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full rounded-full border-2 border-border text-base font-semibold hover:bg-secondary"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
            >
              <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              {googleLoading ? "Connecting..." : "Continue with Google"}
            </Button>
            <p className="mt-2 text-center text-xs leading-relaxed text-muted-foreground">
                By continuing with Google you confirm you're 16 or older and agree to the{" "}
                <Link to="/privacy-policy" className="font-semibold text-foreground underline underline-offset-2">Privacy Policy</Link>{" "}
                and{" "}
                <Link to="/terms" className="font-semibold text-foreground underline underline-offset-2">Terms</Link>.
              </p>
            
            </>
            )}

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-card px-3 text-muted-foreground">or use your email</span>
              </div>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <Label htmlFor="email" className="block text-sm font-semibold text-foreground">
                  Email address
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="mt-1.5 h-12 rounded-xl text-base"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="block text-sm font-semibold text-foreground">
                    Password
                  </Label>
                  {activeTab === "login" && (
                    <button
                      type="button"
                      className="text-sm font-semibold text-[#2F5AE3] hover:underline dark:text-[#9DB4FF]"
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
                <div className="relative mt-1.5">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isSignup ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="h-12 rounded-xl pr-12 text-base"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Show password"
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {isSignup && (
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="privacy-consent"
                    checked={privacyConsent}
                    onCheckedChange={(checked) => setPrivacyConsent(checked === true)}
                    className="mt-0.5 h-5 w-5"
                  />
                  <Label htmlFor="privacy-consent" className="text-sm font-normal leading-relaxed text-muted-foreground">
                    I'm 16 or older and agree to the{" "}
                    <Link to="/privacy-policy" className="font-semibold text-foreground underline underline-offset-2" target="_blank" rel="noopener noreferrer">
                      Privacy Policy
                    </Link>{" "}
                    and{" "}
                    <Link to="/terms" className="font-semibold text-foreground underline underline-offset-2" target="_blank" rel="noopener noreferrer">
                      Terms of Service
                    </Link>
                  </Label>
                </div>
              )}

              <Button type="submit" className={NAVY_BTN} disabled={loading || googleLoading}>
                {loading ? "Processing..." : isSignup ? "Create my account" : "Sign in"}
              </Button>
            </form>
          </div>

          <p className="text-center text-sm text-muted-foreground">
            {isSignup ? "Already have an account? " : "New here? "}
            <button
              type="button"
              onClick={() => handleTabChange(isSignup ? "login" : "signup")}
              className="font-semibold text-foreground underline underline-offset-2"
            >
              {isSignup ? "Sign in" : "Create a free account"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Auth;
