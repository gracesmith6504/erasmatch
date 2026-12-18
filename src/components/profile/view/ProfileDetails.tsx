import { Link } from "react-router-dom";
import { Home, School, CalendarClock, BookOpen, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Profile } from "@/types";
import { ProfilePersonalityTags } from "./ProfilePersonalityTags";

type ProfileDetailsProps = {
  profile: Profile;
  universityCity: string | null;
  isLoadingCity: boolean;
  isOwnProfile?: boolean;
};

const Fact = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) => (
  <li className="flex items-center gap-3">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8EEFD] text-[#2F5AE3] dark:bg-[#2F5AE3]/20 dark:text-[#8AA6FF]">
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
    <span className="min-w-0">
      <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="block font-semibold text-foreground [overflow-wrap:anywhere]">{value}</span>
    </span>
  </li>
);

export const ProfileDetails = ({ profile, isOwnProfile = false }: ProfileDetailsProps) => {
  const hasBio = !!(profile.bio && profile.bio.trim().length > 0);

  return (
    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <section className="rounded-[24px] bg-card p-5 ring-1 ring-border/70">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-foreground">Exchange</h2>
        <ul className="mt-4 space-y-4">
          <Fact icon={School} label="Studying at" value={profile.university || "Not added yet"} />
          <Fact icon={Home} label="Home university" value={profile.home_university || "Not added yet"} />
          {profile.course && <Fact icon={BookOpen} label="Course" value={profile.course} />}
          <Fact icon={CalendarClock} label="Semester" value={profile.semester || "Not added yet"} />
        </ul>
      </section>

      <div className="space-y-4">
        {hasBio ? (
          <section className="rounded-[24px] bg-card p-5 ring-1 ring-border/70">
            <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-foreground">About</h2>
            <p className="mt-2 whitespace-pre-line text-foreground/85">{profile.bio}</p>
          </section>
        ) : isOwnProfile ? (
          <Link
            to="/profile"
            className="block rounded-[24px] border-2 border-dashed border-border bg-card p-5 text-sm text-muted-foreground transition-colors hover:border-[#2F5AE3] hover:text-foreground"
          >
            <span className="flex items-center gap-2 font-display text-lg font-extrabold text-foreground">
              <Sparkles className="h-4 w-4 text-[#2F5AE3]" aria-hidden="true" />
              Add a short bio
            </span>
            <span className="mt-1 block">One sentence about you helps people know what to say.</span>
          </Link>
        ) : null}

        <ProfilePersonalityTags tags={profile.personality_tags} />
      </div>
    </div>
  );
};
