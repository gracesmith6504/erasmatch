import React from "react";
import { ArrowRight, MapPin } from "lucide-react";

interface CityCardProps {
  city: string;
  studentCount: number;
  isSelected: boolean;
  onClick: () => void;
}

const CityCard = ({ city, studentCount, isSelected, onClick }: CityCardProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      className={`group flex w-full items-center gap-4 rounded-[22px] bg-card p-4 text-left shadow-[0_14px_34px_-28px_rgba(25,32,44,0.5)] ring-1 transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5AE3] ${
        isSelected ? "ring-2 ring-[#2F5AE3]" : "ring-border/70"
      }`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8EEFD] text-[#2F5AE3] dark:bg-[#2F5AE3]/20 dark:text-[#8AA6FF]">
        <MapPin className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-lg font-extrabold tracking-[-0.01em] text-foreground">{city}</span>
        <span className="block text-sm text-muted-foreground">
          {studentCount === 1 ? "1 student" : `${studentCount} students`}
        </span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </button>
  );
};

export default CityCard;
