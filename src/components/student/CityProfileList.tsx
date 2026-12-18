
import React from "react";
import { Profile } from "@/types";
import StudentCard from "./StudentCard";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";

interface CityProfileListProps {
  city: string;
  profiles: Profile[];
  onResetCity: () => void;
}

const CityProfileList = ({ city, profiles, onResetCity }: CityProfileListProps) => {
  if (profiles.length === 0) {
    return (
      <div className="rounded-[24px] bg-[#E8EEFD] px-4 py-10 text-center dark:bg-[#2F5AE3]/15">
        <div className="inline-flex items-center justify-center mb-4 h-16 w-16 rounded-full bg-[#2F5AE3] text-white">
          <Search className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mb-2 font-display text-xl font-extrabold text-foreground">No students found in {city}</h2>
        <p className="mb-6 text-foreground/75">Try selecting a different city</p>
        <Button onClick={onResetCity} className="h-11 rounded-full bg-[#19202C] px-5 font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C]">
          View All Cities
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-foreground">Students in {city}</h2>
        <Button variant="outline" onClick={onResetCity} size="sm" className="h-10 rounded-full border-2 px-4 font-bold">
          Back to All Cities
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((profile) => (
          <StudentCard key={profile.id} profile={profile} />
        ))}
      </div>
    </div>
  );
};

export default CityProfileList;
