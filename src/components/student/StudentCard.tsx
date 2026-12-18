import { arrivalLabel } from "@/lib/arrivalLabel";
import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Profile } from "@/types";
import StudentAvatar from "./card/StudentAvatar";
import StudentCardActions from "./card/StudentCardActions";
import { Home, MapPin, CalendarClock, GraduationCap, BedDouble, Plane } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getTagInfo } from "@/components/profile/constants";
import { LOOKING_FOR_OPTIONS } from "@/components/profile/components/LookingForSection";
import { recordProfileView } from "@/hooks/useProfileViewers";
import { isPastSemester } from "@/lib/semesterParsing";
import { cn } from "@/lib/utils";

interface StudentCardProps {
  profile: Profile;
  isFeatured?: boolean;
  universityCity?: string | null;
  priority?: boolean;
  /** Has a flatmate search the viewer can see. */
  flatmateSearch?: boolean;
}

const StudentCard = ({ profile, isFeatured = false, universityCity = null, priority = false, flatmateSearch = false }: StudentCardProps) => {
  const navigate = useNavigate();
  const tags = profile.personality_tags || [];
  const visibleTags = tags.slice(0, 3);
  const extraCount = tags.length - 3;

  const lookingFor = profile.looking_for || [];
  // The live flatmate row below replaces the self-declared "Flatmate" tag.
  const visibleLookingFor = lookingFor.filter((v) => !(flatmateSearch && v === "flatmate")).slice(0, 3);

  const isNew = new Date().getTime() - new Date(profile.created_at).getTime() < 21 * 24 * 60 * 60 * 1000;
  const isAlumnus = isPastSemester(profile.semester);
  const displayCity = universityCity || profile.city || "City not specified";

  const handleCardOpen = async () => {
    await recordProfileView(profile.id);
    navigate(`/profile/${profile.id}`, { state: { fromProfile: true } });
  };


  return (
    <Card
      className={cn(
        "group relative flex min-h-[280px] cursor-pointer flex-col overflow-hidden rounded-[24px] border-0 bg-card shadow-[0_18px_40px_-28px_rgba(25,32,44,0.45)] ring-1 ring-border/70 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_26px_50px_-28px_rgba(25,32,44,0.55)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#2F5AE3]",
      )}
    >
      {/* Colour band; the avatar sits on its edge */}
      <div
        aria-hidden="true"
        className={cn(
          "relative h-12 overflow-hidden sm:h-[72px]",
          isAlumnus ? "bg-[#FFF4CF] dark:bg-[#F6C945]/15" : "bg-[#E8EEFD] dark:bg-[#2F5AE3]/20",
        )}
      >
        <div
          className={cn(
            "absolute -right-8 -top-10 h-28 w-28 rounded-full",
            isAlumnus ? "bg-[#F6C945]/60 dark:bg-[#F6C945]/25" : "bg-[#2F5AE3]/15 dark:bg-[#2F5AE3]/30",
          )}
        />
      </div>
      {isNew && !isAlumnus && (
        <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-[#F6C945] px-2.5 py-1 text-xs font-bold text-[#19202C]">
          Just joined
        </span>
      )}
      {isAlumnus && (
        <span className="pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-[#19202C] px-2.5 py-1 text-xs font-bold text-white">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          Been there
        </span>
      )}
      <CardContent className="-mt-8 flex flex-1 sm:-mt-9 flex-col px-5 pb-3 pt-0">
        {/* Avatar + Name */}
        <StudentAvatar
          avatarUrl={profile.avatar_url}
          name={profile.name}
          className="h-16 w-16 sm:h-[72px] sm:w-[72px]"
          lastActiveAt={profile.last_active_at}
          priority={priority}
        />
        <h3 className="mt-3 truncate font-display text-xl font-extrabold tracking-[-0.02em] text-foreground">
          {/* The whole card opens the profile via this button's stretched hit area */}
          <button
            type="button"
            onClick={handleCardOpen}
            className="text-left after:absolute after:inset-0 after:content-[''] focus:outline-none"
          >
            {profile.name || "Anonymous Student"}
          </button>
        </h3>

        {/* Destination */}
        <div className="mt-1 flex items-center gap-1.5">
          <MapPin className="h-4 w-4 shrink-0 text-[#2F5AE3] dark:text-[#8AA6FF]" aria-hidden="true" />
          <span className="truncate text-base font-bold text-[#2F5AE3] dark:text-[#8AA6FF]">{displayCity}</span>
        </div>

        {/* Secondary info rows */}
        <div className="mt-3 space-y-1 text-sm text-muted-foreground">
          <div className="flex items-center">
            <Home className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{profile.home_university || "Home university not specified"}</span>
          </div>
          <div className="flex items-center">
            {isAlumnus ? (
              <GraduationCap className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CalendarClock className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{profile.semester || "Semester not specified"}</span>
          </div>
          {profile.arrival_date && !isAlumnus && (
            <div className="flex items-center">
              <Plane className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{arrivalLabel(profile.arrival_date)}</span>
            </div>
          )}
          {flatmateSearch && !isAlumnus && (
            <div className="flex items-center font-semibold text-[#A3301F] dark:text-[#FFB199]">
              <BedDouble className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Looking for a flatmate</span>
            </div>
          )}
          {isAlumnus && (
            <div className="font-semibold text-foreground">Ask about life in {displayCity}</div>
          )}
        </div>

        {/* Looking for + interests */}
        {(visibleLookingFor.length > 0 || visibleTags.length > 0) && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {visibleLookingFor.map((item) => {
              const info = LOOKING_FOR_OPTIONS.find((o) => o.value === item);
              return (
                <Badge
                  key={item}
                  variant="outline"
                  className="rounded-full border-0 bg-[#E8EEFD] px-2.5 py-1 text-[13px] font-semibold text-[#1E3FB0] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]"
                >
                  {info?.label || item}
                </Badge>
              );
            })}
            {visibleTags.map((tag) => {
              const tagInfo = getTagInfo(tag);
              return (
                <Badge
                  key={tag}
                  variant="outline"
                  className="rounded-full border-border bg-card px-2.5 py-1 text-[13px] font-medium text-foreground/80"
                >
                  <span aria-hidden="true">{tagInfo?.icon}</span>&nbsp;{tagInfo?.label || tag}
                </Badge>
              );
            })}
            {extraCount > 0 && (
              <Badge variant="outline" className="rounded-full border-border bg-card px-2.5 py-1 text-[13px] font-medium text-muted-foreground">
                +{extraCount}
              </Badge>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="px-5 pb-5 pt-2">
        <StudentCardActions
          studentId={profile.id}
          studentName={profile.name || "Student"}
          studentCity={universityCity || profile.city}
          studentUniversity={profile.university}
          studentAvatarUrl={profile.avatar_url}
          studentSemester={profile.semester}
          studentLastActiveAt={profile.last_active_at}
        />
      </CardFooter>
    </Card>
  );
};

export default React.memo(StudentCard);
