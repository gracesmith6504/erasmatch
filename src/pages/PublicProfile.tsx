import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { Home, School, Calendar, LogIn, MapPin } from "lucide-react";
import { fallbackColour } from "@/lib/avatarColour";
import { supabase } from "@/integrations/supabase/client";
import { Profile } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { recordProfileView } from "@/hooks/useProfileViewers";

const PublicProfile = () => {
  const { refCode } = useParams<{ refCode: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated, currentUserId } = useAuth();
  const navigate = useNavigate();

  // Record profile view when authenticated user views someone else's profile
  useEffect(() => {
    if (currentUserId && profile?.id && currentUserId !== profile.id) {
      recordProfileView(profile.id);
    }
  }, [currentUserId, profile?.id]);

  useEffect(() => {
    const fetchProfileByRefCode = async () => {
      if (!refCode) return;
      try {
        setLoading(true);
        // Signed-out visitors can't read profiles (and shouldn't see more than the
        // basics), so they get the inviter's first name and photo only.
        if (!isAuthenticated) {
          const { data: ref } = await supabase.rpc("get_referrer_profile", { _ref_code: refCode });
          const row = ref?.[0];
          if (!row) {
            setError('User not found');
          } else {
            setProfile({ id: "", name: row.first_name, avatar_url: row.avatar_url } as Profile);
          }
          return;
        }
        const { data, error } = await supabase
          .from('profiles')
          .select('id, name, avatar_url, bio, city, university, home_university, course, semester, personality_tags, created_at, ref_code, featured')
          .eq('ref_code', refCode)
          .single();
        if (error) {
          setError('User not found');
          setLoading(false);
          return;
        }
        setProfile(data as Profile);
      } catch (err) {
        setError('An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };
    fetchProfileByRefCode();
  }, [refCode, isAuthenticated]);

  const handleConnectClick = () => {
    if (!isAuthenticated && refCode) {
      navigate(`/auth?mode=signup&ref=${refCode}&returnTo=/u/${refCode}`);
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().substring(0, 2);
  };


  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-8 px-4 sm:px-6">
        <div className="overflow-hidden rounded-[28px] bg-card ring-1 ring-border/70">
          <div className="h-32 bg-[#2F5AE3]"></div>
          <div className="-mt-16 flex justify-center">
            <Skeleton className="w-32 h-32 rounded-full border-4 border-card" />
          </div>
          <div className="pt-5 pb-10 px-6 text-center">
            <Skeleton className="h-6 w-2/3 mx-auto mb-2" />
            <Skeleton className="h-4 w-1/3 mx-auto mb-6" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-2xl mx-auto py-8 px-4 sm:px-6">
        <div className="rounded-[28px] bg-card p-8 text-center ring-1 ring-border/70">
          <h1 className="font-display text-2xl font-extrabold text-foreground">This link doesn't work</h1>
          <p className="mt-2 text-muted-foreground">The person may have deleted their account, or the link was copied wrong.</p>
          <Button asChild className="mt-5 h-11 rounded-full bg-[#19202C] px-6 font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C]">
            <Link to="/">Go to ErasMatch</Link>
          </Button>
        </div>
      </div>
    );
  }

  const firstName = profile.name?.split(" ")[0] || "";
  const place = profile.city;
  const facts = [
    { icon: School, label: "Studying at", value: profile.university },
    { icon: Home, label: "Home university", value: profile.home_university },
    { icon: Calendar, label: "Semester", value: profile.semester },
  ].filter((f) => !!f.value) as { icon: typeof School; label: string; value: string }[];

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="overflow-hidden rounded-[28px] bg-card shadow-[0_30px_60px_-34px_rgba(25,32,44,0.45)] ring-1 ring-border/70">
        <div aria-hidden="true" className="relative h-32 overflow-hidden bg-[#2F5AE3]">
          <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-[#F6C945]" />
          <div className="absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-white/10" />
        </div>
        <div className="-mt-16 flex justify-center">
          <Avatar className="h-32 w-32 rounded-full border-[5px] border-card">
            <AvatarImage src={transformAvatarUrl(profile.avatar_url, 128)} alt={profile.name || "Profile"} fetchPriority="high" decoding="async" />
            <AvatarFallback className={`text-3xl font-bold ${fallbackColour(profile.name)}`}>
              {getInitials(profile.name)}
            </AvatarFallback>
          </Avatar>
        </div>

        <div className="px-6 pt-4 text-center">
          <h1 className="font-display text-[2rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground [overflow-wrap:anywhere]">
            {profile.name || "Erasmus student"}
          </h1>
          {!isAuthenticated && (
            <p className="mt-1 text-lg font-semibold text-foreground/80">invited you to ErasMatch</p>
          )}
          {place && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-lg font-bold text-[#2F5AE3] dark:text-[#8AA6FF]">
              <MapPin className="h-5 w-5" aria-hidden="true" /> {place}
            </p>
          )}
        </div>

        <div className="p-6">
          {facts.length > 0 && (
            <ul className="space-y-4 rounded-[24px] bg-secondary/50 p-5">
              {facts.map(({ icon: Icon, label, value }) => (
                <li key={label} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8EEFD] text-[#2F5AE3] dark:bg-[#2F5AE3]/20 dark:text-[#8AA6FF]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 text-left">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
                    <span className="block font-semibold text-foreground [overflow-wrap:anywhere]">{value}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {profile.bio && (
            <div className="mt-5">
              <h2 className="font-display text-lg font-extrabold text-foreground">About</h2>
              <p className="mt-1 whitespace-pre-line text-foreground/85">{profile.bio}</p>
            </div>
          )}

          <div className="mt-6">
            {isAuthenticated ? (
              <Button asChild className="h-12 w-full rounded-full bg-[#2F5AE3] text-base font-bold text-white hover:bg-[#2F5AE3]/90">
                <Link to={`/profile/${profile.id}`}>{firstName ? `See ${firstName}'s profile` : "See full profile"}</Link>
              </Button>
            ) : (
              <>
                <Button
                  onClick={handleConnectClick}
                  className="flex h-12 w-full items-center justify-center rounded-full bg-[#2F5AE3] text-base font-bold text-white hover:bg-[#2F5AE3]/90"
                >
                  <LogIn className="mr-2 h-5 w-5" aria-hidden="true" />
                  {firstName ? `Join free to say hi to ${firstName}` : "Join free to say hi"}
                </Button>
                <p className="mt-3 text-center text-sm text-muted-foreground">
                  ErasMatch is free for Erasmus and exchange students.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicProfile;