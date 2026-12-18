import { useState, FormEvent, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const NAVY_BTN =
  "h-12 w-full rounded-full bg-[#19202C] text-base font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C] dark:hover:bg-[#F6C945]/90";

const ResetShell = ({ title, line, children }: { title: string; line: string; children: React.ReactNode }) => (
  <div className="min-h-[calc(100vh-4rem)] bg-background">
    <section className="relative overflow-hidden bg-[#19202C] px-5 pb-20 pt-8 text-white sm:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#2F5AE3]" />
      <div className="relative mx-auto w-full max-w-md">
        <h1 className="font-display text-[2.4rem] font-extrabold leading-[1.03] tracking-[-0.035em] [text-wrap:balance] sm:text-5xl">{title}</h1>
        <p className="mt-3 text-base font-medium text-white/80 sm:text-lg">{line}</p>
      </div>
    </section>
    <div className="relative -mt-12 px-4 pb-14">
      <div className="mx-auto w-full max-w-md rounded-[28px] bg-card p-5 shadow-[0_30px_60px_-28px_rgba(25,32,44,0.35)] ring-1 ring-border/60 sm:p-8">
        {children}
      </div>
    </div>
  </div>
);

const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isValidSession, setIsValidSession] = useState(false);

  useEffect(() => {
    // Check if we have a recovery session from the URL hash
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const type = hashParams.get("type");

    if (type === "recovery") {
      setIsValidSession(true);
    } else {
      // Also check if user already has an active session from the recovery link
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          setIsValidSession(true);
        }
      });
    }
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password updated successfully!");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  if (!isValidSession) {
    return (
      <ResetShell title="This link has expired." line="Password reset links only work once and for a short time.">
        <p className="mb-6 text-base text-muted-foreground">Request a new one from the sign in page.</p>
        <Button onClick={() => navigate("/auth?mode=login")} className={NAVY_BTN}>
          Back to sign in
        </Button>
      </ResetShell>
    );
  }

  return (
    <ResetShell title="Set a new password." line="Pick something you haven't used before.">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <Label htmlFor="password" className="block text-sm font-semibold text-foreground">
                New password
              </Label>
              <div className="mt-1 relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  className="h-12 rounded-xl pr-12 text-base"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <Label htmlFor="confirm-password" className="block text-sm font-semibold text-foreground">
                Confirm new password
              </Label>
              <div className="mt-1">
                <Input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  required
                  className="h-12 rounded-xl text-base"
                />
              </div>
            </div>

            <Button
              type="submit"
              className={NAVY_BTN}
              disabled={loading}
            >
              {loading ? "Updating..." : "Update password"}
            </Button>
          </form>
    </ResetShell>
  );
};

export default ResetPassword;
