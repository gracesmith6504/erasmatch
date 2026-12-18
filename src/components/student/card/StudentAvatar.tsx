import React, { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { differenceInDays } from "date-fns";
import { transformAvatarUrl } from "@/lib/avatar";

interface StudentAvatarProps {
  avatarUrl: string | null;
  name: string | null;
  className?: string;
  lastActiveAt?: string | null;
  priority?: boolean;
}

// Fallback colours for people without a photo (each passes AA with its text colour).
const FALLBACKS = [
  "bg-[#2F5AE3] text-white",
  "bg-[#19202C] text-white",
  "bg-[#FF6B57] text-[#19202C]",
  "bg-[#F6C945] text-[#19202C]",
  "bg-[#047857] text-white",
  "bg-[#7C3AED] text-white",
];
export const fallbackColour = (name?: string | null) => {
  const key = name || "?";
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return FALLBACKS[h % FALLBACKS.length];
};

const StudentAvatar = ({ avatarUrl, name, className = "", lastActiveAt, priority = false }: StudentAvatarProps) => {
  const [imgError, setImgError] = useState(false);
  const avatarSrc = imgError ? undefined : transformAvatarUrl(avatarUrl);

  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().substring(0, 2);
  };

  const isActive = lastActiveAt
    ? differenceInDays(new Date(), new Date(lastActiveAt)) <= 21
    : false;

  return (
    <div className="relative inline-block w-fit">
      <Avatar className={`${className} border-4 border-card shadow-soft transition-transform duration-300 group-hover:scale-105`}>
        {avatarSrc ? (
          <img
            key={avatarSrc}
            src={avatarSrc}
            alt={name || "Student profile photo"}
            className="aspect-square h-full w-full object-cover"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onError={() => setImgError(true)}
          />
        ) : (
          <AvatarFallback className={`text-xl font-bold ${fallbackColour(name)}`}>
            {getInitials(name)}
          </AvatarFallback>
        )}
      </Avatar>
      {isActive && (
        <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-card bg-green-500" role="img" aria-label="Active recently" />
      )}
    </div>
  );
};

export default StudentAvatar;