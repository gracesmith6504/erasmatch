import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { fallbackColour } from "@/lib/avatarColour";
import { Profile } from "@/types";
import { MapPin, Pencil } from "lucide-react";
import { useAuth } from "@/contexts/auth";

type ProfileHeaderProps = {
  profile: Profile;
  isOwnProfile: boolean;
  /** Destination city to show under the name (the uni's city, else the profile city). */
  city?: string | null;
};

const getInitials = (name: string | null) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);
};

export const ProfileHeader = ({ profile, isOwnProfile, city }: ProfileHeaderProps) => {
  const { currentUserEmail } = useAuth();
  const place = city || profile.city;
  // Owners see their email (only they can see this page as theirs); others see the destination.
  const secondary = isOwnProfile
    ? currentUserEmail
    : place
      ? null
      : profile.university || profile.home_university || profile.course || "Erasmus student";

  return (
    <div>
      {/* Blue band; the avatar sits on its edge */}
      <div aria-hidden="true" className="relative h-28 overflow-hidden rounded-t-[28px] bg-[#2F5AE3] sm:h-32">
        <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-[#F6C945]" />
        <div className="absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-white/10" />
      </div>
      <div className="-mt-16 px-5 sm:px-7">
        <Avatar className="h-32 w-32 border-[5px] border-card text-3xl font-bold">
          <AvatarImage src={transformAvatarUrl(profile.avatar_url)} alt={profile.name || "Profile"} decoding="async" />
          <AvatarFallback className={`text-4xl font-bold ${fallbackColour(profile.name)}`}>
            {getInitials(profile.name)}
          </AvatarFallback>
        </Avatar>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-[2rem] font-extrabold leading-[1.05] tracking-[-0.03em] text-foreground [overflow-wrap:anywhere] sm:text-4xl">
              {profile.name}
            </h1>
            {place && (
              <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-[#2F5AE3] dark:text-[#8AA6FF]">
                <MapPin className="h-5 w-5 shrink-0" aria-hidden="true" />
                {place}
              </p>
            )}
            {secondary && <p className="mt-1 text-sm text-muted-foreground">{secondary}</p>}
          </div>

          {isOwnProfile && (
            <Button asChild variant="outline" size="sm" className="h-10 gap-1.5 rounded-full border-2 px-4 font-bold">
              <Link to="/profile">
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit profile
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
